import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { scanQueuedCourierIds } from './courier-scan.mjs';

const container = process.env.MAPI_COURIER_PG_CONTAINER;
if (!/^[a-f0-9]{12,64}$/.test(container || '')) throw new Error('missing disposable fixture container');
const run = (sql) => execFileSync('docker', ['exec', '-i', container, 'psql', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres'], { input: sql, encoding: 'utf8' }).trim();
const network = '00000000-0000-0000-0000-000000000001';
const other = '00000000-0000-0000-0000-000000000002';
const id = (n) => `10000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
run(`INSERT INTO networks (id, created_at, updated_at) VALUES ('${network}', now(), now()), ('${other}', now(), now()) ON CONFLICT DO NOTHING;
BEGIN;
INSERT INTO courier_messages (id,nid,type,status,body,subject,recipient,created_at,updated_at) VALUES
('${id(1)}','${network}',1,1,'synthetic','synthetic','synthetic',now(),now()),
('${id(2)}','${other}',1,1,'synthetic','synthetic','synthetic',now(),now()),
('${id(3)}','${network}',1,2,'synthetic','synthetic','synthetic',now(),now());
COMMIT;
BEGIN;
INSERT INTO courier_messages (id,nid,type,status,body,subject,recipient,created_at,updated_at) VALUES ('${id(4)}','${network}',1,1,'synthetic','synthetic','synthetic',now(),now());
ROLLBACK;`);
// Values are fixed synthetic UUIDs or validated integers. PREPARE executes the
// production query unchanged on PostgreSQL, including its UUID casts.
const db = { query: async (sql, params) => {
  const args = params.map((p) => p === null ? 'NULL' : typeof p === 'number' ? String(p) : `'${p}'`).join(',');
  const output = run(`PREPARE scan(uuid,integer,uuid,integer) AS ${sql}; EXECUTE scan(${args});`);
  return { rows: output ? output.split('\n').map(id => ({ id })) : [] };
} };
assert.deepEqual(await scanQueuedCourierIds(db, { networkId: network, limit: 1 }), { ids: [id(1)], next: id(1) });
assert.deepEqual(await scanQueuedCourierIds(db, { networkId: network, after: id(1), limit: 1 }), { ids: [], next: null });
assert.deepEqual((await scanQueuedCourierIds(db, { networkId: other })).ids, [id(2)]);
console.log('PASS stock PostgreSQL courier scan');
