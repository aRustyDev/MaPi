import assert from 'node:assert/strict';
import test from 'node:test';
import {scheduleEvidence} from './schedule-diagnostics.mjs';

function sample() {
  return {rate:100,registryLifetime:'same-instance',load:{durationMs:9000,operations:{verify:{
    offered:900,attempted:895,achieved:895,skipped:5,errors:0,
    skips:{late:5,stopped:0,serialized:0,capacity:0},
  }}}};
}

test('late offers and registry reconstruction are reported separately', () => {
  const row=sample();
  const details=scheduleEvidence(row);
  assert.equal(details.skips.late,5);
  assert.equal(details.registry,'same-instance');
  row.registryLifetime='reconstructed';
  assert.deepEqual(scheduleEvidence(row),{...details,registry:'reconstructed'});
});

test('unknown, missing or inconsistent causes cannot be silently dropped', () => {
  for(const edit of [
    op=>{op.skips.late=0;}, op=>{op.skips.late=-1;}, op=>{op.skips.other=0;},
    op=>{delete op.skips.capacity;}, op=>{op.offered++;}, op=>{op.achieved--;},
  ]) {
    const row=sample();
    edit(row.load.operations.verify);
    assert.throws(()=>scheduleEvidence(row));
  }
});

test('invalid windows cannot produce a plausible offer target', () => {
  for (const invalid of [0,-1,Infinity,NaN,undefined,'9000',1.5,Number.MAX_SAFE_INTEGER]) {
    const row=sample();
    row.load.durationMs=invalid;
    assert.throws(()=>scheduleEvidence(row));
    assert.throws(()=>scheduleEvidence({...sample(),rate:invalid}));
  }
  const row=sample();
  row.load.durationMs=9001;
  assert.throws(()=>scheduleEvidence(row));
  assert.equal(scheduleEvidence(sample()).expected,900);
});

test('a truncated schedule cannot hide missing slots in the late count', () => {
  const row=sample();
  const op=row.load.operations.verify;
  op.offered-=3;
  op.attempted-=3;
  op.achieved-=3;
  const evidence=scheduleEvidence(row);
  assert.equal(evidence.unoffered,3);
  assert.equal(evidence.skips.late,5);
  assert.equal(evidence.delivered,892);
  op.offered+=4;
  op.attempted+=4;
  op.achieved+=4;
  assert.throws(()=>scheduleEvidence(row),/more offers than scheduled/);
});
