import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { receiptDigest } from './scoped-settlement.js';
import { createIndependentAccessValidator } from './scoped-independent-witness.mjs';

const identities = ['alpha', 'beta', 'gamma', 'alpha', 'alpha', 'alpha', 'alpha', 'alpha', 'alpha', 'delta', 'epsilon', 'alpha', 'alpha'];
const dispatches = [1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0];
const ids = Object.fromEntries(['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'witness'].map((name, i) => [name, String(i + 1).repeat(64)]));
const attempts = identities.map((identity, i) => ({ identity, trace: i === 12 ? null : randomUUID(), observerAttempt: randomUUID() }));
const observations = attempts.map(({ identity, trace, observerAttempt }, i) => {
  const expected = ids[identity];
  const calls = dispatches[i] ? [{ phase: 'binding', id: expected }, { phase: 'read', id: expected, method: 'observedCheck', trace }] : [];
  return { attempt: observerAttempt, trace, expected, calls: JSON.stringify(calls) };
});
const graphRows = attempts.flatMap((attempt, i) => dispatches[i] ? [{
  trace: attempt.trace, database: ids[attempt.identity], completed: 1, callbacks: 2, queries: 2,
}] : []);
async function acknowledgement(source, ref, fields) {
  return { event: 'keto.fixture.settlement', source, ref, status: 'synced', digest: await receiptDigest(fields) };
}
const receipts = await Promise.all([
  ...observations.map(row => acknowledgement('observer', row.attempt, Object.values(row))),
  ...graphRows.map(row => acknowledgement('graph', row.trace, [row.trace, 1, 2, 2, row.database])),
]);
const reference = JSON.parse(JSON.stringify({ attempts, dispatches, ids }));
const validateIndependentAccess = createIndependentAccessValidator(reference);
const verify = (rows = graphRows, obs = observations, acks = receipts, candidateAttempts = attempts, candidateIds = ids) =>
  validateIndependentAccess(candidateAttempts, rows, obs, dispatches, candidateIds, acks);

test('matches each local attempt and receipt to its graph database independently of row order', () => {
  verify(graphRows.toReversed(), observations.toReversed(), receipts.toReversed());
});

test('rejects all eight equal-query cross-database trace swaps', () => {
  const pairs = [[1, 2], [1, 10], [1, 11], [2, 10], [2, 11], [10, 11], [0, 9], [8, 9]];
  for (const [a, b] of pairs) {
    const rows = structuredClone(graphRows);
    const first = rows.find(row => row.trace === attempts[a].trace);
    const second = rows.find(row => row.trace === attempts[b].trace);
    [first.trace, second.trace] = [second.trace, first.trace];
    assert.throws(() => verify(rows), /graph database mismatch/);
  }
});

test('rejects malformed and ambiguous saved calls before considering any receipt', () => {
  const valid = observations[0].calls;
  for (const calls of [
    valid.replace('"phase":"binding"', '"phase":"read","phase":"binding"'),
    valid.replace('{"phase"', '{"extra":true,"phase"'),
    valid.replace('"phase"', '"\\u0070hase"'),
    valid.replaceAll(ids.alpha, ids.beta), valid.slice(0, -1), '[]', null, {}, ' '.repeat(4097),
  ]) {
    const obs = structuredClone(observations);
    obs[0].calls = calls;
    assert.throws(() => verify(graphRows, obs), /observer (access mismatch|calls invalid)/);
  }
});

test('rejects a substituted denial, duplicate or missing attempt, extra field and crossed trace', () => {
  for (const mutate of [
    obs => { delete obs[3].trace; }, obs => { obs[3].trace = obs[4].trace; },
    obs => { obs[3].calls = obs[0].calls; }, obs => { obs[3].extra = 1; },
    obs => { obs[3] = obs[4]; }, obs => obs.pop(), obs => obs.push(obs[0]),
  ]) {
    const obs = structuredClone(observations);
    mutate(obs);
    assert.throws(() => verify(graphRows, obs));
  }
  const obs = structuredClone(observations);
  obs[3].calls = '[]';
  const acks = structuredClone(receipts);
  acks[3].digest = 'a'.repeat(64);
  assert.throws(() => verify(graphRows, obs, acks), /receipt mismatch/);
});

test('independent namespace rejects a consistent relabel even with a matching receipt', async () => {
  const obs = structuredClone(observations), rows = structuredClone(graphRows), acks = structuredClone(receipts);
  const replacement = 'f'.repeat(64);
  obs[1].expected = rows[1].database = replacement;
  obs[1].calls = obs[1].calls.replaceAll(ids.beta, replacement);
  acks[1].digest = await receiptDigest(Object.values(obs[1]));
  acks[obs.length + 1].digest = await receiptDigest([rows[1].trace, 1, 2, 2, replacement]);
  assert.throws(() => verify(rows, obs, acks), /identity mismatch/);
});

test('visible rows cannot replace missing, failed, late, duplicate or ambiguous receipts', () => {
  for (const index of [0, 3, observations.length]) {
    for (const mutate of [
      acks => acks.splice(index, 1), acks => acks.push(acks[index]),
      acks => { acks[index].status = 'failed'; }, acks => { acks[index].status = 'timeout'; },
      acks => { acks[index].ref = acks[2].ref; }, acks => { acks[index].extra = true; },
      acks => { acks[index].digest = 'b'.repeat(64); },
    ]) {
      const acks = structuredClone(receipts);
      mutate(acks);
      assert.throws(() => verify(graphRows, observations, acks));
    }
  }
  const rows = structuredClone(graphRows);
  rows[0].queries++;
  assert.throws(() => verify(rows), /receipt mismatch/);
});


test('rejects coordinated substitution against the runner-owned reference', async () => {
  const obs = structuredClone(observations), rows = structuredClone(graphRows), acks = structuredClone(receipts);
  const forgedIds = structuredClone(ids);
  forgedIds.beta = 'f'.repeat(64);
  obs[1].expected = rows[1].database = forgedIds.beta;
  obs[1].calls = obs[1].calls.replaceAll(ids.beta, forgedIds.beta);
  acks[1].digest = await receiptDigest(Object.values(obs[1]));
  acks[obs.length + 1].digest = await receiptDigest([rows[1].trace, 1, 2, 2, forgedIds.beta]);
  assert.throws(() => verify(rows, obs, acks, attempts, forgedIds), /independent reference mismatch/);
  const altered = structuredClone(attempts);
  altered[3].identity = 'beta';
  assert.throws(() => verify(rows, obs, acks, altered), /independent reference mismatch/);
  altered[3] = { ...attempts[3], trace: null };
  assert.throws(() => verify(rows, obs, acks, altered), /independent reference mismatch/);
});


test('comparison reference cannot be replaced or mutated after validator creation', () => {
  const source = structuredClone(reference);
  const validator = createIndependentAccessValidator(source);
  source.ids.beta = 'f'.repeat(64);
  source.attempts[3].trace = null;
  const altered = structuredClone(attempts);
  altered[3].trace = null;
  assert.throws(() => validator(altered, graphRows, observations, dispatches, source.ids, receipts), /independent reference mismatch/);
});
