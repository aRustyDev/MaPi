import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleMachineIngress } from './machine-ingress.js';
const origin = 'https://project.example';
const route = { origin, object_name: 'owner-a', project_id: 'proj_a', state: 'active', generation: 3 };
function fixture() {
  const state = { reads: 0, dispatches: 0, generation: 'gen-4', policy: 'allow', verify: 'allow' };
  const env = {
    PROJECT_REGISTRY: { getByName: () => ({ resolveMachine: async (o) => o === origin ? route : null }) },
    MAPI_MACHINE_TENANTS: { resolve: async (projectId) => ({ projectId, tenantId: 'tenant-a' }) },
    TALOS_MACHINE: { verifyMachine: async ({ project, credential }) => credential === 'good' ? { decision: state.verify, project, actorId: 'actor-a', keyId: 'key-a', scopes: ['project:read'], generation: 'gen-4' } : { decision: 'deny' } },
    MAPI_MACHINE_PERMISSION: { decide: async (input) => { assert.deepEqual(input, { tenantId: 'tenant-a', projectId: 'proj_a', principalId: 'actor-a', action: 'project.read', resourceType: 'project', resourceId: 'proj_a' }); return state.policy; } },
    NEXTGEN_APPLICATION: { getByName: () => ({ machineProjectStatus: async (ownerRoute, eligibility) => { state.dispatches++; assert.equal(ownerRoute.projectId, 'proj_a'); if (eligibility.generation !== state.generation) return { decision: 'deny' }; state.reads++; return { decision: 'allow', ready: true }; } }) },
  };
  return { env, state };
}
function request(auth = 'Bearer good', path = '/_mapi/machine/project/status', extra = {}) {
  return new Request(origin + path, { headers: { ...(auth ? { authorization: auth } : {}), ...extra } });
}
test('valid scoped request performs a project read', async () => {
  const { env, state } = fixture();
  const response = await handleMachineIngress(request(), env);
  assert.equal(response.status, 200); assert.deepEqual(await response.json(), { ready: true }); assert.equal(state.reads, 1);
});
test('denials and unavailable dependencies perform no dispatch or read', async () => {
  const { env, state } = fixture();
  for (const [req, status] of [[request(null), 401], [request('Bearer bad'), 401], [request('Bearer good, Bearer other'), 400], [request('Bearer good', undefined, { cookie: 'x=1' }), 400], [request('Bearer good', '/_mapi/admin/status'), 404], [request('Bearer good', '/_mapi/machine/project/status?project_id=other'), 404]]) assert.equal((await handleMachineIngress(req, env)).status, status);
  state.policy = 'deny'; assert.equal((await handleMachineIngress(request(), env)).status, 403);
  state.policy = 'unavailable'; assert.equal((await handleMachineIngress(request(), env)).status, 503);
  state.policy = 'allow'; state.verify = 'unavailable'; assert.equal((await handleMachineIngress(request(), env)).status, 503);
  assert.equal(state.dispatches, 0); assert.equal(state.reads, 0);
});
test('stale generation is rejected at owner dispatch', async () => {
  const { env, state } = fixture(); state.generation = 'gen-5';
  assert.equal((await handleMachineIngress(request(), env)).status, 401); assert.equal(state.reads, 0);
});
test('scope, project and tenant mismatches fail closed', async () => {
  const { env, state } = fixture();
  const original = env.TALOS_MACHINE.verifyMachine;
  env.TALOS_MACHINE.verifyMachine = async (input) => ({ ...(await original(input)), scopes: ['other:read'] });
  assert.equal((await handleMachineIngress(request(), env)).status, 403);
  env.TALOS_MACHINE.verifyMachine = async (input) => ({ ...(await original(input)), project: 'proj_other' });
  assert.equal((await handleMachineIngress(request(), env)).status, 503);
  env.TALOS_MACHINE.verifyMachine = original;
  env.MAPI_MACHINE_TENANTS.resolve = async () => ({ projectId: 'proj_other', tenantId: 'tenant-b' });
  assert.equal((await handleMachineIngress(request(), env)).status, 503);
  assert.equal(state.dispatches, 0); assert.equal(state.reads, 0);
});

test('records only admission stages and outcomes and survives observer failure', async (t) => {
  const { env, state } = fixture();
  const attributes = {};
  const ctx = { tracing: { getActiveSpan: () => ({
    setAttribute: (key, value) => { attributes[key] = value; },
  }) } };
  const warning = t.mock.method(console, 'warn', () => {});
  env.MAPI_MACHINE_DIAGNOSTICS = '1';
  env.TALOS_MACHINE.verifyMachine = async () => { throw new Error('private upstream error'); };
  const response = await handleMachineIngress(request('Bearer synthetic-presented-key'), env, ctx);
  assert.equal(response.status, 503);
  assert.deepEqual(attributes, {
    'mapi.machine.credentials': 'pass',
    'mapi.machine.maintenance': 'pass',
    'mapi.machine.registry': 'pass',
    'mapi.machine.tenant': 'pass',
    'mapi.machine.verification': 'unavailable',
  });
  assert.deepEqual(warning.mock.calls.map(call => JSON.parse(call.arguments[0])), [
    { event: 'mapi.machine.unavailable', stage: 'verification' },
  ]);
  warning.mock.mockImplementation(() => { throw Error('log sink unavailable'); });
  ctx.tracing.getActiveSpan = () => { throw Error('trace sink unavailable'); };
  assert.equal((await handleMachineIngress(request(), env, ctx)).status, 503);
  assert.equal(state.dispatches, 0);
});

test('opt-in timing reports bounded stages without request or authority data', async (t) => {
  const { env } = fixture();
  const log = t.mock.method(console, 'log', () => {});
  assert.equal((await handleMachineIngress(request('Bearer good'), env)).status, 200);
  assert.equal(log.mock.callCount(), 0);
  env.MAPI_MACHINE_TIMING = '1';
  assert.equal((await handleMachineIngress(request('Bearer good'), env)).status, 200);
  const event = JSON.parse(log.mock.calls[0].arguments[0]);
  assert.equal(event.event, 'mapi.machine.timing');
  assert.equal(event.outcome, 'allow');
  assert.deepEqual(Object.keys(event.ms), ['credentials', 'maintenance', 'registry', 'tenant', 'verification', 'scope', 'permission', 'owner_gate']);
  assert.ok(Object.values(event.ms).every(ms => Number.isInteger(ms) && ms >= 0 && ms <= 3600000));
  assert.doesNotMatch(JSON.stringify(event), /good|project\.example|proj_a|tenant-a|actor-a|key-a|gen-4/);
  log.mock.mockImplementation(() => { throw Error('unavailable sink'); });
  assert.equal((await handleMachineIngress(request(), env)).status, 200);
});
