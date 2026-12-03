import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

const base = process.env.TALOS_URL;
const target = new URL(base || '');
if (!(target.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname))) throw Error('TALOS_URL must use HTTP loopback');
const secrets = JSON.parse(await readFile(process.env.TALOS_SECRETS_FILE || '.mapi/talos-staging-secrets.json', 'utf8'));
const issue = '/v2alpha1/admin/issuedApiKeys', verify = '/v2alpha1/admin/apiKeys:verify';
async function post(path, body, token) {
  const res = await fetch(new URL(path, base), { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify(body), redirect: 'manual' });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : {} };
}
assert.equal((await fetch(new URL('/__test/key-count', base), { headers: { authorization: `Bearer ${secrets.PROJECT_A_TOKEN}` }, redirect: 'manual' })).status, 404);
assert.equal((await fetch(new URL('/__test/fail-rotation', base), { method: 'POST', headers: { authorization: `Bearer ${secrets.PROJECT_A_TOKEN}` }, redirect: 'manual' })).status, 404);
assert.equal((await fetch(new URL(verify, base), { method: 'POST', headers: { authorization: 'Bearer invalid' } })).status, 401);
for (const credential of ['eyJabc.def.ghi', 'mc_v1_example']) assert.equal((await post(verify + '?probe=1', { credential }, secrets.PROJECT_A_TOKEN)).status, 404);
for (const [token, other] of [[secrets.PROJECT_A_TOKEN, secrets.PROJECT_B_TOKEN], [secrets.PROJECT_B_TOKEN, secrets.PROJECT_A_TOKEN]]) {
  const created = await post(issue, { name: 'synthetic-smoke', actor_id: 'synthetic', scopes: ['read'], ttl: '3600s', request_id: randomUUID() }, token);
  assert.equal(created.status, 201); assert.ok(created.body.secret);
  assert.equal((await post(verify, { credential: created.body.secret }, token)).body.is_valid, true);
  assert.equal((await post(verify, { credential: created.body.secret }, other)).body.is_valid, false);
  const rotated = await post(`${issue}/${created.body.issued_api_key.key_id}:rotate`, {}, token);
  assert.equal(rotated.status, 201); assert.ok(rotated.body.secret);
  assert.equal((await post(verify, { credential: created.body.secret }, token)).body.is_valid, false);
  assert.equal((await post(verify, { credential: rotated.body.secret }, token)).body.is_valid, true);
  assert.equal((await post(`${issue}/${rotated.body.issued_api_key.key_id}:revoke`, {}, token)).status, 204);
  const denied = await Promise.all(Array.from({ length: 16 }, () => post(verify, { credential: rotated.body.secret }, token)));
  for (const result of denied) { assert.equal(result.body.is_valid, false); assert.equal(result.body.error_code, 'VERIFICATION_ERROR_REVOKED'); }
}
console.log('Both synthetic projects passed issue, verify, rotation, revocation, immediate denial and isolation.');
