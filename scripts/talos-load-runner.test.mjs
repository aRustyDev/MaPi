import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatLoadFailure, run } from './talos-load-runner.mjs';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';


const names = ['mapi-machine-held-private-staging','mapi-machine-hold-private-staging','mapi-talos-staging','mapi-talos-machine-held-control-private-staging','mapi-keto-machine-held-private-staging','mapi-machine-tenant-held-private-staging','mapi-machine-outage-private-staging'];
const roles = ['app','hold','talos','talosControl','keto','tenant','outage'];
const id = '00000000-0000-4000-8000-000000000000';
const deployment = {accountId:'a'.repeat(32),projects:['proj_a','proj_b'],workers:roles.map((role,i)=>({role,name:names[i],deploymentId:id,versionId:id,etag:'b'.repeat(64),traffic:100})),namespaces:{appOwner:'1'.repeat(32),appRegistry:'2'.repeat(32),githubPing:'6'.repeat(32),hold:'3'.repeat(32),keto:'4'.repeat(32),talos:'5'.repeat(32),outage:'7'.repeat(32)},bindingsSha256:'c'.repeat(64),scopeSha256:'d'.repeat(64)};
const preflight = () => ({verified:true,qualified:{issue:198,passed:true,evidenceSha256:'e'.repeat(64),deployment},live:structuredClone(deployment)});

