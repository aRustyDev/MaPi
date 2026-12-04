import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aggregateProfile, runMixedLoad } from './mixed-scheduler.mjs';

function fakeClock() {
  let time = 0;
  return { now: () => time, sleep: async (ms) => { time += ms; await Promise.resolve(); } };
}
test('aggregate profile offers each operation independently', async () => {
  const calls = { pointCheck: 0, adminList: 0, mutation: 0, coldControl: 0 };
  const adapter = Object.fromEntries(Object.keys(calls).map((name) => [name, async () => { calls[name]++; }]));
  const result = await runMixedLoad({ operations: aggregateProfile(adapter), durationMs: 2000, clock: fakeClock() });
  for (const [name, count] of Object.entries({ pointCheck: 30, adminList: 4, mutation: 2, coldControl: 2 })) {
    assert.equal(result.operations[name].offered, count);
    assert.equal(result.operations[name].achieved, count);
    assert.equal(calls[name], count);
    assert.equal(result.operations[name].errors, 0);
    assert.equal(result.operations[name].skipped, 0);
  }
});
test('bounds outstanding work and counts failures without leaking messages', async () => {
  let release;
  const pending = new Promise((done) => { release = done; });
  const clock = fakeClock();
  const promise = runMixedLoad({ durationMs: 1000, maxOutstanding: 1, clock, operations: {
    busy: { rate: 2, run: () => pending },
    failing: { rate: 2, run: () => { throw new Error('secret'); } },
  } });
  await new Promise((done) => setImmediate(done));
  release();
  const result = await promise;
  assert.equal(result.peakOutstanding, 1);
  assert.equal(result.operations.busy.offered, 2);
  assert.equal(result.operations.busy.skipped, 1);
  assert.equal(result.operations.failing.skipped, 2);
  assert.ok(!JSON.stringify(result).includes('secret'));
});
test('records failed requests and nearest-rank latency percentiles', async () => {
  let time = 0;
  const result = await runMixedLoad({ durationMs: 1000, clock: { now: () => time, sleep: async (ms) => { time += ms; await Promise.resolve(); } }, operations: {
    check: { rate: 1, run: async () => { time += 42; throw Error('secret'); } },
  } });
  assert.deepEqual(result.operations.check, { offered: 1, achieved: 0, skipped: 0, errors: 1, p50Ms: 42, p95Ms: 42, p99Ms: 42 });
});
