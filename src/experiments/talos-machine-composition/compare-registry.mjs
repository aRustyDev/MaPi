// Compare the five local lifetime controls without polling any object again.
// Accept only like-for-like builds. A changed boot always breaks continuity.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual as equal } from 'node:util';

const arms = [
  ['short', 5, true, false],
  ['quiet', 15, true, false],
  ['joined', 15, false, false],
  ['observed', 15, true, true],
  ['both', 15, false, true],
];

export function compareRegistry(samples, { requireLifetime = false } = {}) {
  return compareArms(samples, arms, requireLifetime);
}

// Unpolled duration sweep. Require a second, distinct 15 second window.
// Preserve the full control matrix and reject any mixed build or observer.
export function compareQuiet(samples) {
  const plan = [['short',5], ['nine',9], ['eleven',11], ['quiet',15], ['repeat',15]];
  let previous = -Infinity;
  for (const [name] of plan) {
    const row = samples[name];
    const start = Date.parse(row.loadStartedAt);
    const end = Date.parse(row.loadDrainedAt);
    assert.ok(start > previous && end > start, name + ' missing or overlapping window');
    previous = end;
  }
  return compareArms(samples, plan.map(([name, seconds]) => [name, seconds, true, false]), true);
}

// Narrow the observed transition with the same unpolled, non-overlapping
// controls. The result does not assert a universal eviction interval.
export function compareNarrowed(samples) {
  const plan = [['short',5], ['nine',9], ['ten',10], ['eleven',11]];
  let previous = -Infinity;
  for (const [name] of plan) {
    const row = samples[name];
    const start = Date.parse(row.loadStartedAt);
    const end = Date.parse(row.loadDrainedAt);
    assert.ok(start > previous && end > start, name + ' missing or overlapping window');
    previous = end;
  }
  return compareArms(samples, plan.map(([name, seconds]) => [name, seconds, true, false]), true);
}

