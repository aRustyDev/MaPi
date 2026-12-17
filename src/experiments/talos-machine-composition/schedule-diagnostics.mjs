// Run after the load drains. Separate skipped schedule slots from a boot
// change. A diagnostic never substitutes for compareQuiet/compareNarrowed.
import assert from 'node:assert/strict';

export function scheduleEvidence(row) {
  assert.ok(Number.isSafeInteger(row.rate) && row.rate>0, 'invalid rate');
  assert.ok(Number.isSafeInteger(row.load.durationMs) && row.load.durationMs>0, 'invalid window');
  const expected = row.rate*row.load.durationMs/1000;
  assert.ok(Number.isSafeInteger(expected) && expected>0, 'invalid expected offer count');
  const op = row.load.operations.verify;
  const causes = ['late', 'stopped', 'serialized', 'capacity'];
  assert.deepEqual(Object.keys(op.skips).sort(), [...causes].sort(), 'missing or unknown skip cause');
  for (const count of [op.offered,op.attempted,op.achieved,op.errors,op.skipped,...Object.values(op.skips)])
    assert.ok(Number.isSafeInteger(count) && count>=0, 'invalid count');
  assert.equal(op.skipped, causes.reduce((sum,k)=>sum+op.skips[k],0), 'unattributed skip');
  assert.equal(op.offered, op.attempted+op.skipped, 'offer accounting');
  assert.ok(op.offered<=expected, 'more offers than scheduled');
  assert.equal(op.attempted, op.achieved+op.errors, 'completion accounting');
  assert.ok(['same-instance','reconstructed','inconsistent','incomplete'].includes(row.registryLifetime));
  return {
    expected,
    // An interrupted generator can stop before recording all its slots.
    // Preserve that deficit separately from a late or stopped offer.
    unoffered:expected-op.offered,
    delivered:op.achieved,
    skips:Object.fromEntries(causes.map(k=>[k,op.skips[k]])),
    errors:op.errors,
    registry:row.registryLifetime,
  };
}
