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

test('registry drift labels isolate differences without exposing values or accepting a changed snapshot', () => {
  const before = {
    owner: { bootId: 'owner', handlerStarts: 0, changes: 0, auditEvents: 0 },
    registry: { bootId: 'private-boot', changes: 12, schemaDigest: 'private-schema' },
  };
  for (const [field, value, label] of [
    ['bootId', 'private-replacement', 'boot'], ['changes', 234567, 'changes'],
    ['schemaDigest', 'private-digest', 'schema'], ['private-unknown', 'private-data', null],
  ]) {
    const after = structuredClone(before);
    after.registry[field] = value;
    const result = capacityEvidence(before, after, 0);
    assert.equal(result.stableStateAndExpectedStarts, false);
    assert.deepEqual(result.mismatch, { registry: true, owner: false });
    assert.deepEqual(result.registryMismatch, {
      boot: label === 'boot', changes: label === 'changes', schema: label === 'schema',
    });
    assert.doesNotMatch(JSON.stringify(result), /private|234567/);
  }
  assert.equal('registryMismatch' in capacityEvidence(before, structuredClone(before), 0), false);
});
