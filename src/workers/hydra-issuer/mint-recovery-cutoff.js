// Prototype only. Capture exactly once per object construction, after schema
// initialization and before *any* RPC or alarm is admitted. The bound persists
// and expands at every restart. Existing mint admission must synchronously call
// recoveryAllowsGrant immediately before reserving an attempt.
//
// A reservation is never cancelled here: replacement alone does not prove the
// old event has ceased executing. Cleanup remains blocked by reservations.
const maxSafeRowid = Number.MAX_SAFE_INTEGER;

export function captureMintRecoveryCutoff(storage) {
  return storage.transactionSync(() => {
    const sql = storage.sql;
    sql.exec("CREATE TABLE IF NOT EXISTS mapi_mint_recovery (id INTEGER PRIMARY KEY CHECK(id = 1), cutoff INTEGER NOT NULL CHECK(cutoff >= 0))");
    sql.exec("INSERT OR IGNORE INTO mapi_mint_recovery(id, cutoff) VALUES (1, 0)");
    // SQLite may reuse rowids after deletion and permits explicit rowid writes.
    // Fail closed if a new insert could be mistaken for a prior generation.
    sql.exec(`CREATE TRIGGER IF NOT EXISTS mapi_attempt_recovery_insert_guard AFTER INSERT ON mapi_mint_attempt
      WHEN NEW.rowid <= (SELECT cutoff FROM mapi_mint_recovery WHERE id = 1) OR NEW.rowid > 9007199254740991
      BEGIN SELECT RAISE(ABORT, 'unsafe mint attempt rowid'); END`);
    sql.exec(`CREATE TRIGGER IF NOT EXISTS mapi_attempt_recovery_update_guard BEFORE UPDATE ON mapi_mint_attempt
      WHEN NEW.rowid != OLD.rowid BEGIN SELECT RAISE(ABORT, 'mint attempt rowid is immutable'); END`);
    const previous = sql.exec("SELECT cutoff FROM mapi_mint_recovery WHERE id = 1").one().cutoff;
    const current = sql.exec("SELECT COALESCE(MAX(rowid), 0) AS max_rowid FROM mapi_mint_attempt").one().max_rowid;
    if (!Number.isSafeInteger(previous) || !Number.isSafeInteger(current) || previous < 0 || current < 0 || current >= maxSafeRowid) {
      throw new Error("unsafe mint recovery cutoff");
    }
    const cutoff = Math.max(previous, current);
    sql.exec("UPDATE mapi_mint_recovery SET cutoff = ? WHERE id = 1", cutoff);
    return cutoff;
  });
}

// Call within the same synchronous admission turn as reserveAttempt, with no
// await or external I/O between this check and the reservation. Missing state
// fails closed. This is in addition to the open-session/grant checks.
export function recoveryAllowsGrant(storage, grantId) {
  if (typeof grantId !== "string" || !grantId || grantId.length > 2048 || grantId.includes("\0")) return false;
  const sql = storage.sql;
  const [recovery] = sql.exec("SELECT cutoff FROM mapi_mint_recovery WHERE id = 1").toArray();
  if (!recovery || !Number.isSafeInteger(recovery.cutoff) || recovery.cutoff < 0) return false;
  return !sql.exec(`SELECT 1 AS found FROM mapi_mint_attempt WHERE grant_id = ? AND rowid <= ?
    AND state IN ('reserved', 'committed') LIMIT 1`, grantId, recovery.cutoff).toArray().length;
}

// Each batch uses the currently persisted cutoff in the same SQL transaction.
// Never run before capture; a later restart expands the cutoff before accepting
// events, so an old alarm cannot use an older value to skip work indefinitely.
export function reconcileMintRecoveryBatch(storage, limit = 32) {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw new TypeError("invalid reconciliation limit");
  return storage.transactionSync(() => {
    const sql = storage.sql;
    const [recovery] = sql.exec("SELECT cutoff FROM mapi_mint_recovery WHERE id = 1").toArray();
    if (!recovery || !Number.isSafeInteger(recovery.cutoff) || recovery.cutoff < 0) throw new Error("mint recovery cutoff unavailable");
    const rows = sql.exec(`SELECT a.attempt_id, a.grant_id, a.epoch, a.state, g.epoch AS grant_epoch
      FROM mapi_mint_attempt a JOIN mapi_grant_binding g ON g.grant_id = a.grant_id
      LEFT JOIN mapi_grant_cleanup q ON q.grant_id = a.grant_id AND q.epoch = a.epoch
      WHERE a.rowid <= ? AND (a.state = 'committed' OR (a.state = 'reserved' AND (g.closed = 0 OR q.grant_id IS NULL OR q.done != 0)))
      ORDER BY a.rowid LIMIT ?`, recovery.cutoff, limit).toArray();
    let denied = 0, reserved = 0;
    for (const row of rows) {
      if (row.epoch !== row.grant_epoch) throw new Error("attempt grant epoch mismatch");
      // This should be impossible when admission gating is correctly wired.
      if (sql.exec(`SELECT 1 FROM mapi_mint_attempt WHERE grant_id = ? AND rowid > ?
        AND state IN ('reserved', 'committed') LIMIT 1`, row.grant_id, recovery.cutoff).toArray().length) {
        throw new Error("newer live attempt on unreconciled grant");
      }
      if (row.state === "committed") {
        if (sql.exec("UPDATE mapi_mint_attempt SET state = 'denied' WHERE attempt_id = ? AND grant_id = ? AND epoch = ? AND state = 'committed' RETURNING attempt_id", row.attempt_id, row.grant_id, row.epoch).toArray().length !== 1) throw new Error("attempt reconciliation race");
        denied++;
      } else reserved++;
      if (sql.exec("UPDATE mapi_grant_binding SET closed = 1 WHERE grant_id = ? AND epoch = ? RETURNING grant_id", row.grant_id, row.epoch).toArray().length !== 1) throw new Error("grant reconciliation failed");
      sql.exec(`INSERT INTO mapi_grant_cleanup (grant_id, epoch) VALUES (?, ?)
        ON CONFLICT (grant_id, epoch) DO UPDATE SET done = 0`, row.grant_id, row.epoch);
    }
    return { processed: rows.length, denied, reserved, cutoff: recovery.cutoff };
  });
}
