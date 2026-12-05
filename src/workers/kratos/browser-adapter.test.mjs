import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { BrowserAdapter } from './browser-adapter.mjs';
globalThis.crypto ??= webcrypto;
const records = new Map(), calls = []; let interrupt = false;
const storage = { async get(k) { return records.get(k); }, async put(k, v) { records.set(k, structuredClone(v)); }, async delete(k) { records.delete(k); } };
const flow = '12345678-1234-1234-1234-123456789abc';
const service = { async fetch(req) {
  const url = new URL(req.url); calls.push([req.method, url.pathname]);
  if (url.pathname === '/self-service/login/browser') return new Response(null, { status: 303, headers: { location: '/login?flow=' + flow, 'set-cookie': 'csrf_token=private; Path=/; HttpOnly' } });
  if (url.pathname === '/self-service/login/flows') return Response.json({ type: 'browser', ui: { nodes: [{ attributes: { name: 'csrf_token', value: 'csrf-secret' } }] } });
  if (url.pathname === '/self-service/login') {
    if (interrupt) { interrupt = false; throw Error('simulated interrupted upstream'); }
    const input = await req.json(); assert.equal(input.csrf_token, 'csrf-secret'); assert.match(req.headers.get('cookie'), /csrf_token=private/);
    if (input.password === 'bad') return Response.json({}, { status: 400 });
    return Response.json({ session: { active: true } }, { headers: { 'set-cookie': 'ory_kratos_session=private-session; Path=/; HttpOnly' } });
  }
  throw Error('unexpected dispatch');
} };
let consumes = 0;
const authority = { async issue(scope, jar) { assert.match(jar, /ory_kratos_session=private-session/); return 'continuation'; }, async consume(scope, token) { consumes++; if (token !== 'continuation') return null; return 'a'.repeat(64); } };
const adapter = new BrowserAdapter({ storage, service, baseURL: 'https://kratos.internal', authority, admit: async ({ identifier }) => identifier === 'user@example.invalid' });
const scope = { projectId: 'proj_a', orgId: 'org_a', generation: 1, origin: 'https://a.example' };
const req = (path, method = 'GET', data, extra = {}) => new Request(scope.origin + path, { method, headers: { ...(method !== 'GET' ? { origin: scope.origin, 'content-type': 'application/json' } : {}), ...extra }, ...(data ? { body: JSON.stringify(data) } : {}) });
let result = await adapter.fetch(req('/__nextgen/flows', 'POST', { project_id: scope.projectId, purpose: 'login' }), scope);
assert.equal(result.status, 201); const flowCookie = result.headers.get('set-cookie').split(';', 1)[0]; const id = (await result.json()).id;
assert.equal((await adapter.fetch(req('/__nextgen/flows/' + id), scope)).status, 403);
assert.equal((await adapter.fetch(req('/__nextgen/flows/' + id, 'GET', null, { cookie: flowCookie }), { ...scope, orgId: 'org_b' })).status, 403);
assert.equal((await adapter.fetch(req('/__nextgen/flows/' + id, 'GET', null, { cookie: flowCookie }), scope)).status, 200);
const submit = password => req('/__nextgen/flows/' + id + '/submit', 'POST', { action: 'submit', fields: { identifier: 'user@example.invalid', password } }, { cookie: flowCookie });
// Rejections carry a valid flow cookie and leave the same flow reusable.
const candidate = { action: 'submit', fields: { identifier: 'user@example.invalid', password: 'good' } };
const beforeRejectedSubmit = calls.length;
for (const [body, headers] of [
  [{ ...candidate, return_to: 'https://foreign.example' }, { cookie: flowCookie }],
  [candidate, { cookie: flowCookie, origin: '' }],
  [candidate, { cookie: flowCookie, origin: 'https://foreign.example' }],
]) assert.equal((await adapter.fetch(req('/__nextgen/flows/' + id + '/submit', 'POST', body, headers), scope)).status, 403);
assert.equal(calls.length, beforeRejectedSubmit);
assert.equal((await adapter.fetch(req('/__nextgen/flows/' + id, 'GET', null, { cookie: flowCookie }), scope)).status, 200);
const denied = req('/__nextgen/flows/' + id + '/submit', 'POST', { action: 'submit', fields: { identifier: 'foreign@example.invalid', password: 'good' } }, { cookie: flowCookie });
const callsBeforeDenial = calls.length; result = await adapter.fetch(denied, scope); assert.equal(result.status, 400); assert.ok((await result.json()).step.error); assert.equal(calls.length, callsBeforeDenial);
result = await adapter.fetch(submit('bad'), scope); assert.equal(result.status, 400); assert.ok((await result.json()).step.error);
result = await adapter.fetch(submit('good'), scope); assert.equal(result.status, 200); assert.equal((await result.json()).handoff_token, 'continuation');
assert.equal((await adapter.fetch(submit('good'), scope)).status, 403);
assert.equal((await adapter.fetch(req('/__nextgen/sessions/exchange?project_id=proj_a', 'POST', { handoff_token: 'continuation' }), scope)).status, 403);
const rejectedExchange = await adapter.fetch(req('/__nextgen/sessions/exchange?project_id=proj_a', 'POST', { handoff_token: 'continuation', return_to: 'https://foreign.example' }, { cookie: flowCookie }), scope);
assert.equal(rejectedExchange.status, 403);
assert.equal(consumes, 0, 'rejected exchange does not consume the handoff');
result = await adapter.fetch(req('/__nextgen/sessions/exchange?project_id=proj_a', 'POST', { handoff_token: 'continuation' }, { cookie: flowCookie }), scope); assert.equal(result.status, 200);
assert.equal((await adapter.fetch(req('/__nextgen/sessions/exchange?project_id=proj_a', 'POST', { handoff_token: 'continuation' }, { cookie: flowCookie }), scope)).status, 403); assert.match(result.headers.get('set-cookie'), /^__Host-mapi_session=/);
const count = calls.length;
assert.equal((await adapter.fetch(req('/__nextgen/flows', 'POST', { project_id: scope.projectId, purpose: 'login' }, { origin: 'https://foreign.example' }), scope)).status, 403);
assert.equal((await adapter.fetch(req('/__nextgen/sessions/exchange?project_id=proj_a&project_id=proj_a', 'POST', { handoff_token: 'continuation' }, { cookie: flowCookie }), scope)).status, 403);
for (const path of ['/self-service/login/api', '/admin/identities', '/__nextgen/flows/', '/__nextgen/flows/flow_bad/submit/']) assert.equal((await adapter.fetch(req(path), scope)).status, 404);
assert.equal(calls.length, count);
// An uncertain submit fences the old flow; restart creates a new usable flow.
result = await adapter.fetch(req('/__nextgen/flows', 'POST', { project_id: scope.projectId, purpose: 'login' }), scope);
const interruptedCookie = result.headers.get('set-cookie').split(';', 1)[0], interruptedId = (await result.json()).id;
interrupt = true;
result = await adapter.fetch(req('/__nextgen/flows/' + interruptedId + '/submit', 'POST', { action: 'submit', fields: { identifier: 'user@example.invalid', password: 'good' } }, { cookie: interruptedCookie }), scope);
assert.equal(result.status, 503);
assert.equal((await adapter.fetch(req('/__nextgen/flows/' + interruptedId, 'GET', null, { cookie: interruptedCookie }), scope)).status, 403);
result = await adapter.fetch(req('/__nextgen/flows', 'POST', { project_id: scope.projectId, purpose: 'login' }), scope);
assert.equal(result.status, 201); const freshCookie = result.headers.get('set-cookie').split(';', 1)[0], freshId = (await result.json()).id;
assert.equal((await adapter.fetch(req('/__nextgen/flows/' + freshId, 'GET', null, { cookie: freshCookie }), scope)).status, 200);
console.log('Browser adapter mock contract and interrupted-submit fence passed.');

