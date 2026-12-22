import assert from 'node:assert/strict';
import test from 'node:test';
import { compareRegistry, compareQuiet, compareNarrowed } from './compare-registry.mjs';

function sample(control, observed, seconds = 15) {
  const n = seconds * 100;
  const counts = [70 * seconds, 30 * seconds];
  return {
    environment: 'loopback-workerd', qualified: false,
    source: { revision: 'a'.repeat(40), trackedOrUntrackedChanges: false },
    runtime: { workerd: 'test', wrangler: 'test' },
    artifacts: {
      'worker/generated/nextgen.wasm': { bytes: 100, sha256: 'a'.repeat(64) },
      '.mapi/talos-poc/talos.wasm': { bytes: 110, sha256: 'b'.repeat(64) },
      '.mapi/keto-sqlite-do/reactor.wasm': { bytes: 120, sha256: 'c'.repeat(64) },
    },
    projectKeys: [7000, 3000], rate: 100,
    reactorLoad: { 'talos.start.initial': 0, 'talos.ready.initial': 0, 'keto.start.initial': 0, 'keto.ready.initial': 0 },
    matrix: { projects: 2, allowed: 2, deniedBeforeRevoke: 12,
      measuredStores: ['mapi-owners', 'mapi-registry', 'talos-projects', 'keto-graphs'],
      freshDeniedAfterRevoke: 8, heldDeniedAfterRevoke: 2, injectedDependencyFailures: 4,
      rejectedHandlerStarts: 0, rejectedSQLiteChanges: 0, rejectedAuditEvents: 0,
      authorityEvidence: { projects: 2, bootAndSchemaStable: true, alarmScheduledStable: true, rejectedSQLiteChanges: 0 } },
    measurementScope: control ? 'loopback-talos-only-control' : undefined,
    duringLoadObserver: observed ? { attempts: 8, failures: 0 } : undefined,
    load: { durationMs: seconds * 1000, interrupted: false, operations: { verify:
      { offered: n, attempted: n, achieved: n, errors: 0, skipped: 0, retries: 0 } } },
    statuses: { 200: n }, attempts: counts, successful: counts,
    ownerEvidence: counts.map(count => ({ starts: control ? 0 : count, changes: 0,
      auditEvents: 0, stableStateAndExpectedStarts: true })),
  };
}

function inputs() {
  return { short: sample(true, false, 5), quiet: sample(true, false), joined: sample(false, false),
    observed: sample(true, true), both: sample(false, true) };
}

test('polling cannot rescue an unobserved boot discontinuity', () => {
  const rows = inputs();
  assert.ok(compareRegistry(rows).every(row => row.passed));
  Object.assign(rows.quiet.ownerEvidence[0], { stableStateAndExpectedStarts: false,
    mismatch: { registry: true, owner: false }, registryMismatch: { boot: true, changes: false, schema: false } });
  const failed = compareRegistry(rows).filter(row => !row.passed);
  assert.deepEqual(failed, [{ name: 'quiet', complete: true, owners: ['registry-boot-changed', 'stable'], passed: false }]);
  rows.quiet.ownerEvidence[0].registryMismatch.changes = true;
  assert.equal(compareRegistry(rows)[1].owners[0], 'invalid');
});

test('missing observations, missed slots or extra writes block the affected arm', () => {
  const rows = inputs();
  rows.observed.duringLoadObserver.failures++;
  rows.both.load.operations.verify.skipped++;
  rows.joined.ownerEvidence[1].changes++;
  assert.deepEqual(compareRegistry(rows).map(row => row.passed), [true, true, false, false, false]);
});

test('reject mixed builds, sampling modes and absent reports', () => {
  for (const change of [r => { r.quiet.runtime.workerd = 'other'; },
    r => { r.observed = r.quiet; }, r => { delete r.joined; },
    r => { r.both.artifacts['.mapi/talos-poc/talos.wasm'].sha256 = 'e'.repeat(64); }]) {
    const rows = inputs();
    change(rows);
    assert.throws(() => compareRegistry(rows));
  }
});

