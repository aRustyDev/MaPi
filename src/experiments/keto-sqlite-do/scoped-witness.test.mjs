import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateGraphWitness } from './scoped-witness.mjs';

const attempts = [{ trace: 'allow' }, { trace: 'foreign' }, { trace: 'fault', fault: true }];
const entries = [
  { trace: 'allow', completed: 1, callbacks: 2, queries: 2 },
  { trace: 'fault', completed: 1, callbacks: 0, queries: 0 },
];

test('reconciles allowed, denied and failed attempts', () => {
  assert.doesNotThrow(() => validateGraphWitness(attempts, entries, [1, 0, 1]));
});

test('rejects missing, duplicate, crossed, incomplete and malformed journal evidence', () => {
  for (const rows of [
    [entries[0]],
    [entries[0], entries[0]],
    [entries[0], { ...entries[1], trace: 'foreign' }],
    [entries[0], { ...entries[1], completed: 0 }],
    [entries[0], { ...entries[1], queries: -1 }],
    [entries[0], { ...entries[1], queries: 1, callbacks: 1 }],
    [entries[0], { ...entries[1], callbacks: 1 }],
    [{ ...entries[0], callbacks: 513, queries: 513 }, entries[1]],
  ]) assert.throws(() => validateGraphWitness(attempts, rows, [1, 0, 1]));
});
