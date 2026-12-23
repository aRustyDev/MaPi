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

test('an expired slot is rejected when time advances between wake and admission', async () => {
  let calls = 0;
  let now = 0;
  const clock = {
    now: () => { calls++; if (calls === 4) now = 10; return now; },
    sleep: async delay => { now += delay; },
  };
  const rows = [];
  let invoked = 0;
  const result = await runMixedLoad({ durationMs: 10, clock,
    observe: row => rows.push(row), operations: { verify: { rate: 100,
      async run() { invoked++; } } } });
  assert.equal(invoked, 0);
  assert.equal(result.operations.verify.skips.late, 1);
  assert.equal(rows[0].wakeMs, 0);
  assert.equal(rows[0].checkedMs, 10);
  assert.equal(rows[0].skipped, 'late');
});

test('time consumed by availability cannot create an expired admission', async () => {
  for (const decision of [9, 10, 11]) {
    let time = 0, called = 0;
    const rows = [];
    const clock = { now: () => time, sleep: async delay => { time += delay; } };
    const result = await runMixedLoad({ durationMs: 10, clock, observe: row => rows.push(row),
      operations: { verify: { rate: 100, available() { time = decision; return true; },
        async run() { called++; } } } });
    assert.equal(rows[0].checkedMs, 0);
    assert.equal(rows[0].decisionMs, decision);
    assert.equal(rows[0].admittedMs, decision < 10 ? decision : undefined);
    assert.equal(called, decision < 10 ? 1 : 0);
    assert.equal(result.operations.verify.skips.late, decision < 10 ? 0 : 1);
  }
});
