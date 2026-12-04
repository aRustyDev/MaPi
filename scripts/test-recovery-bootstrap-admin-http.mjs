import assert from 'node:assert/strict';
import { bootstrapAdminHTTPNamespace, handleBootstrapAdmin } from '../worker/recovery-bootstrap-admin-http.js';

let calls = 0, key = '';
const namespace = { getByName(name) { key = name; return {
  async register(secret, evidence) { assert.equal(secret, 'internal-secret'); calls++; return { registered: true, projectId: evidence.projectId }; },
  async advance(secret) { assert.equal(secret, 'internal-secret'); calls++; return { done: true, cursor: 1 }; },
  async auditStatus(secret) { assert.equal(secret, 'internal-secret'); calls++; return { done: true, cursor: 1 }; },
}; } };
const env = { MAPI_LOCAL_TEST: '1', MAPI_RECOVERY_AUTHORITY_HTTP_STAGING_ENABLED: '1',
  MAPI_CLIENT_SOURCE_REGISTER_ACCESS_AUD: 'client-aud', MAPI_REPLAY_SOURCE_REGISTER_ACCESS_AUD: 'replay-aud',
  MAPI_RP_REGISTER_ACCESS_AUD: 'rp-register-aud', MAPI_RP_ADVANCE_ACCESS_AUD: 'rp-advance-aud', MAPI_RP_STATUS_ACCESS_AUD: 'rp-status-aud',
  RECOVERY_BOOTSTRAP_SOURCE_AUTHORITY: namespace, RECOVERY_BOOTSTRAP_RP_AUTHORITY: namespace,
  MAPI_BOOTSTRAP_SOURCE_CONTROL_TOKEN: 'internal-secret', MAPI_BOOTSTRAP_RP_CONTROL_TOKEN: 'internal-secret' };
const make = (path, body) => new Request(`https://authority.example${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const evidence = { projectId: 'project', kind: 'client' }, signature = 'A'.repeat(86);
const body = { projectId: 'project', evidence, signature }, path = '/v1/inventory/authority/client/register';
for (const ctx of [{}, { access: { aud: 'replay-aud' } }]) assert.equal((await handleBootstrapAdmin(make(path, body), env, ctx)).status, 403);
assert.equal((await handleBootstrapAdmin(make(path, body), { ...env, MAPI_LOCAL_TEST: '0' }, { access: { aud: 'client-aud' } })).status, 404);
assert.equal((await handleBootstrapAdmin(make(path, body), { ...env, MAPI_RECOVERY_AUTHORITY_HTTP_STAGING_ENABLED: '0' }, { access: { aud: 'client-aud' } })).status, 404);
assert.equal((await handleBootstrapAdmin(make(path, { ...body, projectId: 'other' }), env, { access: { aud: 'client-aud' } })).status, 400);
assert.equal((await handleBootstrapAdmin(make(path, { ...body, evidence: { ...evidence, kind: 'replay' } }), env, { access: { aud: 'client-aud' } })).status, 400);
assert.equal((await handleBootstrapAdmin(make(path, { ...body, signature: 'bad' }), env, { access: { aud: 'client-aud' } })).status, 400);
assert.equal((await handleBootstrapAdmin(make(path, { ...body, token: 'internal-secret' }), env, { access: { aud: 'client-aud' } })).status, 400);
assert.equal((await handleBootstrapAdmin(make(path, { ...body, evidence: { ...evidence, extra: 'x'.repeat(40000) } }), env, { access: { aud: 'client-aud' } })).status, 503);
assert.equal(calls, 0);
const client = bootstrapAdminHTTPNamespace({ origin: 'https://authority.example', clientId: 'id', clientSecret: 'access', controlToken: 'caller-secret', role: 'client',
  fetcher: async (url, options) => { assert(!options.body.includes('caller-secret')); return handleBootstrapAdmin(new Request(url, options), env, { access: { aud: 'client-aud' } }); },
}).getByName('project');
await assert.rejects(() => client.register('wrong', evidence, signature), /Invalid bootstrap administration request/);
assert.equal((await client.register('caller-secret', evidence, signature)).registered, true);
assert.equal(key, JSON.stringify(['project', 'client']));
const changedResponse = bootstrapAdminHTTPNamespace({ origin: 'https://authority.example', clientId: 'id', clientSecret: 'access', controlToken: 'caller-secret', role: 'client',
  fetcher: async () => Response.json({ projectId: 'project', role: 'client', operation: 'register', requestDigest: 'b'.repeat(64), value: { registered: true } }, { headers: { 'cache-control': 'no-store' } }),
}).getByName('project');
await assert.rejects(() => changedResponse.register('caller-secret', evidence, signature), /operation uncertain/);
const rpRequest = { projectId: 'project' };
assert.equal((await handleBootstrapAdmin(make('/v1/inventory/authority/rp/advance', { projectId: 'project', request: rpRequest }), env, { access: { aud: 'rp-register-aud' } })).status, 403);
assert.equal((await handleBootstrapAdmin(make('/v1/inventory/authority/rp/advance', { projectId: 'project', request: rpRequest }), env, { access: { aud: 'rp-advance-aud' } })).status, 200);
assert.equal((await handleBootstrapAdmin(make('/v1/inventory/authority/rp/status', { projectId: 'project', request: rpRequest }), env, { access: { aud: 'rp-advance-aud' } })).status, 403);
assert.equal((await handleBootstrapAdmin(make('/v1/inventory/authority/rp/status', { projectId: 'project', request: rpRequest }), env, { access: { aud: 'rp-status-aud' } })).status, 200);
const invalidStatus = bootstrapAdminHTTPNamespace({ origin: 'https://authority.example', clientId: 'id', clientSecret: 'access', controlToken: 'caller-secret', role: 'rp', action: 'status',
  fetcher: async (url, options) => { const response = await handleBootstrapAdmin(new Request(url, options), env, { access: { aud: 'rp-status-aud' } }); const value = await response.json(); value.value.cursor = -1; return Response.json(value, { headers: { 'cache-control': 'no-store' } }); },
}).getByName('project');
await assert.rejects(() => invalidStatus.auditStatus('caller-secret', rpRequest), /operation uncertain/);
const maxRps = Array.from({ length: 128 }, (_, i) => `${String(i).padStart(3, '0')}${'x'.repeat(125)}`);
assert.equal((await handleBootstrapAdmin(make('/v1/inventory/authority/rp/register', { projectId: 'project', evidence: { projectId: 'project', rpIds: maxRps }, signature }), env, { access: { aud: 'rp-register-aud' } })).status, 200);
assert.equal(calls, 5);
console.log('Bootstrap administration isolates roles, projects and production gates, and keeps internal control tokens off HTTP.');