test('uniformly incomplete evidence cannot look like a consistent run', () => {
  const rows = inputs();
  for (const row of Object.values(rows)) delete row.matrix.deniedBeforeRevoke;
  assert.ok(compareRegistry(rows).every(row => !row.passed));
  for (const row of Object.values(rows)) delete row.artifacts['.mapi/talos-poc/talos.wasm'].bytes;
  assert.throws(() => compareRegistry(rows));
});

test('an unavailable observation or absent reactor evidence never passes', () => {
  const rows = inputs();
  rows.short.ownerEvidence[0].observationUnavailable = true;
  assert.equal(compareRegistry(rows)[0].passed, false);
  delete rows.both.reactorLoad['talos.ready.initial'];
  assert.throws(() => compareRegistry(rows));
});

test('both owner slots must be present in offline continuity evidence', () => {
  for (const missing of [[0],[1],[0,1]]) {
    const rows = inputs();
    for (const index of missing) delete rows.quiet.ownerEvidence[index];
    for (const samples of [rows,JSON.parse(JSON.stringify(rows))]) {
      const quiet = compareRegistry(samples).find(row => row.name === 'quiet');
      assert.equal(quiet.complete,true);
      assert.equal(quiet.passed,false);
      for (const index of missing) assert.equal(quiet.owners[index],'invalid');
    }
  }
});

test('require the passive observation on every arm for current runs', () => {
  const rows = inputs();
  const compare = () => compareRegistry(rows, { requireLifetime: true });
  assert.throws(compare, /missing registry lifetime/);
  for (const row of Object.values(rows)) row.registryLifetime = 'same-instance';
  assert.ok(compare().every(row => row.passed));
  for (const label of ['incomplete','inconsistent','reconstructed','unknown',null]) {
    rows.quiet.registryLifetime = label;
    assert.deepEqual(compare().map(row => row.passed), [true, false, true, true, true]);
    assert.equal(compareRegistry(rows)[1].passed, false);
  }
  delete rows.quiet.registryLifetime;
  assert.throws(compare, /quiet lifetime evidence/);
  assert.throws(() => compareRegistry(rows), /quiet lifetime evidence/);
});

test('unpolled duration sweep requires distinct windows and holds both changed boots', () => {
  const rows = {};
  for (const [index,[name,seconds]] of Object.entries({short:5,nine:9,eleven:11,quiet:15,repeat:15}).entries()) {
    const start = index * 30000;
    rows[name] = {...sample(true,false,seconds), registryLifetime:'same-instance',
      loadStartedAt:new Date(start).toISOString(),loadDrainedAt:new Date(start + seconds * 1000).toISOString()};
  }
  assert.ok(compareQuiet(rows).every(row => row.passed));
  const shortRepeat = {...rows.repeat, loadDrainedAt:new Date(Date.parse(rows.repeat.loadDrainedAt)-1).toISOString()};
  assert.throws(() => compareQuiet({...rows,repeat:shortRepeat}), /truncated load window: repeat/);
  rows.eleven.registryLifetime = 'reconstructed';
  for (const owner of rows.eleven.ownerEvidence) Object.assign(owner,{stableStateAndExpectedStarts:false,
    mismatch:{registry:true,owner:false},registryMismatch:{boot:true,changes:false,schema:false}});
  assert.deepEqual(compareQuiet(rows).map(row => row.passed),[true,true,false,true,true]);
  assert.throws(() => compareQuiet({...rows,repeat:rows.quiet}));
  assert.throws(() => compareQuiet({...rows,nine:{...rows.nine,duringLoadObserver:{attempts:8}}}));
  assert.throws(() => compareQuiet({...rows,repeat:{...rows.repeat,runtime:{workerd:'other'}}}));
});

