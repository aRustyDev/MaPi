import assert from 'node:assert/strict';
import { handleManagementApp } from '../worker/management-ingress.js';
import { isAdminManagementRoute } from '../worker/management-proxy.js';

// workerd exposes the typed-array encoder even on hosts running Node 24.
Uint8Array.prototype.toBase64 ??= function () { return Buffer.from(this).toString('base64'); };

const origin = 'https://project.example';
const route = { origin, object_name: 'owner', project_id: 'proj_abc', generation: 4, state: 'active' };
let calls = [], readiness = true, nextStatus = 200;
const registry = { async resolve() { return route; } };
const object = {
  async identity() { return route.project_id; },
  async status() { return { recoveryReady: true, fenceReady: true, maintenance: false, adminAuthorityReady: readiness }; },
  async handleRequest(request, authority) { calls.push({ request, authority }); return { status: nextStatus, headers: {}, body: '' }; },
};
const env = { MAPI_MANAGEMENT_ENABLED: '1', MAPI_ADMIN_INTAKE_ENABLED: '1', PROJECT_REGISTRY: { getByName: () => registry }, NEXTGEN_APPLICATION: { getByName: () => object } };
const fallback = { async fetch() { return new Response(null, { status: 404 }); } };
const send = (path, options = {}, variables = env) => handleManagementApp(new Request(origin + path, options), variables, fallback);
const headers = { cookie: '__Host-zitadel_session=synthetic', authorization: 'Bearer synthetic', origin, 'x-zitadel-csrf': 'synthetic-csrf', 'idempotency-key': 'synthetic-key', 'content-type': 'application/json', 'x-principal-id': 'attacker', 'x-forwarded-host': 'attacker.example' };
for (const [method, path] of [['POST', '/grants?project_id=proj_abc'], ['DELETE', '/api/v1/grants/asgn_abc?project_id=proj_abc'], ['GET', '/api/v1/projects/proj_abc/admins']]) {
  assert.equal(isAdminManagementRoute(method, new URL(origin + path).pathname), true);
  const response = await send(path, { method, headers, ...(method === 'POST' ? { body: '{}' } : {}) });
  assert.equal(response.status, 200);
  const { request, authority } = calls.at(-1);
  assert.equal(request.url, origin + path);
  assert.equal(request.headers.cookie[0], headers.cookie);
  assert.equal(request.headers.authorization[0], headers.authorization);
  assert.equal(request.headers['x-zitadel-csrf'][0], headers['x-zitadel-csrf']);
  assert.equal(request.headers['idempotency-key'][0], headers['idempotency-key']);
  assert.equal(request.headers['x-principal-id'], undefined);
  assert.equal(request.headers['x-forwarded-host'], undefined);
  assert.deepEqual(authority, { projectId: route.project_id, origin, objectName: route.object_name, generation: route.generation });
}
for (const [method, path] of [['POST', '/grants/query'], ['GET', '/grants/asgn_abc'], ['DELETE', '/grants/asgn_abc%2Fextra'], ['GET', '/projects/proj_abc/admins/']]) assert.equal(isAdminManagementRoute(method, path), false);
const before = calls.length;
for (const path of ['/grants', '/grants?project_id=proj_other', '/grants?project_id=proj_abc&project_id=proj_abc']) assert.equal((await send(path, { method: 'POST', body: '{}' })).status, 403);
assert.equal((await send('/projects/proj_other/admins')).status, 403);
assert.equal((await send('/grants?project_id=proj_abc', { method: 'POST', body: '{}', headers: { origin: 'https://other.example' } })).status, 403);
assert.equal(calls.length, before);
assert.equal((await send('/grants?project_id=proj_abc', { method: 'POST', body: '{}' }, { ...env, MAPI_ADMIN_INTAKE_ENABLED: '0' })).status, 404);
readiness = false;
assert.equal((await send('/grants?project_id=proj_abc', { method: 'POST', body: '{}' })).status, 503);
assert.equal(calls.length, before);
readiness = true;
for (const failure of [401, 403, 503]) { nextStatus = failure; assert.equal((await send('/grants?project_id=proj_abc', { method: 'POST', body: '{}' })).status, failure); }
console.log('Admin intake route, readiness, scope and security-header forwarding passed.');

// The inner lookup can change after the outer readiness check.
let reads = 0, reached = 0;
const moved = { ...route, object_name: 'second-owner', generation: 5 };
const raceEnv = { ...env,
  PROJECT_REGISTRY: { getByName: () => ({ async resolve() { return ++reads === 1 ? route : moved; } }) },
  NEXTGEN_APPLICATION: { getByName(name) { return name === 'owner' ? object : {
    async identity() { return route.project_id; },
    async status() { return { recoveryReady: true, fenceReady: true, maintenance: false }; },
    async handleRequest() { reached++; throw new Error('unsafe owner'); },
  }; } },
};
assert.equal((await send('/grants?project_id=proj_abc', { method: 'POST', body: '{}' }, raceEnv)).status, 503);
assert.equal(reached, 0);
console.log('Admin intake rejects an unready owner after route changes.');

const diagnostics = [];
const originalError = console.error;
const revoke = '/api/v1/grants/asgn_abc?project_id=proj_abc';
const revokeOptions = { method: 'DELETE', headers };
const diagnosticEnv = { ...env, MAPI_ADMIN_FAILURE_DIAGNOSTICS: '1' };
try {
  console.error = message => diagnostics.push(JSON.parse(message));
  readiness = false;
  assert.equal((await send(revoke, revokeOptions)).status, 503);
  assert.equal(diagnostics.length, 0, 'diagnostics require an explicit opt-in');
  const unready = await send(revoke, revokeOptions, diagnosticEnv);
  assert.equal(unready.status, 503);
  assert.equal(await unready.text(), '');
  assert.equal(unready.headers.get('cache-control'), 'no-store');
  readiness = true;

  const brokenRegistry = { getByName() { throw new Error('private synthetic request data'); } };
  const unavailable = await send(revoke, revokeOptions, { ...diagnosticEnv, PROJECT_REGISTRY: brokenRegistry });
  assert.equal(unavailable.status, 503);
  assert.equal(await unavailable.text(), '');

  reads = 0;
  const afterRouteChange = await send(revoke, revokeOptions, {
    ...raceEnv,
    MAPI_ADMIN_FAILURE_DIAGNOSTICS: '1',
    PROJECT_REGISTRY: { getByName: () => ({ async resolve() { return ++reads === 1 ? route : moved; } }) },
  });
  assert.equal(afterRouteChange.status, 503);
} finally {
  console.error = originalError;
}
assert.deepEqual(diagnostics, ['owner_unready', 'exception', 'owner_unready'].map(reason => ({
  event: 'mapi.admin.unavailable', operation: 'delete', phase: 'owner_ingress', reason,
})));
console.log('Admin ingress diagnostics are opt-in, redacted, and preserve the empty 503.');
