import test from 'node:test';
import assert from 'node:assert/strict';
import { budgetEvidence } from './h13-budget-evidence.mjs';
const base = () => ({ statuses:[503,503,400,400,400,400,400,400],
  authority:[{slot:0},{slot:2},{slot:1}], reuseChecks:1, tokenResponses:0, after:{released:0} });
test('reports both observed unavailable responses and suppressed calls', () => {
  assert.deepEqual(budgetEvidence(base()), { statuses:[503,503,400,400,400,400,400,400],
    unavailable:2, withinLimit:false, initialUnavailable:1, reuseUnavailable:1,
    observedReuseChecks:1, unobservedReuseChecks:6, tokenResponses:0, released:0 });
});
test('does not infer observed authority calls or hide response outcomes', () => {
  const row=base(); row.statuses[1]=400; row.authority.splice(1,1); row.reuseChecks=0;
  const result=budgetEvidence(row);
  assert.equal(result.withinLimit,true); assert.equal(result.unobservedReuseChecks,7);
  for (const mutate of [r => r.authority.push({slot:2}), r => r.authority.push({slot:1}), r => r.authority.push({slot:3}),
    r => r.statuses.pop(), r => {r.reuseChecks=1;}, r => {r.tokenResponses=-1;}]) {
    const bad=structuredClone(row); mutate(bad); assert.throws(() => budgetEvidence(bad));
  }
});
