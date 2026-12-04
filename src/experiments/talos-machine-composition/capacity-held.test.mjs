import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runCapacityHeldProbe } from './capacity-held.mjs';

function fixture({ progress = true, freshStatus = 401, freshBytes = 0, heldBytes = 0 } = {}) {
  let state = 'idle', revoked = false, count = 0, heldResolve;
  const calls = [];
  const client = {
    async hold(op) {
      calls.push(op);
      if (op === 'arm') { state = 'armed'; return { status: 200, body: { state, receipt: 'private-receipt' } }; }
      if (op === 'observe') return { status: 200, body: { state } };
      if (op === 'release') { state = 'released'; heldResolve({ status: revoked ? 401 : 200, bytes: heldBytes }); state = 'done'; return { status: 200, body: { state: 'released' } }; }
    },
    async key() { calls.push('revoke'); revoked = true; return { status: 204 }; },
    machine(_fixture, secret) {
      assert.equal(secret, 'private-secret');
      if (state === 'armed') { state = 'held'; return new Promise(resolve => { heldResolve = resolve; }); }
      calls.push('fresh'); return Promise.resolve({ status: freshStatus, bytes: freshBytes });
    },
  };
  const pause = async () => { if (progress && state === 'held') count++; };
  return { client, calls, pause, successCount: () => count };
}

test('both projects prove ordinary traffic during held revoke and return only fixed results', async () => {
  const fixtures = [fixture(), fixture()];
  const results = await Promise.all(fixtures.map((f, i) => runCapacityHeldProbe(f.client, i,
    { keyId: 'private-key-id', secret: 'private-secret' }, { offering: () => true, successCount: f.successCount, pause: f.pause })));
  assert.deepEqual(results, [{ passed: true, failedAt: null, cleanup: true }, { passed: true, failedAt: null, cleanup: true }]);
  for (const f of fixtures) assert.ok(f.calls.indexOf('revoke') < f.calls.indexOf('fresh') && f.calls.indexOf('fresh') < f.calls.indexOf('release'));
  assert.doesNotMatch(JSON.stringify(results), /private/);
});

test('missing same-project traffic fails and retires before release', async () => {
  const f = fixture({ progress: false });
  const result = await runCapacityHeldProbe(f.client, 0, { keyId: 'private-key-id', secret: 'private-secret' },
    { offering: () => true, successCount: f.successCount, pause: f.pause });
  assert.deepEqual(result, { passed: false, failedAt: 'traffic', cleanup: true });
  assert.ok(f.calls.indexOf('revoke') < f.calls.indexOf('release'));
});

test('a fresh allow fails rather than being counted as a revoked denial', async () => {
  const f = fixture({ freshStatus: 200 });
  const result = await runCapacityHeldProbe(f.client, 0, { keyId: 'private-key-id', secret: 'private-secret' },
    { offering: () => true, successCount: f.successCount, pause: f.pause });
  assert.deepEqual(result, { passed: false, failedAt: 'fresh', cleanup: true });
});

test('expired offer window fails and retires the separate key without dispatch', async () => {
  const f = fixture();
  const result = await runCapacityHeldProbe(f.client, 0, { keyId: 'private-key-id', secret: 'private-secret' },
    { offering: () => false, successCount: f.successCount, pause: f.pause });
  assert.deepEqual(result, { passed: false, failedAt: 'arm', cleanup: true });
  assert.deepEqual(f.calls, ['revoke']);
});

for (const [label, options, expected] of [
  ['fresh', { freshBytes: 1 }, 'fresh'],
  ['held', { heldBytes: 1 }, 'release'],
]) test(`${label} 401 with a body is rejected`, async () => {
  const f = fixture(options);
  const result = await runCapacityHeldProbe(f.client, 0, { keyId: 'private-key-id', secret: 'private-secret' },
    { offering: () => true, successCount: f.successCount, pause: f.pause });
  assert.deepEqual(result, { passed: false, failedAt: expected, cleanup: true });
});
