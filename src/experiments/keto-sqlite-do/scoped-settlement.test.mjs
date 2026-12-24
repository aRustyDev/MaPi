import { test } from 'node:test';
import assert from 'node:assert/strict';
import { settleWitness } from './scoped-settlement.js';
import { parseScopedRecords } from './scoped-record-parser.mjs';

test('a synchronous stall cannot turn a late acknowledgement into evidence', async t => {
  const logs = [], pending = [];
  t.mock.method(console, 'log', line => logs.push(line));
  settleWitness({ waitUntil: p => pending.push(p) }, 'observer', 'local', () => {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 45);
    return 'a'.repeat(64);
  }, () => {}, 15);
  await Promise.all(pending);
  const receipts = parseScopedRecords(logs.join('\n'), '');
  assert.equal(receipts.length, 1);
  assert.equal(receipts[0].status, 'timeout');
  assert.equal('digest' in receipts[0], false);
});
