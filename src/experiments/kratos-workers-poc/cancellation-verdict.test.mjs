import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decide } from './cancellation-verdict.mjs';

const steps = (...names) => names.map(step => ({step}));
const pre = {
  hold:'precommit', events:steps('precommit','stop','browser-failed','release'),
  exact:true, bounded:true, browserDenied:true, healthyNeighbor:true,
  replied:false, delta:0, active:false, propagation:true, stillHeld:false, fenced:false,
};
const committing = {...pre, hold:'commit-in-flight', fenced:true, stillHeld:true,
  events:steps('stop','browser-failed','fence-canceled','release')};

test('a disconnected client alone cannot satisfy the authority checks', () => {
  assert.equal(decide(pre),'canceled');
  for (const key of ['exact','bounded','browserDenied','healthyNeighbor','propagation','replied']) {
    assert.equal(decide({...pre,[key]:!pre[key]}),'failed',key);
  }
  assert.equal(decide({...pre,delta:1}),'failed');
  assert.equal(decide({...pre,events:steps('precommit','browser-failed','stop')}),'failed');
});

test('a missed verifier window never qualifies', () => {
  const compare = {...pre,hold:'compare-start'};
  assert.equal(decide({...compare,events:steps('compare-start','compare-end','stop','browser-failed')}),'unqualified');
  assert.equal(decide({...compare,events:steps('compare-start','stop','browser-failed','compare-end')}),'canceled');
});

test('a held COMMIT needs proof of the durable decision before release', () => {
  assert.equal(decide(committing),'canceled');
  for (const key of ['stillHeld','propagation','fenced']) {
    assert.equal(decide({...committing,[key]:false}),'unqualified',key);
  }
  assert.equal(decide({...committing,events:steps('stop','browser-failed','release','fence-canceled')}),'unqualified');
  assert.equal(decide({...committing,delta:1}),'failed');
  assert.equal(decide({...committing,delta:1,fenced:false}),'failed');
});

test('a durable session preceding cancellation must remain active', () => {
  const late = {...pre,hold:'committed',delta:1,active:true,events:steps('committed','stop','browser-failed')};
  assert.equal(decide(late),'committed');
  assert.equal(decide({...late,active:false}),'failed');
  assert.equal(decide({...late,delta:0}),'failed');
  assert.equal(decide({...late,events:steps('stop','committed','browser-failed')}),'failed');
});
