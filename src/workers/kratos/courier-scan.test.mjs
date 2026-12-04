import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scanQueuedCourierIds } from './courier-scan.mjs';

const dir = mkdtempSync(join(tmpdir(), 'mapi-courier-'));
const path = join(dir, 'fixture.sqlite');
const network = '00000000-0000-0000-0000-000000000001';
const other = '00000000-0000-0000-0000-000000000002';
const id = (n) => `10000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
let sqlite;
try {
  sqlite = new DatabaseSync(path);
  // Relevant stock columns and values; synthetic content must never be returned.
  sqlite.exec('CREATE TABLE courier_messages (id TEXT PRIMARY KEY, nid TEXT NOT NULL, status INTEGER NOT NULL, body TEXT NOT NULL)');
  const insert = sqlite.prepare('INSERT INTO courier_messages VALUES (?, ?, ?, ?)');
  sqlite.exec('BEGIN');
  insert.run(id(1), network, 1, 'synthetic secret');
  insert.run(id(2), network, 1, 'synthetic secret');
  insert.run(id(3), other, 1, 'synthetic secret');
  insert.run(id(4), network, 2, 'synthetic secret');
  sqlite.exec('COMMIT');
  sqlite.exec('BEGIN');
  insert.run(id(5), network, 1, 'synthetic secret');
  sqlite.exec('ROLLBACK');
  sqlite.close();
  sqlite = new DatabaseSync(path);
  const db = { query: async (sql, params) => ({ rows: sqlite.prepare(sql.replaceAll('::uuid', '')).all({ $1: params[0], $2: params[1], $3: params[2], $4: params[3] }) }) };
  const first = await scanQueuedCourierIds(db, { networkId: network, limit: 1 });
  assert.deepEqual(first, { ids: [id(1)], next: id(1) });
  const second = await scanQueuedCourierIds(db, { networkId: network, after: first.next, limit: 1 });
  assert.deepEqual(second, { ids: [id(2)], next: id(2) });
  assert.deepEqual(await scanQueuedCourierIds(db, { networkId: network, after: second.next, limit: 1 }), { ids: [], next: null });
  assert.deepEqual((await scanQueuedCourierIds(db, { networkId: other })).ids, [id(3)]);
  await assert.rejects(scanQueuedCourierIds(db, { networkId: network, limit: 101 }), RangeError);
  await assert.rejects(scanQueuedCourierIds(db, { networkId: 'invalid' }), TypeError);
  console.log('PASS durable queued courier scan');
} finally {
  sqlite?.close();
  rmSync(dir, { recursive: true, force: true });
}