function compareArms(samples, arms, requireLifetime) {
  const { short } = samples;
  // Preserve the ability to inspect historical five-arm sets. Never mix
  // historical rows with current reports, or infer continuity from polling.
  const hasRecovery = Object.hasOwn(short, 'postDrain');
  const hasSkipBreakdown = Object.hasOwn(short.load.operations.verify, 'skips');
  const hasLifetime = Object.hasOwn(short, 'registryLifetime');
  const hasDurableRegistry = Object.hasOwn(short, 'durableRegistry');
  assert.ok(!requireLifetime || hasLifetime, 'missing registry lifetime');
  assert.match(short.source.revision, /^[0-9a-f]{40}$/);
  assert.equal(short.source.trackedOrUntrackedChanges, false);
  assert.ok(short.runtime.workerd && short.runtime.wrangler);
  const paths = ['.mapi/keto-sqlite-do/reactor.wasm', '.mapi/talos-poc/talos.wasm', 'worker/generated/nextgen.wasm'];
  assert.deepEqual(Object.keys(short.artifacts).sort(), paths);
  for (const item of Object.values(short.artifacts)) {
    assert.match(item.sha256, /^[0-9a-f]{64}$/);
    assert.ok(Number.isSafeInteger(item.bytes) && item.bytes > 0);
  }
  return arms.map(([name, seconds, control, observed]) => {
    const row = samples[name];
    assert.equal(row.environment, 'loopback-workerd', name);
    assert.equal(row.qualified, false, name);
    assert.equal(row.injectedRouteDrift, undefined, name + ' injected route drift');
    for (const k of ['source', 'artifacts', 'runtime', 'matrix']) assert.deepEqual(row[k], short[k], name + ' ' + k);
    assert.deepEqual(row.projectKeys, [7000, 3000], name);
    assert.equal(row.rate, 100, name);
    assert.equal(row.load.durationMs, seconds * 1000, name);
    assert.equal(row.measurementScope, control ? 'loopback-talos-only-control' : undefined, name);
    assert.ok(!row.heldResults && !row.idle && row.reactorLoad, name);
    for (const key of ['talos.start.initial', 'talos.ready.initial', 'keto.start.initial', 'keto.ready.initial']) {
      assert.ok(Number.isSafeInteger(row.reactorLoad[key]) && row.reactorLoad[key] >= 0, name + ' ' + key);
    }
    assert.equal(Boolean(row.duringLoadObserver), observed, name);
    const expected = seconds * 100;
    const op = row.load.operations.verify;
    const matrix = row.matrix;
    const matrixOK = matrix.projects === 2 && matrix.allowed === 2 && matrix.deniedBeforeRevoke === 12 &&
      equal(matrix.measuredStores, ['mapi-owners', 'mapi-registry', 'talos-projects', 'keto-graphs']) &&
      matrix.authorityEvidence?.projects === 2 && matrix.freshDeniedAfterRevoke === 8 && matrix.heldDeniedAfterRevoke === 2 &&
      matrix.injectedDependencyFailures === 4 && matrix.rejectedHandlerStarts === 0 &&
      matrix.rejectedSQLiteChanges === 0 && matrix.rejectedAuditEvents === 0 &&
      matrix.authorityEvidence?.bootAndSchemaStable === true && matrix.authorityEvidence.alarmScheduledStable === true &&
      matrix.authorityEvidence.rejectedSQLiteChanges === 0;
    // Historical series may lack the recovery checks. A mixed series or
    // any failed post-drain decision cannot qualify as a complete replay.
    assert.equal(Object.hasOwn(row, 'postDrain'), hasRecovery, name + ' post-drain evidence');
    const recoveryOK = !hasRecovery || (control && !observed && equal(row.postDrain, {
      allowed: 2, foreign: 401, withdrawn: 403, neighbor: 200, deniedStateUnchanged: true,
    }));
    assert.equal(Object.hasOwn(row, 'durableRegistry'), hasDurableRegistry, name + ' durable registry evidence');
    const durableOK = !hasDurableRegistry || equal(row.durableRegistry, { complete: true, schemaUnchanged: true, routesUnchanged: true });
    // Older reports expose only the aggregate. If a breakdown is present,
    // every arm must account for all four reasons and agree with zero skips.
    assert.equal(Object.hasOwn(op, 'skips'), hasSkipBreakdown, name + ' skip breakdown');
    const noSkips = !hasSkipBreakdown || equal(op.skips, { late: 0, stopped: 0, serialized: 0, capacity: 0 });
    const complete = noSkips && recoveryOK && durableOK && matrixOK && row.load.interrupted === false && op.offered === expected &&
      op.attempted === expected && op.achieved === expected && op.errors === 0 && op.skipped === 0 &&
      op.retries === 0 && equal(row.statuses, { 200: expected }) && equal(row.successful, [seconds * 70, seconds * 30]) &&
      equal(row.attempts, row.successful) && (!observed || equal(row.duringLoadObserver, { attempts: 8, failures: 0 }));
    assert.ok(Array.isArray(row.ownerEvidence) && row.ownerEvidence.length === 2, name);
    // A sparse array skips both map and every. Examine both required slots
    // explicitly, even on historical reports without a lifetime field.
    const owners = [0,1].map(index => {
      if (!Object.hasOwn(row.ownerEvidence,index) || !row.ownerEvidence[index]) return 'invalid';
      const owner = row.ownerEvidence[index];
      if (owner.observationUnavailable || owner.changes !== 0 || owner.auditEvents !== 0 || owner.starts !== (control ? 0 : row.successful[index])) return 'invalid';
      if (owner.stableStateAndExpectedStarts === true && !owner.mismatch && !owner.registryMismatch) return 'stable';
      if (owner.stableStateAndExpectedStarts === false && equal(owner.mismatch, { registry: true, owner: false }) &&
          equal(owner.registryMismatch, { boot: true, changes: false, schema: false })) return 'registry-boot-changed';
      return 'invalid';
    });
    assert.equal(Object.hasOwn(row, 'registryLifetime'), hasLifetime, name + ' lifetime evidence');
    const continuous = !hasLifetime || row.registryLifetime === 'same-instance';
    return { name, complete, owners, passed: complete && continuous && owners.every(state => state === 'stable') };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [dir, option] = process.argv.slice(2);
  assert.ok(dir && (process.argv.length === 3 || (process.argv.length === 4 && option === '--require-lifetime')),
    'Supply the directory of five local reports [--require-lifetime]');
  const samples = {};
  for (const [name] of arms) samples[name] = JSON.parse(await readFile(join(dir, name + '.json'), 'utf8'));
  const comparison = compareRegistry(samples, { requireLifetime: option === '--require-lifetime' });
  console.log(JSON.stringify(comparison));
  if (!comparison.every(row => row.passed)) process.exitCode = 1;
}
