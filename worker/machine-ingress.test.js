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
  const event = JSON.parse(warning.mock.calls[0].arguments[0]);
  assert.deepEqual({ ...event, timestamp: 0 }, { event: 'mapi.machine.unavailable', stage: 'verification', reason: 'exception', timestamp: 0 });
  assert.ok(Number.isSafeInteger(event.timestamp) && Math.abs(Date.now() - event.timestamp) < 5000);
  assert.doesNotMatch(JSON.stringify(event), /synthetic-presented-key|private upstream error|project\.example|proj_a/);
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
  const permission = JSON.parse(log.mock.calls[0].arguments[0]);
  assert.deepEqual({ ...permission, durationMs: 0 }, { event: 'mapi.permission.decision', outcome: 'allow', stage: 'backend', durationMs: 0 });
  const event = JSON.parse(log.mock.calls[1].arguments[0]);
  assert.equal(event.event, 'mapi.machine.timing');
  assert.equal(event.outcome, 'allow');
  assert.deepEqual(Object.keys(event.ms), ['credentials', 'maintenance', 'registry', 'tenant', 'verification', 'scope', 'permission', 'owner_gate']);
  assert.ok(Object.values(event.ms).every(ms => Number.isInteger(ms) && ms >= 0 && ms <= 3600000));
  assert.doesNotMatch(JSON.stringify(event), /good|project\.example|proj_a|tenant-a|actor-a|key-a|gen-4|private registry failure/);
  log.mock.mockImplementation(() => { throw Error('unavailable sink'); });
  assert.equal((await handleMachineIngress(request(), env)).status, 200);
});

test('availability diagnostics distinguish fixed sources and remain disabled by default', async (t) => {
  const warning = t.mock.method(console, 'warn', () => {});
  const { env, state } = fixture();
  state.policy = 'unavailable';
  assert.equal((await handleMachineIngress(request(), env)).status, 503);
  assert.equal(warning.mock.callCount(), 0);
  env.MAPI_MACHINE_DIAGNOSTICS = '1';
  const cases = [
    ['maintenance', 'maintenance', () => { env.MAPI_MAINTENANCE = '1'; }],
    ['registry', 'route_unavailable', () => { delete env.MAPI_MAINTENANCE; env.PROJECT_REGISTRY.getByName = () => ({ resolveMachine: async () => ({ ...route, state: 'moving' }) }); }],
    ['registry', 'exception', () => { env.PROJECT_REGISTRY.getByName = () => ({ resolveMachine: async () => { throw Error('private registry failure'); } }); }],
    ['tenant', 'tenant_invalid', () => { env.PROJECT_REGISTRY.getByName = () => ({ resolveMachine: async () => route }); env.MAPI_MACHINE_TENANTS.resolve = async () => null; }],
    ['verification', 'verification_unavailable', () => { env.MAPI_MACHINE_TENANTS.resolve = async projectId => ({ projectId, tenantId: 'tenant-a' }); state.verify = 'unavailable'; }],
    ['permission', 'permission_unavailable', () => { state.verify = 'allow'; }],
    ['owner_gate', 'owner_unavailable', () => { state.policy = 'allow'; env.NEXTGEN_APPLICATION.getByName = () => ({ machineProjectStatus: async () => ({ decision: 'unavailable' }) }); }],
  ];
  for (const [stage, reason, setup] of cases) {
    setup(); const before = Date.now();
    assert.equal((await handleMachineIngress(request(), env)).status, 503);
    const event = JSON.parse(warning.mock.calls.at(-1).arguments[0]);
    assert.deepEqual({ ...event, timestamp: 0 }, { event: 'mapi.machine.unavailable', stage, reason, timestamp: 0 });
    assert.ok(event.timestamp >= before && event.timestamp <= Date.now());
  }
  assert.doesNotMatch(JSON.stringify(warning.mock.calls), /good|project\.example|proj_a|tenant-a|actor-a|key-a|gen-4|private registry failure/);
});

test('caller cancellation during permission checking prevents owner dispatch', async () => {
  const { env, state } = fixture();
  const controller = new AbortController();
  env.MAPI_MACHINE_PERMISSION.decide = async () => { controller.abort(); return 'allow'; };
  const req = new Request(origin + '/_mapi/machine/project/status', { headers: { authorization: 'Bearer good' }, signal: controller.signal });
  assert.equal((await handleMachineIngress(req, env)).status, 503);
  assert.equal(state.dispatches, 0);
  assert.equal(state.reads, 0);
});

test('machine timing contains ordinary rejection and ignores inherited serialization', async t => {
  const { env, state } = fixture();
  env.MAPI_MACHINE_TIMING = '1';
  const lines = [];
  const log = t.mock.method(console, 'log', line => { lines.push(line); return Promise.reject(Error('private-marker')); });
  Object.defineProperty(Object.prototype, 'toJSON', { configurable: true, value() { return 'private-marker'; } });
  try {
    assert.equal((await handleMachineIngress(request(), env)).status, 200);
    await new Promise(resolve => setTimeout(resolve, 5));
    assert.equal(state.dispatches, 1);
    assert.equal(log.mock.callCount(), 2);
    assert.ok(lines.some(line => line.includes('mapi.permission.decision')));
    assert.ok(lines.every(line => !line.includes('private-marker')));
  } finally {
    delete Object.prototype.toJSON;
  }
});


test('cancellation during owner lookup prevents dispatch', async () => {
  const { env, state } = fixture();
  const controller = new AbortController();
  const get = env.NEXTGEN_APPLICATION.getByName;
  env.NEXTGEN_APPLICATION.getByName = name => { controller.abort(); return get(name); };
  const req = new Request(origin + '/_mapi/machine/project/status', { headers: { authorization: 'Bearer good' }, signal: controller.signal });
  assert.equal((await handleMachineIngress(req, env)).status, 503);
  assert.equal(state.dispatches, 0);
  assert.equal(state.reads, 0);
});

test('cancellation while owner response is pending suppresses result release', async () => {
  const { env, state } = fixture();
  const controller = new AbortController();
  env.NEXTGEN_APPLICATION.getByName = () => ({ machineProjectStatus: async () => {
    state.dispatches++;
    controller.abort();
    return { decision: 'allow', ready: true };
  } });
  const req = new Request(origin + '/_mapi/machine/project/status', { headers: { authorization: 'Bearer good' }, signal: controller.signal });
  assert.equal((await handleMachineIngress(req, env)).status, 503);
  assert.equal(state.dispatches, 1);
});
