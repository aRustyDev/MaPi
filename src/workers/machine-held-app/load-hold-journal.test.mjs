import { test } from 'node:test';
import { deepStrictEqual } from 'node:assert';
import { inspectHolds } from './load-hold-journal.mjs';

const keyId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const receipt = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
const issued = { event: 'issued', fixture: 0, keyId };
const intent = { event: 'hold-intent', fixture: 0, keyId };
const armed = { event: 'hold-armed', fixture: 0, keyId, receipt };
const revoked = { event: 'revoked', fixture: 0, keyId };
const done = { event: 'hold-done', fixture: 0, keyId };

test('historical journals and completed holds are reconciled', () => {
  deepStrictEqual(inspectHolds([issued, revoked]), { invalid: false, unresolved: 0 });
  deepStrictEqual(inspectHolds([issued, intent, armed, revoked, done]), { invalid: false, unresolved: 0 });
});

test('interruptions retain an unresolved hold even after retirement', () => {
  for (const rows of [[issued, intent], [issued, intent, armed], [issued, intent, armed, revoked]]) {
    deepStrictEqual(inspectHolds(rows), { invalid: false, unresolved: 1 });
  }
});

test('foreign, malformed and out-of-order hold records are rejected', () => {
  for (const rows of [
    [intent], [issued, { ...intent, fixture: 1 }], [issued, { ...armed, receipt: 'bad' }],
    [issued, intent, armed, done], [issued, intent, intent],
    [issued, { ...intent, extra: true }], [issued, { ...intent, event: 'hold-other' }],
  ]) {
    deepStrictEqual(inspectHolds(rows).invalid, true);
  }
});
