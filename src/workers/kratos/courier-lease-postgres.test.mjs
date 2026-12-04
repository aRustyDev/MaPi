import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { claimCourierMessage } from './courier-lease.mjs';
import { scanQueuedCourierIds } from './courier-scan.mjs';
import { createCourierReconciler } from './courier-reconcile.mjs';

const container = process.env.MAPI_COURIER_PG_CONTAINER;
if (!/^[a-f0-9]{12,64}$/.test(container || '')) throw new Error('missing disposable fixture container');
const args = ['exec', '-i', container, 'psql', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres'];
const run = (sql) => execFileSync('docker', args, { input: sql, encoding: 'utf8' }).trim();
const query = (sql, params, prefix = '') => new Promise((resolve, reject) => {
  const types = sql.includes('INSERT INTO mapi_courier_leases') ? 'uuid,uuid,uuid,integer' : 'uuid,integer,uuid,integer';
  const values = params.map(p => p === null ? 'NULL' : typeof p === 'number' ? String(p) : `'${p}'`).join(',');
  const child = spawn('docker', args); let out = ''; let err = '';
  child.stdout.on('data', c => { out += c; }); child.stderr.on('data', c => { err += c; });
  child.on('error', reject);
  child.on('close', code => code ? reject(new Error(err)) : resolve({ rows: out.trim() ? out.trim().split('\n').map(value => types.startsWith('uuid,uuid') ? { token: value } : { id: value }) : [] }));
  child.stdin.end(`${prefix} PREPARE fixture(${types}) AS ${sql}; EXECUTE fixture(${values}); COMMIT;`);
});
const db = { query, transaction: async (fn) => {
  const statements = ['BEGIN'];
  return fn({ query: async (sql, params) => {
    if (!params) { statements.push(sql); return { rows: [] }; }
    return query(sql, params, statements.join('; ') + ';');
  } });
} };
const networkId = '00000000-0000-0000-0000-000000000001';
const other = '00000000-0000-0000-0000-000000000002';
const messageId = '10000000-0000-0000-0000-000000000001';
const claim = (scope, seconds = 2) => claimCourierMessage(db, { networkId: scope, messageId, leaseSeconds: seconds });
// Fixture rows were inserted by courier-postgres.test.mjs in the stock schema.
assert.equal(await claim(other), null);
const wakeups = [];
const reconciler = createCourierReconciler({ db, networkId, queue: { send: async body => wakeups.push(body) }, leaseSeconds: 2 });
assert.deepEqual(await reconciler.scanPage({ limit: 1 }), { next: messageId, count: 1 });
assert.deepEqual(wakeups, [{ messageId }]);
let queueFailures = 0;
const failing = createCourierReconciler({ db, networkId, queue: { send: async () => { queueFailures++; throw new Error('synthetic queue unavailable'); } }, leaseSeconds: 2 });
await assert.rejects(failing.scanPage({ limit: 1 }), /synthetic queue unavailable/);
assert.equal(queueFailures, 1);
await reconciler.scanPage({ limit: 1 });
assert.deepEqual(wakeups, [{ messageId }, { messageId }]);
await assert.rejects(reconciler.claimWakeup({ messageId, networkId: other }), TypeError);
const otherReconciler = createCourierReconciler({ db, networkId: other, queue: { send: async () => {} }, leaseSeconds: 2 });
assert.equal(await otherReconciler.claimWakeup({ messageId }), null);
// Hold the stock row in another transaction until the claim times out.
const holder = spawn('docker', args);
const holderClosed = new Promise((resolve) => holder.on('close', resolve));
let held = '';
const ready = new Promise((resolve, reject) => {
  holder.stdout.on('data', chunk => { held += chunk; if (held.includes(messageId)) resolve(); });
  holder.on('error', reject);
  holder.on('exit', code => { if (!held.includes(messageId)) reject(new Error(`holder exited ${code}`)); });
});
holder.stdin.end(`BEGIN; SELECT id FROM courier_messages WHERE id = '${messageId}' FOR UPDATE; SELECT pg_sleep(3); COMMIT;`);
await ready;
const start = Date.now();
await assert.rejects(claim(networkId), /lock timeout/);
assert.ok(Date.now() - start < 2500);
assert.equal(await holderClosed, 0, 'holder process failed');
assert.equal(run('SELECT count(*) FROM mapi_courier_leases'), '0');
const contenders = await Promise.all([reconciler.claimWakeup(wakeups[0]), reconciler.claimWakeup(wakeups[0])]);
assert.equal(contenders.filter(Boolean).length, 1);
const initial = contenders.find(Boolean);
assert.equal(await claim(networkId), null);
// Independent connections model worker restart. The existing bounded scan still
// finds the queued message even when the wakeup was lost.
assert.ok((await scanQueuedCourierIds(db, { networkId, limit: 1 })).ids.includes(messageId));
await new Promise(resolve => setTimeout(resolve, 2200));
const recovered = await claim(networkId);
assert.ok(recovered);
assert.notEqual(recovered, initial);
assert.equal(run(`SELECT count(*) FROM mapi_courier_leases WHERE token = '${initial}' AND expires_at > clock_timestamp()`), '0');
assert.equal(await claim(other), null);
await assert.rejects(claimCourierMessage(db, { networkId, messageId, leaseSeconds: 301 }), RangeError);
run(`UPDATE courier_messages SET status = 2 WHERE id = '${messageId}'; UPDATE mapi_courier_leases SET expires_at = clock_timestamp() - interval '1 second' WHERE message_id = '${messageId}';`);
assert.equal(await claim(networkId), null);
console.log('PASS bounded held-row wait, atomic lease, expiry recovery and network isolation');