test('post-drain recovery cannot mask a failed window or be mixed with historical evidence', () => {
  const rows = {};
  for (const [index,[name,seconds]] of Object.entries({short:5,nine:9,ten:10,eleven:11}).entries()) {
    const start = index * 30000;
    rows[name] = {...sample(true,false,seconds),registryLifetime:'same-instance',
      postDrain:{allowed:2,foreign:401,withdrawn:403,neighbor:200,deniedStateUnchanged:true},
      loadStartedAt:new Date(start).toISOString(),loadDrainedAt:new Date(start+seconds*1000).toISOString()};
  }
  assert.ok(compareNarrowed(rows).every(row => row.passed));
  const shortTen = {...rows.ten, loadDrainedAt:new Date(Date.parse(rows.ten.loadDrainedAt)-1).toISOString()};
  assert.throws(() => compareNarrowed({...rows,ten:shortTen}), /truncated load window: ten/);
  for (const change of [{allowed:1},{foreign:200},{withdrawn:200},{neighbor:403},{deniedStateUnchanged:false}]) {
    const broken = structuredClone(rows);
    Object.assign(broken.ten.postDrain, change);
    assert.deepEqual(compareNarrowed(broken).map(row => row.passed), [true,true,false,true]);
  }
  rows.ten.load.operations.verify.skipped = 1;
  rows.eleven.registryLifetime = 'reconstructed';
  assert.deepEqual(compareNarrowed(rows).map(row => row.passed), [true,true,false,false]);
  delete rows.nine.postDrain;
  assert.throws(() => compareNarrowed(rows), /post-drain evidence/);
});

test('narrowed sweep rejects changed boots, mixed inputs and overlapping windows', () => {
  const rows = {};
  for (const [index,[name,seconds]] of Object.entries({short:5,nine:9,ten:10,eleven:11}).entries()) {
    const start = index * 30000;
    rows[name] = {...sample(true,false,seconds),registryLifetime:'same-instance',
      loadStartedAt:new Date(start).toISOString(),loadDrainedAt:new Date(start+seconds*1000).toISOString()};
  }
  assert.ok(compareNarrowed(rows).every(row => row.passed));
  rows.ten.registryLifetime = 'reconstructed';
  for (const owner of rows.ten.ownerEvidence) Object.assign(owner,{stableStateAndExpectedStarts:false,
    mismatch:{registry:true,owner:false},registryMismatch:{boot:true,changes:false,schema:false}});
  assert.deepEqual(compareNarrowed(rows).map(row => row.passed),[true,true,false,true]);
  assert.throws(() => compareNarrowed({...rows,eleven:rows.ten}));
  assert.throws(() => compareNarrowed({...rows,nine:{...rows.nine,duringLoadObserver:{attempts:1}}}));
  assert.throws(() => compareNarrowed({...rows,eleven:{...rows.eleven,runtime:{workerd:'other'}}}));
});

test('active joined-arm durable defects cannot pass or disappear in a mixed series', () => {
  const rows = inputs();
  for (const row of Object.values(rows)) row.durableRegistry = { complete: true, schemaUnchanged: true, routesUnchanged: true };
  assert.ok(compareRegistry(rows).every(row => row.passed));
  for (const defect of [
    { complete: true, schemaUnchanged: true, routesUnchanged: false },
    { complete: true, schemaUnchanged: false, routesUnchanged: true },
    { complete: false },
  ]) {
    rows.joined.durableRegistry = defect;
    assert.equal(compareRegistry(rows).find(row => row.name === 'joined').passed, false);
  }
  rows.joined.injectedRouteDrift = true;
  assert.throws(() => compareRegistry(rows), /joined injected route drift/);
  delete rows.joined.injectedRouteDrift;
  delete rows.joined.durableRegistry;
  assert.throws(() => compareRegistry(rows), /joined durable registry evidence/);
});

test('a zero total cannot hide late, partial or mixed skip accounting', () => {
  const rows = inputs();
  for (const row of Object.values(rows)) {
    row.load.operations.verify.skips = { late: 0, stopped: 0, serialized: 0, capacity: 0 };
  }
  assert.ok(compareRegistry(rows).every(row => row.passed));
  const op = rows.quiet.load.operations.verify;
  const valid = op.skips;
  for (const reason of Object.keys(valid)) {
    op.skips = { ...valid, [reason]: 1 };
    assert.equal(compareRegistry(rows)[1].complete, false);
    delete op.skips[reason];
    assert.equal(compareRegistry(rows)[1].complete, false);
  }
  delete op.skips;
  assert.throws(() => compareRegistry(rows), /quiet skip breakdown/);
});