const opts = { keyCount: 10, rate: 10, durationSeconds: 1, concurrency: 2, timeoutMs: 100 };
function fixture() {
  const calls = [];
  return { target: 'local', revision: 'abcdef0', calls,
    async preflight() { calls.push('preflight'); return preflight(); },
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
  assert.equal(result.target, 'local'); assert.equal(result.fixtureRevision, 'abcdef0'); assert.equal(result.revision, undefined);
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

test('mismatched qualified and active version prevents preparation', async () => {
  const f=fixture(); f.preflight=async()=>{const p=preflight();p.live.workers[0].traffic=50;return p;};
  await assert.rejects(run(f,opts)); assert.deepEqual(f.calls,[]);
});
test('aggregate read-only mode compares actual owner and registry observations', async () => {
  const base={registry:{bootId:id,changes:0,schemaDigest:'a'.repeat(64)},owners:[0,1].map(()=>({bootId:id,changes:0,schemaDigest:'b'.repeat(64),handlerStarts:2,auditEvents:0}))};
  const f=fixture();f.observationMode='aggregate-read-only';f.postflight=async()=>structuredClone(deployment);let calls=0;
  f.observe=async()=>{const result=structuredClone(base);if(calls++) {result.owners[0].handlerStarts+=7;result.owners[1].handlerStarts+=3;}return result;};
  f.verify=async()=>({expected:'allow',decision:'allow',status:200,body:{ready:true}});
  assert.equal((await run(f,opts)).passed,true);
  const restarted = '11111111-1111-4111-8111-111111111111';
  for (const [reason, modify] of [
    ['owner-state-changed', x => x.owners[0].changes++],
    ['owner-handler-count-mismatch', x => x.owners[1].handlerStarts++],
    ['owner-restarted', x => { x.owners[0].bootId = restarted; }],
    ['owner-state-changed', x => x.owners[0].auditEvents++],
    ['registry-restarted', x => { x.registry.bootId = restarted; }],
    ['registry-state-changed', x => x.registry.changes++],
  ]) {
    calls=0;f.observe=async()=>{const result=structuredClone(base);if(calls++){result.owners[0].handlerStarts+=7;result.owners[1].handlerStarts+=3;modify(result);}return result;};
    await assert.rejects(run(f, opts), error => {
      assert.equal(formatLoadFailure(error), `Load run failed [${reason}]. Check the private fixture and diagnostics.`);
      return true;
    });
    assert.equal(f.calls.at(-1), 'cleanup');
  }
});
test('aggregate mode rejects anything except validated successful read-only completion',async()=>{
 const f=fixture();f.observationMode='aggregate-read-only';f.postflight=async()=>structuredClone(deployment);const sample={registry:{bootId:id,changes:0,schemaDigest:'a'.repeat(64)},owners:[0,1].map(()=>({bootId:id,changes:0,schemaDigest:'b'.repeat(64),handlerStarts:0,auditEvents:0}))};f.observe=async()=>sample;
 f.verify=async()=>({expected:'allow',decision:'allow',status:200,body:{ready:false}});
 const result=await run(f,opts);assert.equal(result.errors,10);assert.equal(result.passed,false);
});

test('failed postflight preserves unqualified schedule and cleans up', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'talos-schedule-'));
  try {
    const path = join(dir, 'evidence.json'), f = fixture();
    f.observationMode = 'aggregate-read-only';
    const sample = { registry: { bootId: id, changes: 0, schemaDigest: 'a'.repeat(64) }, owners: [0, 1].map(() => ({ bootId: id, changes: 0, schemaDigest: 'b'.repeat(64), handlerStarts: 0, auditEvents: 0 })) };
    let observations = 0;
    f.observe = async () => { const result = structuredClone(sample); if (observations++) { result.owners[0].handlerStarts = 7; result.owners[1].handlerStarts = 3; } return result; };
    f.verify = async () => ({ expected: 'allow', decision: 'allow', status: 200, body: { ready: true } });
    f.postflight = async () => { throw Error('private diagnostic'); };
    await assert.rejects(run(f, { ...opts, scheduleEvidencePath: path }), error => {
      assert.equal(formatLoadFailure(error), 'Load run failed [deployment-postflight-unverified]. Check the private fixture and diagnostics.');
      return true;
    });
    assert.equal(f.calls.at(-1), 'cleanup');
    const evidence = JSON.parse(await readFile(path, 'utf8'));
    assert.equal(evidence.qualified, false); assert.equal(evidence.scheduled, 10); assert.equal(evidence.attempted, 10);
    assert.equal(evidence.missed, evidence.lateMissed + evidence.capacityMissed);
    assert.equal(evidence.buckets[0].missed, evidence.buckets[0].lateMissed + evidence.buckets[0].capacityMissed);
    assert.ok(Number.isFinite(evidence.maxScheduleLagMs)); assert.ok(Number.isFinite(evidence.maxSchedulerGapMs));
    assert.equal(evidence.passed, undefined); assert.ok(!JSON.stringify(evidence).includes('private diagnostic'));
    assert.equal((await stat(path)).mode & 0o777, 0o600);
    await assert.rejects(run(f, { ...opts, scheduleEvidencePath: path }), { code: 'EEXIST' });
    assert.equal(f.calls.at(-1), 'cleanup');
    observations = 0;
    f.postflight = async () => {
      const drifted = structuredClone(deployment);
      drifted.workers[0].versionId = '11111111-1111-4111-8111-111111111111';
      return drifted;
    };
    await assert.rejects(run(f, opts), error => {
      assert.equal(formatLoadFailure(error), 'Load run failed [deployment-postflight-unverified]. Check the private fixture and diagnostics.');
      return true;
    });
    assert.equal(f.calls.at(-1), 'cleanup');
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('diagnostics redact fixture errors and retain an independent cleanup failure', async () => {
  const f = fixture();
  f.observationMode = 'aggregate-read-only';
  f.postflight = async () => structuredClone(deployment);
  const privateError = Error('private-observation-canary');
  privateError.code = 'private-code-canary';
  f.observe = async () => { throw privateError; };
  f.cleanup = async () => { f.calls.push('cleanup'); throw Error('private-cleanup-canary'); };
  assert.equal(formatLoadFailure(privateError), 'Load run failed. Check the private fixture and diagnostics.');
  await assert.rejects(run(f, opts), error => {
    assert.equal(formatLoadFailure(error), 'Load run failed [observation-unavailable, cleanup-unverified]. Check the private fixture and diagnostics.');
    return true;
  });
  assert.deepEqual(f.calls, ['preflight', 'prepare', 'cleanup']);

  f.observe = async () => ({ owners: 'private-observation-canary' });
  f.cleanup = async () => { f.calls.push('cleanup'); };
  await assert.rejects(run(f, opts), error => {
    assert.equal(formatLoadFailure(error), 'Load run failed [observation-invalid]. Check the private fixture and diagnostics.');
    return true;
  });
});

test('monotonic scheduler distinguishes a stall from a concurrency cap', async () => {
  function clock() {
    let time = 0;
    return { now: () => time, advance: ms => { time += ms; }, sleep: async ms => { const deadline = time + ms; await Promise.resolve(); time = Math.max(time, deadline); } };
  }
  const stalledClock = clock(), stalled = fixture();
  let first = true; const starts = [];
  stalled.verify = async request => {
    starts.push({ sequence: request.sequence, time: stalledClock.now() });
    if (first) { first = false; stalledClock.advance(350); }
    return { expected: 'allow', decision: 'allow', dispatches: 1, mutations: 0, successAudits: 0 };
  };
  const late = await run(stalled, { ...opts, concurrency: 256 }, stalledClock);
  assert.equal(late.lateMissed, 2); assert.equal(late.capacityMissed, 0);
  assert.equal(late.missed, 2); assert.equal(late.maxScheduleLagMs, 250);
  assert.equal(late.maxSchedulerGapMs, 350); assert.equal(late.buckets[0].lateMissed, 2);
  assert.deepEqual(starts.map(row => row.sequence), [0, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(starts[2].time - starts[1].time, 50);
  assert.equal(late.scheduled, late.attempted + late.missed);
  assert.equal(late.attempted, late.completed + late.errors);

  const capacityClock = clock(), saturated = fixture();
  saturated.verify = async (_, signal) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(Error('timeout'))));
  const capacity = await run(saturated, { ...opts, concurrency: 1 }, capacityClock);
  assert.equal(capacity.lateMissed, 0); assert.equal(capacity.capacityMissed, 9);
  assert.equal(capacity.missed, 9); assert.equal(capacity.maxScheduleLagMs, 0);
  assert.equal(capacity.maxSchedulerGapMs, 100); assert.equal(capacity.buckets[0].capacityMissed, 9);
  assert.equal(capacity.scheduled, capacity.attempted + capacity.missed);
  assert.equal(capacity.attempted, capacity.completed + capacity.errors);
  assert.equal(saturated.calls.at(-1), 'cleanup');
});

test('final observation failures do not suppress the authenticated deployment postflight', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'talos-postflight-'));
  const base = { registry: { bootId: id, changes: 0, schemaDigest: 'a'.repeat(64) }, owners: [0, 1].map(() => ({ bootId: id, changes: 0, schemaDigest: 'b'.repeat(64), handlerStarts: 0, auditEvents: 0 })) };
  const fakeClock = () => {
    let now = 0;
    return { now: () => now, sleep: async ms => { now += ms; } };
  };
  try {
    for (const [name, expectedReason, finalObservation] of [
      ['unavailable', 'observation-unavailable', () => { throw Error('private-observation-canary'); }],
      ['invalid', 'observation-invalid', () => ({ owners: 'private-observation-canary' })],
      ['mismatch', 'owner-handler-count-mismatch', () => { const x = structuredClone(base); x.owners[0].handlerStarts = 6; x.owners[1].handlerStarts = 3; return x; }],
    ]) for (const badPostflight of [false, true]) {
      const f = fixture(), path = join(directory, `${name}-${badPostflight}.json`);
      f.observationMode = 'aggregate-read-only';
      let observations = 0;
      f.observe = async () => { f.calls.push('observe'); return observations++ ? finalObservation() : structuredClone(base); };
      f.verify = async () => ({ expected: 'allow', decision: 'allow', status: 200, body: { ready: true } });
      f.postflight = async signal => {
        f.calls.push('postflight');
        assert.ok(signal instanceof AbortSignal);
        const schedule = JSON.parse(await readFile(path, 'utf8'));
        assert.equal(schedule.qualified, false);
        assert.equal(schedule.scheduled, 10);
        if (badPostflight) throw Error('private-postflight-canary');
        return structuredClone(deployment);
      };
      await assert.rejects(run(f, { ...opts, scheduleEvidencePath: path }, fakeClock()), error => {
        const reasons = badPostflight ? `${expectedReason}, deployment-postflight-unverified` : expectedReason;
        assert.equal(formatLoadFailure(error), `Load run failed [${reasons}]. Check the private fixture and diagnostics.`);
        assert.doesNotMatch(formatLoadFailure(error), /private-/);
        return true;
      });
      assert.deepEqual(f.calls.slice(-3), ['observe', 'postflight', 'cleanup']);
      assert.equal((await stat(path)).mode & 0o777, 0o600);
    }

    const f = fixture(); f.observationMode = 'aggregate-read-only'; let observations = 0;
    f.observe = async () => { if (observations++) throw Error('private observation'); return structuredClone(base); };
    f.verify = async () => ({ expected: 'allow', decision: 'allow', status: 200, body: { ready: true } });
    f.postflight = async () => { f.calls.push('postflight'); throw Error('private deployment'); };
    f.cleanup = async () => { f.calls.push('cleanup'); throw Error('private cleanup'); };
    await assert.rejects(run(f, opts, fakeClock()), error => {
      assert.equal(formatLoadFailure(error), 'Load run failed [observation-unavailable, deployment-postflight-unverified, cleanup-unverified]. Check the private fixture and diagnostics.');
      return true;
    });
    assert.deepEqual(f.calls.slice(-2), ['postflight', 'cleanup']);
  } finally { await rm(directory, { recursive: true, force: true }); }
});
