import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startCapacityObserver } from './capacity-observer.mjs';
import { capacityEvidence } from './capacity-evidence.mjs';

test('observer counts bounded read failures and settles on stop', async () => {
  const abort = new AbortController();
  let stop;
  let release;
  const called = new Promise(resolve => { release = resolve; });
  const observer = startCapacityObserver(async index => {
    if (index === 1) { release(); throw Error('private'); }
  }, { signal: abort.signal, deadline: performance.now() + 1000, intervalMs: 1 });
  await called;
  stop = await observer.stop();
  assert.deepEqual(stop, { attempts: 2, failures: 1 });
});

test('observer stops on cancellation and never starts after deadline', async () => {
  const abort = new AbortController();
  let calls = 0;
  const observer = startCapacityObserver(() => { calls++; }, { signal: abort.signal, deadline: performance.now() - 1, intervalMs: 1 });
  await new Promise(resolve => setTimeout(resolve, 5));
  assert.deepEqual(await observer.stop(), { attempts: 0, failures: 0 });
  assert.equal(calls, 0);
  const other = startCapacityObserver(() => { calls++; }, { signal: abort.signal, deadline: performance.now() + 1000, intervalMs: 1000 });
  abort.abort();
  assert.deepEqual(await other.stop(), { attempts: 0, failures: 0 });
});

test('snapshot mismatches expose only component labels', () => {
  const before = { owner: { bootId: 'x', handlerStarts: 0, changes: 0, auditEvents: 0 }, registry: { bootId: 'private' } };
  const after = structuredClone(before); after.registry.bootId = 'different';
  assert.deepEqual(capacityEvidence(before, after, 0).mismatch, { registry: true, owner: false });
});
