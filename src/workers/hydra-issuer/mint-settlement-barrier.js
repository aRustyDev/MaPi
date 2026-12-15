// A stored version barrier is required before old pre-cutoff reservations may
// be terminalized. The caller must run initialization before any event is
// admitted. These functions do not expose an RPC or authenticate operators.
// Only a trusted control plane that has independently verified the drain may
// call markMintSettlementDrained for an existing namespace.

const id = value => typeof value === "string" && value.length > 0 && value.length <= 256 && !value.includes("\0");

function tableExists(sql, name) {
  return sql.exec("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = ?", name).toArray().length > 0;
}

export function initializeMintSettlementBarrier(storage, options = {}) {
  return storage.transactionSync(() => {
    const sql = storage.sql;
    const existed = tableExists(sql, "mapi_mint_settlement_barrier");
    // initializeFence must already have created these tables. Previous issuer
    // identity/schema, a session fence, or any attempt makes this an existing
    // namespace; do not infer that old handlers have drained.
    if (!["mapi_mint_attempt", "mapi_session_fence", "mapi_grant_binding"].every(name => tableExists(sql, name))) {
      throw new Error("mint settlement schema unavailable");
    }
    let fresh = false;
    if (!existed) {
      // Empty storage does not prove a namespace is new: an older event may
      // have started but not yet written. A trusted deployment must explicitly
      // attest this is an isolated namespace with no prior deployed version.
      fresh = options.newIsolatedNamespace === true && !tableExists(sql, "mapi_issuer_identity") && !tableExists(sql, "mapi_schema_version") &&
        sql.exec("SELECT 1 FROM mapi_mint_attempt LIMIT 1").toArray().length === 0 &&
        sql.exec("SELECT 1 FROM mapi_session_fence LIMIT 1").toArray().length === 0 &&
        sql.exec("SELECT 1 FROM mapi_grant_binding LIMIT 1").toArray().length === 0;
    }
    sql.exec(`CREATE TABLE IF NOT EXISTS mapi_mint_settlement_barrier (
      id INTEGER NOT NULL PRIMARY KEY CHECK (id = 1),
      state TEXT NOT NULL CHECK (state IN ('pending', 'ready')),
      evidence_id TEXT
    )`);
    sql.exec("INSERT OR IGNORE INTO mapi_mint_settlement_barrier(id, state, evidence_id) VALUES (1, ?, ?)",
      fresh ? "ready" : "pending", fresh ? "fresh-isolated-namespace" : null);
    return sql.exec("SELECT state FROM mapi_mint_settlement_barrier WHERE id = 1").one().state;
  });
}

// This records a verified external deployment/drain decision; it does NOT
// itself prove quiescence. It must never be reachable from public HTTP input.
export function markMintSettlementDrained(storage, evidence) {
  if (!evidence || evidence.priorVersionsDrained !== true || evidence.priorEventsSettled !== true || !id(evidence.evidenceId)) return false;
  return storage.transactionSync(() => storage.sql.exec(`UPDATE mapi_mint_settlement_barrier SET state = 'ready', evidence_id = ?
    WHERE id = 1 AND state = 'pending' RETURNING id`, evidence.evidenceId).toArray().length === 1);
}

// Requires a proven barrier: all prior handler versions must either have
// stopped, or obey the atomic outer transaction and exact commit fence. A
// restart, elapsed time, or caller assertion alone is not that proof. This
// transaction fences a grant before terminalizing any pre-cutoff reservation,
// so a compliant stale handler cannot subsequently commit a successful mint.
export function settleFencedMintRecoveryBatch(storage, limit = 32) {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw new TypeError("invalid settlement limit");
  return storage.transactionSync(() => {
    const sql = storage.sql;
    const [barrier] = sql.exec("SELECT state FROM mapi_mint_settlement_barrier WHERE id = 1").toArray();
    const [recovery] = sql.exec("SELECT cutoff FROM mapi_mint_recovery WHERE id = 1").toArray();
    if (!barrier || barrier.state !== "ready") throw new Error("mint settlement barrier not ready");
    if (!recovery || !Number.isSafeInteger(recovery.cutoff) || recovery.cutoff < 0) throw new Error("mint recovery cutoff unavailable");
    const rows = sql.exec(`SELECT a.attempt_id, a.grant_id, a.epoch, a.kind, a.state, g.epoch AS grant_epoch
      FROM mapi_mint_attempt a LEFT JOIN mapi_grant_binding g ON g.grant_id = a.grant_id
      WHERE a.rowid <= ? AND a.state IN ('reserved', 'committed') ORDER BY a.rowid LIMIT ?`, recovery.cutoff, limit).toArray();
    let cancelled = 0, denied = 0;
    for (const row of rows) {
      if (!Number.isSafeInteger(row.epoch) || row.epoch < 1 || row.epoch !== row.grant_epoch ||
          (row.state === "reserved" && !["code", "refresh"].includes(row.kind))) throw new Error("invalid unsettled mint");
      if (sql.exec(`SELECT 1 FROM mapi_mint_attempt WHERE grant_id = ? AND rowid > ?
        AND state IN ('reserved', 'committed') LIMIT 1`, row.grant_id, recovery.cutoff).toArray().length) {
        throw new Error("newer live attempt on unreconciled grant");
      }
      if (sql.exec("UPDATE mapi_grant_binding SET closed = 1 WHERE grant_id = ? AND epoch = ? RETURNING grant_id", row.grant_id, row.epoch).toArray().length !== 1) {
        throw new Error("grant settlement fence failed");
      }
      sql.exec(`INSERT INTO mapi_grant_cleanup (grant_id, epoch) VALUES (?, ?)
        ON CONFLICT (grant_id, epoch) DO UPDATE SET done = 0`, row.grant_id, row.epoch);
      const terminal = row.state === "reserved" ? "cancelled" : "denied";
      if (sql.exec(`UPDATE mapi_mint_attempt SET state = ?
        WHERE attempt_id = ? AND grant_id = ? AND epoch = ? AND state = ? RETURNING attempt_id`,
        terminal, row.attempt_id, row.grant_id, row.epoch, row.state).toArray().length !== 1) {
        throw new Error("mint settlement race");
      }
      if (terminal === "cancelled") cancelled++; else denied++;
    }
    return { processed: rows.length, cancelled, denied, cutoff: recovery.cutoff };
  });
}
