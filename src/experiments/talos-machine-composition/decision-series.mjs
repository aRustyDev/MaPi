// Offline reduction of paired capacity and post-drain decision samples. Never
// promote local continuity to owner provenance or a hosted W-006 verdict.
import assert from 'node:assert/strict';
import { reviewContinuity } from './continuity-review.mjs';

const decisions = [
  ['allow',200], ['neighbor',200], ['withdraw',204], ['foreign',401],
  ['withdrawn',403], ['neighbor',200], ['restore',204], ['restored',200],
  ['retire',204], ['retired',403],
];

export function reviewDecisions(events, seen) {
  assert.equal(events.length, decisions.length, 'incomplete decision series');
  const trace = events[0]?.trace;
  assert.match(trace, /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
  assert.ok(!seen.has(trace), 'reused decision trace');
  const samples = decisions.map(([step,status], i) => {
    const event = events[i];
    assert.ok(event && Object.hasOwn(events,i), 'missing decision');
    assert.deepEqual(Object.keys(event).sort(), ['elapsedMs','event','sequence','status','step','trace']);
    assert.ok(event.event === 'talos.local.decision' && event.trace === trace &&
      event.sequence === i+1 && event.step === step && event.status === status,
      'decision order, correlation or status mismatch');
    assert.ok(Number.isFinite(event.elapsedMs) && event.elapsedMs >= 0);
    return { step, status, elapsedMs:event.elapsedMs };
  });
  seen.add(trace);
  return samples;
}

export function reviewSeries(samples, pin, events) {
  const seen = new Set();
  const windows = reviewContinuity(samples, pin).map(row => {
    const {offered,attempted,achieved,errors,skipped,skips} = samples[row.name].load.operations.verify;
    assert.ok([offered,attempted,achieved,errors,skipped,...Object.values(skips)]
      .every(v => Number.isSafeInteger(v) && v >= 0), 'invalid load counter');
    assert.deepEqual(Object.keys(skips).sort(), ['capacity','late','serialized','stopped']);
    assert.equal(attempted, achieved + errors);
    assert.equal(offered, attempted + skipped);
    assert.equal(skipped, Object.values(skips).reduce((a,b) => a+b, 0));
    return {...row, offered, achieved, errors, skipped, skips,
      decisions:reviewDecisions(events[row.name],seen)};
  });
  // Preserve each reason across all six intervals. The post-drain
  // decisions cannot compensate for unoffered, skipped or failed load.
  const totals = {offered:0, achieved:0, skipped:0, errors:0,
    skips:{late:0,capacity:0,serialized:0,stopped:0}, decisions:0};
  for (const window of windows) {
    for (const key of ['offered','achieved','skipped','errors']) totals[key] += window[key];
    for (const key of Object.keys(totals.skips)) totals.skips[key] += window.skips[key];
    totals.decisions += window.decisions.length;
  }
  assert.equal(totals.offered, totals.achieved + totals.errors + totals.skipped);
  return {windows, totals, localComplete: windows.every(w => w.proposed), hostedQualified:false};
}
