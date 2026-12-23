import test from 'node:test';
import assert from 'node:assert/strict';
import { runMixedLoad } from './observed-scheduler.mjs';

test('passive observations preserve schedule, skips, and request timing', async () => {
  let now = 0;
  const clock = { now: () => now, sleep: async delay => { now += delay; } };
  const observations = [];
  const result = await runMixedLoad({ durationMs: 30, maxOutstanding: 1, clock,
    observe: row => observations.push(row), operations: { verify: { rate: 100,
      async run({ markSent }) { markSent(); } } } });
  assert.equal(result.operations.verify.offered, 3);
  assert.equal(result.operations.verify.attempted + result.operations.verify.skipped, 3);
  assert.equal(observations.length, 3);
  for (const row of observations) {
    assert.equal(row.scheduledMs, row.sequence * 10);
    assert.ok(row.offeredMs >= row.scheduledMs);
    if (row.skipped) assert.equal(row.skipped, 'capacity');
    else {
      assert.ok(row.admittedMs >= row.offeredMs);
      assert.ok(row.sentMs >= row.admittedMs);
      assert.ok(row.completedMs >= row.sentMs);
      assert.ok(row.serviceMs >= 0);
    }
  }
});
