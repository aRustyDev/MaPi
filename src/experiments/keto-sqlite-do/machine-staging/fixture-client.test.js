import { test } from 'node:test';
import assert from 'node:assert/strict';
import client from './fixture-client.js';
const gate = 'a'.repeat(64);
function request(body = { index: 1, grant: true }, header = gate, url = 'http://127.0.0.1:8792/fixture/grant') {
  return new Request(url, { method: 'POST', headers: { 'x-fixture-gate': header }, body: JSON.stringify(body) });
}
test('only the gated fixed loopback route forwards a scoped index', async () => {
  const calls = [], env = { KETO_FIXTURE_GATE: gate, FIXTURE_CONTROL: { setGrant: async (...args) => { calls.push(args); return 'ok'; } } };
  assert.equal((await client.fetch(request(), env)).status, 204);
  assert.deepEqual(calls, [[1, true]]);
  assert.equal((await client.fetch(request(undefined, 'b'.repeat(64)), env)).status, 403);
  assert.equal((await client.fetch(request({ index: 1, grant: true, principalId: 'other' }), env)).status, 400);
  assert.equal((await client.fetch(request(undefined, gate, 'https://example.com/fixture/grant'), env)).status, 404);
  assert.equal((await client.fetch(request(undefined, gate, 'http://localhost/fixture/grant?x=1'), env)).status, 404);
  assert.equal(calls.length, 1);
});
