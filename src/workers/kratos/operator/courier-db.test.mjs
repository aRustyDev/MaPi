import assert from 'node:assert/strict';
import { withCourierDatabase } from './courier-db.mjs';
import { claimCourierMessage } from '../courier-lease.mjs';
import { scanQueuedCourierIds } from '../courier-scan.mjs';
const dsn = process.env.MAPI_COURIER_FIXTURE_DSN;
if (!dsn) throw new Error('local synthetic fixture DSN required');
const networkId = '00000000-0000-0000-0000-000000000001';
const messageId = '10000000-0000-0000-0000-000000000001';
await withCourierDatabase(dsn, async db => {
  const ids = await db.transaction(async tx => {
    await tx.query("SET LOCAL statement_timeout = '2s'");
    return scanQueuedCourierIds(tx, { networkId, limit: 1 });
  });
  assert.deepEqual(ids.ids, [messageId]);
  // Roll back a claim before allowing a new transaction to claim it.
  await assert.rejects(db.transaction(async tx => {
    await tx.query('INSERT INTO mapi_courier_leases (message_id, network_id, token, expires_at) VALUES ($1,$2,$3,clock_timestamp()+interval \'1 hour\')', [messageId, networkId, '11111111-1111-1111-1111-111111111111']);
    throw new Error('synthetic rollback');
  }), /synthetic rollback/);
  assert.ok(await claimCourierMessage(db, { networkId, messageId, leaseSeconds: 30 }));
});
console.log('PASS pg pinned transaction and rollback');
