import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aggregateProfile, MixedLoadFailure, runMixedLoad } from './mixed-scheduler.mjs';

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
    const metrics = result.operations[name];
    assert.equal(metrics.attempted, count);
    assert.equal(metrics.achieved, count);
    assert.equal(metrics.successfulLatency.count, count);
    assert.equal(metrics.achievedPerSecond, count / 2);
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
  assert.equal(result.operations.failing.skips.capacity, 2);
  assert.equal(result.operations.failing.attempted, 0);
  assert.ok(!JSON.stringify(result).includes('secret'));
});
test('records failed requests and nearest-rank latency percentiles', async () => {
  let time = 0;
  const result = await runMixedLoad({ durationMs: 1000, clock: { now: () => time, sleep: async (ms) => { time += ms; await Promise.resolve(); } }, operations: {
    check: { rate: 1, run: async () => { time += 42; throw Error('secret'); } },
  } });
  const counts = result.operations.check;
  assert.equal(counts.offered, 1);
  assert.equal(counts.attempted, 1);
  assert.equal(counts.errors, 1);
  assert.equal(counts.p95Ms, 42);
  assert.equal(counts.successfulLatency.p95Ms, null);
  assert.deepEqual(counts.failures, { unclassified: 1 });
  assert.ok(!JSON.stringify(result).includes('secret'));
});

test('separates a failed request from later scheduled arrivals that were stopped', async () => {
  let failed = false;
  const clock = fakeClock();
  const result = await runMixedLoad({ durationMs: 3000, clock, operations: {
    write: { rate: 1, available: () => !failed, run: () => {
      failed = true;
      throw new MixedLoadFailure('timeout');
    } },
  } });
  const counts = result.operations.write;
  assert.equal(counts.offered, 3);
  assert.equal(counts.attempted, 1);
  assert.equal(counts.errors, 1);
  assert.deepEqual(counts.failures, { timeout: 1 });
  assert.equal(counts.skips.stopped, 2);
  assert.equal(counts.achieved, 0);
});

test('preserves arrival sequence numbers after a skipped slot', async () => {
  const sequences = [];
  let check = 0;
  await runMixedLoad({ durationMs: 3_000, clock: fakeClock(), operations: {
    read: {
      rate: 1,
      available: () => check++ !== 1,
      run: async ({ sequence }) => { sequences.push(sequence); },
    },
  } });
  assert.deepEqual(sequences, [0, 2]);
});

test('controlled stop preserves in-flight evidence and retries without offering later arrivals', async () => {
  const stop = new AbortController();
  let time = 0, wake, finish;
  const clock = { now: () => time, sleep: () => new Promise((resolve) => { wake = resolve; }) };
  const resultPromise = runMixedLoad({
    durationMs: 2000, signal: stop.signal, clock, operations: {
      pointCheck: { rate: 4, run: ({ recordRetry }) => {
        recordRetry();
        return new Promise((resolve) => { finish = resolve; });
      } },
    },
  });
  await new Promise((resolve) => setImmediate(resolve));
  time = 125;
  stop.abort();
  wake();
  time = 150;
  finish();
  const result = await resultPromise;
  assert.equal(result.interrupted, true);
  assert.equal(result.offerWindowMs, 125);
  assert.equal(result.elapsedMs, 150);
  assert.equal(result.operations.pointCheck.offered, 1);
  assert.equal(result.operations.pointCheck.achieved, 1);
  assert.equal(result.operations.pointCheck.retries, 1);
  assert.equal(result.operations.pointCheck.skipped, 0);
});

test('fractional monotonic start preserves a completed planned offer window', async () => {
  let time = 56000.108785658646;
  const clock = { now: () => time, sleep: async ms => { time += ms; await Promise.resolve(); } };
  const result = await runMixedLoad({ durationMs: 45000, clock, operations: { check: { rate: 100, run: async () => {} } } });
  assert.equal(result.operations.check.offered, 4500);
  assert.equal(result.offerWindowMs, 45000);
  assert.equal(result.interrupted, false);
});

test('abort at the deadline during in-flight drain does not truncate the offer window', async () => {
  const controller = new AbortController();
  let time = 56000.108785658646, finish;
  const start = time;
  const clock = { now: () => time, sleep: async ms => { time += ms; } };
  const running = runMixedLoad({ durationMs: 1000, signal: controller.signal, clock,
    operations: { check: { rate: 1, run: () => new Promise(resolve => { finish = resolve; }) } } });
  await new Promise(resolve => setImmediate(resolve));
  time = start + 1000;
  controller.abort();
  time += 25;
  finish();
  const result = await running;
  assert.equal(result.interrupted, false);
  assert.equal(result.offerWindowMs, 1000);
  assert.ok(result.elapsedMs >= 1025);
  assert.equal(result.operations.check.achieved, 1);
});