const admitted = Promise.withResolvers();
const release = Promise.withResolvers();
let admissions = 0;
const parallel = new BrowserAdapter({storage, service, baseURL:'https://kratos.internal', authority, parallelFlows:true, async admit() {
  if (++admissions === 1) {
    admitted.resolve();
    await release.promise;
  }
  return true;
}});
const startParallel = () => parallel.fetch(req('/flows', 'POST', {project_id:scope.projectId, purpose:'login'}), scope);
const first = await startParallel();
assert.equal(first.status, 201);
const firstCookie = first.headers.get('set-cookie').split(';', 1)[0];
const {id:firstId} = await first.json();
const attempt = prefix => parallel.fetch(req(prefix+'/flows/'+firstId+'/submit', 'POST', candidate, {cookie:firstCookie}), scope);
const firstSubmit = attempt('/api/v1');
await admitted.promise;
assert.equal(records.get('flow:'+firstId.slice(5)).phase, 'ready');
const replay = attempt('/__nextgen');
try {
  assert.equal((await startParallel()).status, 201);
} finally {
  release.resolve();
}
assert.deepEqual((await Promise.all([firstSubmit, replay])).map(response=>response.status), [200,403]);
assert.equal(admissions, 1, 'aliases must wait before admission or flow state mutation');
console.log('Parallel flow lock protects admission while the stored flow is still ready.');
