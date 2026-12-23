import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkReceipt, checkSQLiteMarks, checkSQLiteReceipt, decide } from './cancellation-verdict.mjs';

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


test('a durable receipt must agree with a terminal verdict', () => {
  const canceled = {state:'canceled',decision_xid:'123'};
  const committed = {state:'committed',decision_xid:'124'};
  assert.equal(checkReceipt('canceled', canceled), 'canceled');
  assert.equal(checkReceipt('committed', committed), 'committed');
  assert.equal(checkReceipt('canceled', committed), 'failed');
  assert.equal(checkReceipt('committed', canceled), 'failed');
  for (const receipt of [null, {}, {state:'pending',decision_xid:'123'},
    {state:'canceled',decision_xid:'0'}, {state:'canceled',decision_xid:'invalid'}]) {
    assert.equal(checkReceipt('canceled', receipt), 'unqualified');
  }
  assert.equal(checkReceipt('unqualified', committed), 'unqualified');
  assert.equal(checkReceipt('failed', canceled), 'failed');
});

test('ordering controls distinguish cancel, commit, delayed reply and ambiguity', () => {
  const canceled = {state:'canceled',decision_xid:'101'};
  const committed = {state:'committed',decision_xid:'102'};
  const cancelFirst = {...committing,events:steps('stop','browser-failed','fence-canceled','release')};
  const commitFirst = {...pre,hold:'committed',delta:1,active:true,
    events:steps('committed','stop','browser-failed')};
  const delayedReply = {...commitFirst,events:steps('committed','stop','browser-failed','release')};
  const ambiguous = {...committing,events:steps('stop','browser-failed','release')};
  assert.equal(checkReceipt(decide(cancelFirst), canceled), 'canceled');
  assert.equal(checkReceipt(decide(commitFirst), committed), 'committed');
  assert.equal(checkReceipt(decide(delayedReply), committed), 'committed');
  assert.equal(checkReceipt(decide(ambiguous), canceled), 'unqualified');
  assert.equal(checkReceipt(decide(cancelFirst), committed), 'failed');
});


test('SQLite publication receipt is necessary for a committed verdict', () => {
  assert.equal(checkSQLiteReceipt('committed', true), 'committed');
  assert.equal(checkSQLiteReceipt('committed', false), 'failed');
  assert.equal(checkSQLiteReceipt('canceled', true), 'failed');
  assert.equal(checkSQLiteReceipt('canceled', false), 'canceled');
  assert.equal(checkSQLiteReceipt('canceled', undefined), 'unqualified');
  assert.equal(checkSQLiteReceipt('unqualified', true), 'unqualified');
});


test('SQLite local marker order cannot be inferred from arrival order', () => {
  const marks = [
    {step:'sqlite-transaction-return', ordinal:3},
    {step:'sqlite-authorized', ordinal:1},
    {step:'sqlite-last-check', ordinal:2},
  ];
  assert.equal(checkSQLiteMarks('committed', marks), 'committed');
  assert.equal(checkSQLiteMarks('committed', marks.slice(1)), 'unqualified');
  assert.equal(checkSQLiteMarks('committed', [...marks, marks[0]]), 'unqualified');
  assert.equal(checkSQLiteMarks('committed', marks.map(m => ({...m, ordinal:1}))), 'failed');
  assert.equal(checkSQLiteMarks('unqualified', marks), 'unqualified');
});
