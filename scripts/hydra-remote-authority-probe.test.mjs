import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './hydra-remote-authority-probe.js';

test('local probe requires its key and sends only fixed synthetic identity variants', async () => {
  const calls = [], env = { PROBE_KEY: 'test-key', TEST_ORIGIN: 'https://stage.example', TEST_PROJECT_ID: 'proj_test',
    AUTHORITY: { async verify(i) { calls.push(i); return ['unavailable', 'inactive', 'inactive', 'inactive'][calls.length - 1]; } } };
  const request = key => new Request('http://127.0.0.1/probe', { method: 'POST', headers: { authorization: `Bearer ${key}` }, body: '{"identity":"ignored"}' });
  assert.equal((await worker.fetch(request('bad-key'), env)).status, 404); assert.equal(calls.length, 0);
  const response = await worker.fetch(request('test-key'), env);
  assert.deepEqual(await response.json(), { matching: 'unavailable', stale: 'inactive', foreign: 'inactive', malformed: 'inactive' });
  assert.equal(calls.length, 4); assert.equal(calls[0].issuer, 'https://stage.example/oauth/proj_test');
  assert.equal(calls[0].userId, 'user_probe'); assert.equal(calls[0].sessionId, 'session_probe');
  assert.equal(calls[1].routeGeneration, 2); assert.equal(calls[2].issuer, 'https://not-registered.invalid/oauth/proj_test'); assert.equal(calls[3].sessionId, '');
});
