// Offline D1/D2 evidence reconciliation. Read an independently supplied
// revision and the four reports from one local build. Print bounded counts.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { localDurationMs, localRates, localTuplesPerGraph, scopes } from './mixed-product-manifest.mjs';

export function reconcile([ordinary, partial, bounded, stopped], revision) {
  assert.match(revision, /^[0-9a-f]{40}$/);
  const versions = ordinary.versions;
  for (const hash of [versions.graphWasmSha256, versions.graphPolicyModuleSha256,
    versions.nativeOwner.wasmSha256, versions.splitOwner.wasmSha256, versions.sqliteBaselineSha256])
    assert.match(hash, /^[0-9a-f]{64}$/);
  assert.notEqual(versions.nativeOwner.wasmSha256, versions.splitOwner.wasmSha256);
  assert.deepEqual(versions, partial.versions);
  const summary = [];
  for (const [mode, row] of [['ordinary',ordinary],['partial',partial]]) {
    assert.equal(row.fixture, 'keto-d1-local');
    assert.equal(row.mode, mode);
    assert.ok(row.revision === revision && row.sourceDirty === false && row.logout === true);
    assert.deepEqual(row.stages, {'native bootstrap':'passed','split owner and seeded fixture':'passed',
      'mixed load':'passed','audit and cold project verification':'passed'});
    const result = row.fixtureResult;
    assert.equal(result.acknowledgedSeedRows, scopes.length * localTuplesPerGraph);
    assert.equal(result.productRevocationProbeFailed, 0);
    assert.equal(result.postRevokeAllows, 0);
    if (mode === 'ordinary') {
      assert.ok(result.createAcknowledged > 0 && result.revokeAcknowledged > 0);
      assert.ok(result.auditsVerified > 0 && result.firstProductRevocationDenied === 1);
    }
    assert.equal(row.load.interrupted, mode === 'partial');
    assert.equal(row.load.durationMs, localDurationMs);
    for (const [operation, rate] of Object.entries(localRates)) {
      const {offered, attempted, achieved, skipped, errors, retries, skips, successfulLatency} = row.load.operations[operation];
      assert.ok([offered, attempted, achieved, skipped, errors, retries, ...Object.values(skips)]
        .every(v => Number.isSafeInteger(v) && v >= 0));
      assert.equal(achieved, successfulLatency.count);
      assert.equal(offered, attempted + skipped);
      assert.equal(attempted, achieved + errors);
      assert.equal(skipped, Object.values(skips).reduce((a,b) => a+b,0));
      assert.ok(achieved > 0 && errors === 0 && retries === 0);
      if (mode === 'ordinary') assert.equal(achieved, rate * localDurationMs / 1000);
      summary.push({mode,operation,offered,achieved,errors,skipped,retries});
    }
  }
  for (const [mode, row] of [['bounded', bounded], ['baseline-only', stopped]]) {
    const full = mode === 'bounded';
    assert.equal(row.fixture, 'keto-d2-local');
    assert.equal(row.mode, mode);
    assert.ok(row.revision === revision && row.sourceDirty === false);
    assert.deepEqual(row.artifacts, {node:versions.node,wrangler:versions.wrangler,
      wasmSha256:versions.graphWasmSha256,policyModuleSha256:versions.graphPolicyModuleSha256});
    assert.equal(row.verdict, full ? 'passed' : 'stopped');
    assert.deepEqual(row.protectedEffects, {observedAfter:full ? 'cold after' : 'cold before',
      tupleRowsChanged:0,receiptRowsChanged:0});
    assert.deepEqual(row.observations.map(x => x.label).sort(), [
      'seed','seed','cold before',...(full ? ['bounded read','cold during','cold after'] : []),
    ].sort());
    if (full) assert.equal(row.concurrentAtClient,true);
    for (const obs of row.observations) {
      if (obs.label === 'seed') assert.equal(obs.status, 204);
      else if (obs.label === 'bounded read') assert.ok(obs.scope === 'bounded' && obs.status === 503 && obs.bytes === 0);
      else assert.ok(obs.scope === 'cold' && obs.status === 200 && obs.allowed === true);
      assert.ok(Number.isFinite(obs.elapsedMs) && obs.elapsedMs >= 0);
    }
  }
  return {summary, boundedDenied:true, coldChecks:3, hostedQualified:false};
}

if (import.meta.main) {
  const reports = await Promise.all(['d1-evidence/ordinary','d1-evidence/partial','d2-evidence/bounded','d2-evidence/baseline-only']
    .map(async name => JSON.parse(await readFile(new URL('../../../.mapi/keto-' + name + '.json',import.meta.url),'utf8'))));
  const result = reconcile(reports, process.argv[2]);
  for (const inject of [
    rows => rows[1].versions.graphWasmSha256 = 'a'.repeat(64),
    rows => rows[0].load.operations.mutation.achieved++,
    rows => rows[1].load.interrupted = false,
    rows => rows[2].observations.find(o => o.label === 'bounded read').bytes++,
    rows => rows[2].protectedEffects.receiptRowsChanged++,
    rows => rows[3].verdict = 'passed',
  ]) {
    const changed = structuredClone(reports);
    inject(changed);
    assert.throws(() => reconcile(changed, process.argv[2]), assert.AssertionError);
  }
  console.log(JSON.stringify({event:'keto.local.capacity',...result,negativeControls:6}));
}
