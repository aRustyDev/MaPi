import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateIndependentAccess } from './scoped-independent-witness.mjs';

const identities = ['alpha', 'beta', 'gamma', 'alpha', 'alpha', 'alpha', 'alpha', 'alpha', 'alpha', 'delta', 'epsilon', 'alpha'];
const dispatches = [1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1];
const ids = Object.fromEntries(['alpha', 'beta', 'gamma', 'delta', 'epsilon'].map((name, i) => [name, String(i + 1).repeat(64)]));
const attempts = identities.map((identity, i) => ({ identity, trace: `trace-${i}`, observerAttempt: `attempt-${i}` }));
const observations = attempts.map((attempt, i) => {
  const expected = ids[attempt.identity];
  const calls = dispatches[i] ? [{ phase: 'binding', id: expected }, { phase: 'read', method: 'observedCheck', id: expected }] : [];
  return { attempt: attempt.observerAttempt, expected, calls: JSON.stringify(calls) };
});
const graphRows = attempts.flatMap((attempt, i) => dispatches[i] ? [{ trace: attempt.trace, database: ids[attempt.identity] }] : []);
const verify = (rows = graphRows, obs = observations) => validateIndependentAccess(attempts, rows, obs, dispatches);

test('matches each local attempt to its graph database', () => assert.doesNotThrow(() => verify()));

test('rejects all eight equal-query cross-database trace swaps', () => {
  const pairs = [[1, 2], [1, 10], [1, 11], [2, 10], [2, 11], [10, 11], [0, 9], [8, 9]];
  for (const [a, b] of pairs) {
    const rows = graphRows.map(row => ({ ...row }));
    const first = rows.find(row => row.trace === attempts[a].trace);
    const second = rows.find(row => row.trace === attempts[b].trace);
    [first.trace, second.trace] = [second.trace, first.trace];
    assert.throws(() => verify(rows), /graph database mismatch/);
  }
});

test('rejects misrouted calls, pre-denial reads and missing observations', () => {
  const swapped = observations.map(row => ({ ...row }));
  const calls = JSON.parse(swapped[1].calls);
  calls[0].id = calls[1].id = ids.epsilon;
  swapped[1].calls = JSON.stringify(calls);
  assert.throws(() => verify(graphRows, swapped), /observer access mismatch/);
  const early = observations.map(row => ({ ...row }));
  early[3].calls = JSON.stringify([{ phase: 'binding', id: ids.alpha }, { phase: 'read', method: 'check', id: ids.alpha }]);
  assert.throws(() => verify(graphRows, early), /access before scope denial/);
  assert.throws(() => verify(graphRows, observations.slice(1)), /observer count mismatch/);
});
