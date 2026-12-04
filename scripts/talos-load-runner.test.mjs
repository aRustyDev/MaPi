import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run } from './talos-load-runner.mjs';

const opts = { keyCount: 10, rate: 10, durationSeconds: 1, concurrency: 2, timeoutMs: 100 };
function fixture() {
  const calls = [];
  return { target: 'local', revision: 'abcdef0', calls,
    async preflight() { calls.push('preflight'); return true; },
    async prepare({ projectKeys }) { calls.push('prepare'); return { projectKeys, isolated: true }; },
    async verify(request) { calls.push(request); return { expected: 'allow', decision: 'allow', dispatches: 1, mutations: 0, successAudits: 0 }; },
    async cleanup() { calls.push('cleanup'); },
  };
}
test('schedules the 70/30 workload and reports sanitized denominators', async () => {
  const f = fixture(), result = await run(f, opts);
  assert.equal(result.scheduled, 10); assert.equal(result.attempted, 10); assert.equal(result.passed, true);
  assert.deepEqual(f.calls.filter(x => x.project === 0).map(x => x.keyIndex), [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(f.calls.filter(x => x.project === 1).map(x => x.keyIndex), [0, 1, 2]);
  assert.equal(f.calls.at(-1), 'cleanup'); assert.equal(result.buckets[0].completed, 10);
});
test('detects false allows and side effects', async () => {
  const f = fixture(); f.verify = async () => ({ expected: 'deny', decision: 'allow', dispatches: 1, mutations: 0, successAudits: 0 });
  const result = await run(f, opts); assert.equal(result.falseAllows, 10); assert.equal(result.passed, false);
});
test('bounds concurrency, records missed arrivals and aborts timed-out calls', async () => {
  const f = fixture(); let aborted = 0;
  f.verify = async (_, signal) => new Promise((_, reject) => signal.addEventListener('abort', () => { aborted++; reject(Error('secret')); }));
  const result = await run(f, { ...opts, rate: 100, concurrency: 1 });
  assert.ok(result.missed > 0); assert.ok(result.errors > 0); assert.ok(aborted > 0); assert.equal(result.peakConcurrency, 1); assert.equal(f.calls.at(-1), 'cleanup');
});
test('invalid bounds and failed preparation never send verification; cleanup runs', async () => {
  const f = fixture(); await assert.rejects(run(f, { ...opts, rate: 101 })); assert.deepEqual(f.calls, []);
  f.prepare = async () => { throw Error('private'); }; await assert.rejects(run(f, opts)); assert.equal(f.calls.at(-1), 'cleanup');
});
test('rejected or timed-out preflight never prepares or cleans an unverified target', async () => {
  for (const timedOut of [false, true]) {
    const f = fixture(); let aborted = false;
    f.preflight = timedOut ? async signal => new Promise((_, reject) => signal.addEventListener('abort', () => { aborted = true; reject(Error('aborted')); })) : async () => { throw Error('unverified'); };
    await assert.rejects(run(f, opts));
    assert.deepEqual(f.calls, []); assert.equal(aborted, timedOut);
  }
});
test('snapshots primitive metadata and project counts without fixture data', async () => {
  for (const field of ['target', 'revision']) {
    const f = fixture(); f[field] = { toString: () => field === 'target' ? 'local' : 'abcdef0', secret: 'private' };
    await assert.rejects(run(f, opts)); assert.deepEqual(f.calls, []);
  }
  const f = fixture();
  f.prepare = async () => ({ projectKeys: [7, 3, 'private'], isolated: true });
  f.verify = async () => { f.target = 'changed'; f.revision = '1234567'; return { expected: 'allow', decision: 'allow', dispatches: 1, mutations: 0, successAudits: 0 }; };
  const result = await run(f, opts);
  assert.equal(result.target, 'local'); assert.equal(result.revision, 'abcdef0');
  assert.deepEqual(result.projectKeys, [7, 3]); assert.ok(!JSON.stringify(result).includes('private'));
});
test('includes the full planned interval and measures load start after preparation', async () => {
  const f = fixture(); let preparedAt;
  f.prepare = async () => { await new Promise(resolve => setTimeout(resolve, 30)); preparedAt = Date.now(); return { projectKeys: [7, 3], isolated: true }; };
  const result = await run(f, opts);
  assert.ok(result.elapsedMs >= 999); assert.ok(Date.parse(result.loadStartedAt) >= preparedAt);
  assert.ok(result.completedPerSecond <= result.completed * 1000 / 999);
});
test('counts multiple denied effects as false allows and rejects multiple allowed dispatches', async () => {
  const f = fixture(); f.verify = async () => ({ expected: 'deny', decision: 'deny', dispatches: 2, mutations: 3, successAudits: 4 });
  const result = await run(f, opts); assert.equal(result.falseAllows, 10); assert.equal(result.passed, false);
  f.verify = async () => ({ expected: 'allow', decision: 'allow', dispatches: 2, mutations: 0, successAudits: 0 });
  const allow = await run(f, opts); assert.equal(allow.errors, 10); assert.equal(allow.passed, false);
});


test('requires an affirmative preflight and gives provisioning a separate deadline', async () => {
  const unverified = fixture(); unverified.preflight = async () => false;
  await assert.rejects(run(unverified, opts));
  assert.deepEqual(unverified.calls, []);

  const f = fixture(), prepare = f.prepare;
  f.prepare = async (...args) => { await new Promise(resolve => setTimeout(resolve, 150)); return prepare(...args); };
  assert.equal((await run(f, { ...opts, lifecycleTimeoutMs: 1000 })).passed, true);
});
