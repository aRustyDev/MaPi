const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// networkId must come from trusted server-side configuration, never a wakeup.
// A lease is not authorization to send: consumers must fence subsequent
// mutations with this token and account for provider ambiguity and expiry.
export async function claimCourierMessage(db, { networkId, messageId, leaseSeconds }) {
  if (!UUID.test(networkId) || !UUID.test(messageId)) throw new TypeError('invalid courier claim scope');
  if (!Number.isInteger(leaseSeconds) || leaseSeconds < 1 || leaseSeconds > 300) throw new RangeError('invalid lease duration');
  const token = crypto.randomUUID();
  // transaction must pin a single PostgreSQL connection, commit on success,
  // and roll back on error. Timeouts are local to that transaction.
  return db.transaction(async (tx) => {
    await tx.query("SET LOCAL lock_timeout = '250ms'");
    await tx.query("SET LOCAL statement_timeout = '2s'");
    const result = await tx.query(
    `WITH eligible AS (
       SELECT id, nid FROM courier_messages
       WHERE id = $1::uuid AND nid = $2::uuid AND status = 1
       FOR UPDATE
     )
     INSERT INTO mapi_courier_leases (message_id, network_id, token, expires_at)
     SELECT id, nid, $3::uuid, clock_timestamp() + $4 * interval '1 second' FROM eligible
     ON CONFLICT (message_id) DO UPDATE
       SET network_id = EXCLUDED.network_id, token = EXCLUDED.token, expires_at = EXCLUDED.expires_at
       WHERE mapi_courier_leases.expires_at <= clock_timestamp()
     RETURNING token`,
    [messageId, networkId, token, leaseSeconds],
  );
    return result.rows.length ? result.rows[0].token : null;
  });
}
