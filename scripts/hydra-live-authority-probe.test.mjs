import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './hydra-live-authority-probe.js';

test('live-session probe admits only authenticated identifier pairs and scopes the issuer', async () => {
  const calls = [], env = { PROBE_KEY: 'key', TEST_ORIGIN: 'https://stage.example', TEST_PROJECT_ID: 'proj_test',
    AUTHORITY: { async verify(i) { calls.push(i); return calls.length === 1 ? 'unavailable' : 'inactive'; } } };
  const req = (key, body) => new Request('http://127.0.0.1/probe', { method: 'POST', headers: { authorization: `Bearer ${key}` }, body: JSON.stringify(body) });
  assert.equal((await worker.fetch(req('wrong', { userId: 'u', sessionId: 's' }), env)).status, 404);
  assert.equal((await worker.fetch(req('key', { userId: 'u', sessionId: 's', cookie: 'not-accepted' }), env)).status, 400);
  assert.equal((await worker.fetch(req('key', { userId: 'u', sessionId: '../bad' }), env)).status, 400);
  assert.equal(calls.length, 0);
  const r = await worker.fetch(req('key', { userId: 'user_test', sessionId: 'session_test' }), env);
  assert.deepEqual(await r.json(), { current: 'unavailable', stale: 'inactive' });
  assert.equal(calls[0].issuer, 'https://stage.example/oauth/proj_test'); assert.equal(calls[0].projectId, 'proj_test');
  assert.equal(calls[0].sessionId, 'session_test'); assert.equal(calls[1].routeGeneration, 2);
});
