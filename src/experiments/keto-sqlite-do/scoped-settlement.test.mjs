import { test } from 'node:test';
import assert from 'node:assert/strict';
import { settleWitness } from './scoped-settlement.js';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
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

for (const [label, clock] of [
  ['frozen', [100, 100]], ['backward', [100, 99]], ['invalid', [100, NaN]],
]) {
  test(`a ${label} monotonic clock cannot certify an acknowledgement`, async t => {
    const logs = [], pending = [];
    t.mock.method(console, 'log', line => logs.push(line));
    let count = 0;
    t.mock.method(performance, 'now', () => clock[Math.min(count++, 1)]);
    settleWitness({ waitUntil: p => pending.push(p) }, 'observer', 'local', () => 'a'.repeat(64), () => {}, 100);
    await Promise.all(pending);
    const [receipt] = parseScopedRecords(logs.join('\n'), '');
    assert.equal(receipt.status, 'timeout');
    assert.equal('digest' in receipt, false);
  });
}

test('a frozen wall clock cannot certify an acknowledgement', async t => {
  const logs = [], pending = [];
  t.mock.method(console, 'log', line => logs.push(line));
  t.mock.method(Date, 'now', () => 100);
  settleWitness({ waitUntil: p => pending.push(p) }, 'observer', 'local', () => 'a'.repeat(64), () => {}, 100);
  await Promise.all(pending);
  assert.equal(parseScopedRecords(logs.join('\n'), '')[0].status, 'timeout');
});

test('a failed write keeps its failure disposition even with a frozen clock', async t => {
  const logs = [], pending = [];
  t.mock.method(console, 'log', line => logs.push(line));
  t.mock.method(performance, 'now', () => 100);
  t.mock.method(Date, 'now', () => 100);
  settleWitness({ waitUntil: p => pending.push(p) }, 'observer', 'local', () => { throw Error('synthetic'); }, () => {}, 100);
  await Promise.all(pending);
  assert.equal(parseScopedRecords(logs.join('\n'), '')[0].status, 'failed');
});


test('receipt digest uses the same hexadecimal bytes without Uint8Array.toHex', () => {
  const moduleUrl = new URL('./scoped-settlement.js', import.meta.url).href;
  const fields = ['synthetic-attempt', 0, 'scope'];
  const source = `delete Uint8Array.prototype.toHex;
import { receiptDigest } from ${JSON.stringify(moduleUrl)};
` +
    `process.stdout.write(await receiptDigest(${JSON.stringify(fields)}));`;
  const child = spawnSync(process.execPath, ['--input-type=module', '-e', source], { encoding: 'utf8', timeout: 2000 });
  assert.equal(child.status, 0, child.stderr);
  assert.equal(child.stdout, createHash('sha256').update(JSON.stringify(fields)).digest('hex'));
});
