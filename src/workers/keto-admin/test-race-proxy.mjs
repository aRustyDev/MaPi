import assert from 'node:assert/strict';
import { timingSafeEqual } from 'node:crypto';
import proxy from './race-proxy.mjs';

crypto.subtle.timingSafeEqual = timingSafeEqual;

const token = 'a'.repeat(64);
const ticket = '12345678-1234-1234-1234-123456789abc';
let calls = 0;
const env = { MAPI_ADMIN_RACE_TOKEN: token, RACE: {
  async arm() { calls++; return { phase: 'armed', ticket }; },
  async state(value) { assert.equal(value, ticket); calls++; return { phase: 'held' }; },
  async release(value) { assert.equal(value, ticket); calls++; return { phase: 'released' }; },
} };
function request(path, auth = token, body = {}) {
  return new Request(`http://127.0.0.1/race/${path}`, { method: 'POST', headers: { authorization: `Bearer ${auth}` }, body: JSON.stringify(body) });
}
assert.equal((await proxy.fetch(request('arm', 'b'.repeat(64)), env)).status, 404);
assert.equal((await proxy.fetch(new Request('http://localhost/race/arm', { method: 'POST', headers: { authorization: `Bearer ${token}` } }), env)).status, 404);
assert.equal((await proxy.fetch(request('state', token, { ticket: 'invalid' }), env)).status, 400);
assert.equal(calls, 0);
assert.deepEqual(await (await proxy.fetch(request('arm'), env)).json(), { phase: 'armed', ticket });
assert.deepEqual(await (await proxy.fetch(request('state', token, { ticket }), env)).json(), { phase: 'held' });
assert.deepEqual(await (await proxy.fetch(request('release', token, { ticket }), env)).json(), { phase: 'released' });
assert.equal(calls, 3);
