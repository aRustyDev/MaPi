// The issuer Durable Object is the sole writer for these tables. The caller
// must invoke bindGrant and commitAttempt inside the Hydra SQL transaction.

function id(value) {
  return typeof value === "string" && value.length > 0 && value.length <= 2048 && !value.includes("\0");
}

function validIdentity(identity) {
  return identity && [identity.issuer, identity.projectId, identity.subject, identity.sessionId, identity.clientId].every(id) &&
    Number.isSafeInteger(identity.routeGeneration) && identity.routeGeneration > 0;
}

export function initializeFence(storage) {
  storage.sql.exec(`CREATE TABLE IF NOT EXISTS mapi_session_fence (
    issuer TEXT NOT NULL, project_id TEXT NOT NULL, subject TEXT NOT NULL,
    session_id TEXT NOT NULL PRIMARY KEY, epoch INTEGER NOT NULL CHECK (epoch > 0),
    route_generation INTEGER NOT NULL CHECK (route_generation > 0), closed INTEGER NOT NULL CHECK (closed IN (0, 1))
  )`);
  storage.sql.exec(`CREATE TABLE IF NOT EXISTS mapi_grant_binding (
    grant_id TEXT NOT NULL PRIMARY KEY, issuer TEXT NOT NULL, project_id TEXT NOT NULL,
    subject TEXT NOT NULL, session_id TEXT NOT NULL, client_id TEXT NOT NULL,
    epoch INTEGER NOT NULL, route_generation INTEGER NOT NULL CHECK (route_generation > 0),
    closed INTEGER NOT NULL DEFAULT 0 CHECK (closed IN (0, 1)),
    FOREIGN KEY (session_id) REFERENCES mapi_session_fence(session_id)
  )`);
  storage.sql.exec("CREATE INDEX IF NOT EXISTS mapi_grant_binding_session ON mapi_grant_binding(session_id, epoch)");
  storage.sql.exec(`CREATE TABLE IF NOT EXISTS mapi_mint_attempt (
    attempt_id TEXT NOT NULL PRIMARY KEY, grant_id TEXT NOT NULL, kind TEXT NOT NULL,
    epoch INTEGER NOT NULL, state TEXT NOT NULL CHECK (state IN ('reserved', 'committed', 'released', 'denied', 'cancelled')),
    FOREIGN KEY (grant_id) REFERENCES mapi_grant_binding(grant_id)
  )`);
  storage.sql.exec("CREATE INDEX IF NOT EXISTS mapi_mint_attempt_grant ON mapi_mint_attempt(grant_id, state)");
  storage.sql.exec(`CREATE TABLE IF NOT EXISTS mapi_grant_cleanup (
    grant_id TEXT NOT NULL, epoch INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1)),
    PRIMARY KEY (grant_id, epoch), FOREIGN KEY (grant_id) REFERENCES mapi_grant_binding(grant_id)
  )`);
}

// This operation is part of the authorization-code transaction. The caller
// has already verified the Nextgen identity and Hydra's client and grant.
export function bindGrant(storage, identity, grantId) {
  if (!validIdentity(identity) || !id(grantId)) throw new TypeError("invalid grant identity");
  const sql = storage.sql;
  sql.exec(`INSERT OR IGNORE INTO mapi_session_fence
    (issuer, project_id, subject, session_id, epoch, route_generation, closed) VALUES (?, ?, ?, ?, 1, ?, 0)`,
    identity.issuer, identity.projectId, identity.subject, identity.sessionId, identity.routeGeneration);
  const [fence] = sql.exec("SELECT * FROM mapi_session_fence WHERE session_id = ?", identity.sessionId).toArray();
  if (!fence || fence.closed || fence.issuer !== identity.issuer || fence.project_id !== identity.projectId ||
      fence.subject !== identity.subject || fence.route_generation !== identity.routeGeneration) return false;
  const existing = sql.exec("SELECT * FROM mapi_grant_binding WHERE grant_id = ?", grantId).toArray();
  if (existing.length) {
    const grant = existing[0];
    return grant.issuer === identity.issuer && grant.project_id === identity.projectId && grant.subject === identity.subject &&
      grant.session_id === identity.sessionId && grant.client_id === identity.clientId && grant.epoch === fence.epoch &&
      grant.route_generation === identity.routeGeneration && !grant.closed;
  }
  sql.exec(`INSERT INTO mapi_grant_binding
    (grant_id, issuer, project_id, subject, session_id, client_id, epoch, route_generation) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    grantId, identity.issuer, identity.projectId, identity.subject, identity.sessionId, identity.clientId, fence.epoch, identity.routeGeneration);
  return true;
}

// Used before the Nextgen call. Admission checks the epoch again afterwards.
export function grantIdentity(storage, grantId) {
  if (!id(grantId)) return null;
  const [row] = storage.sql.exec(`SELECT g.issuer, g.project_id, g.subject, g.session_id, g.client_id, g.epoch, g.route_generation
    FROM mapi_grant_binding g JOIN mapi_session_fence f ON f.session_id = g.session_id
    WHERE g.grant_id = ? AND g.closed = 0 AND f.closed = 0 AND f.epoch = g.epoch
      AND f.route_generation = g.route_generation`, grantId).toArray();
  return row ? { issuer: row.issuer, projectId: row.project_id, subject: row.subject,
    userId: row.subject, sessionId: row.session_id, clientId: row.client_id,
    routeGeneration: row.route_generation, epoch: row.epoch } : null;
}

// Caller must already hold the outer synchronous transaction that will also
// execute Hydra. No reservation may be committed before that work settles.
export function reserveAttemptInTransaction(storage, grantId, attemptId, kind, expectedEpoch) {
  if (!id(grantId) || !id(attemptId) || !["code", "refresh"].includes(kind) || !Number.isSafeInteger(expectedEpoch)) {
    throw new TypeError("invalid attempt");
  }
  const current = grantIdentity(storage, grantId);
  if (!current || current.epoch !== expectedEpoch) return false;
  const result = storage.sql.exec(`INSERT OR IGNORE INTO mapi_mint_attempt
    (attempt_id, grant_id, kind, epoch, state) VALUES (?, ?, ?, ?, 'reserved') RETURNING attempt_id`,
    attemptId, grantId, kind, expectedEpoch).toArray();
  return result.length === 1;
}

export function reserveAttempt(storage, grantId, attemptId, kind, expectedEpoch) {
  return storage.transactionSync(() => reserveAttemptInTransaction(storage, grantId, attemptId, kind, expectedEpoch));
}

// Called in the same outer transaction after a settled, token-free OAuth
// error. Successful receipts are never changed by this function.
export function cancelAttemptInTransaction(storage, attemptId, grantId, epoch) {
  if (!id(attemptId) || !id(grantId) || !Number.isSafeInteger(epoch) || epoch < 1) throw new TypeError("invalid attempt");
  return storage.sql.exec(`UPDATE mapi_mint_attempt SET state = 'cancelled'
    WHERE attempt_id = ? AND grant_id = ? AND epoch = ? AND kind IN ('code', 'refresh') AND state = 'reserved'
    RETURNING attempt_id`, attemptId, grantId, epoch).toArray().length === 1;
}

// Called inside the same transaction as Hydra's successful token mutation.
// Returning false must make the Go callback fail so the mutation rolls back.
export function commitAttempt(storage, attemptId, grantId, epoch) {
  if (!id(attemptId) || !id(grantId) || !Number.isSafeInteger(epoch)) throw new TypeError("invalid attempt");
  const result = storage.sql.exec(`UPDATE mapi_mint_attempt SET state = 'committed'
    WHERE attempt_id = ? AND grant_id = ? AND epoch = ? AND kind IN ('code', 'refresh') AND state = 'reserved'
      AND EXISTS (SELECT 1 FROM mapi_grant_binding g JOIN mapi_session_fence f ON f.session_id = g.session_id
        WHERE g.grant_id = ? AND g.epoch = ? AND g.closed = 0 AND f.epoch = g.epoch AND f.closed = 0
          AND f.route_generation = g.route_generation)
    RETURNING attempt_id`, attemptId, grantId, epoch, grantId, epoch).toArray();
  return result.length === 1;
}

// Return a distinct closed outcome only when the matching grant or its session
// fence is durably closed. Missing or inconsistent state remains uncertain.
export function releaseAttemptDecision(storage, attemptId, grantId, epoch, receiptGuard) {
  if (!id(attemptId) || !id(grantId) || !Number.isSafeInteger(epoch)) throw new TypeError("invalid attempt");
  return storage.transactionSync(() => {
    const sql = storage.sql;
    const [attempt] = sql.exec("SELECT state FROM mapi_mint_attempt WHERE attempt_id = ? AND grant_id = ? AND epoch = ? AND kind IN ('code', 'refresh')",
      attemptId, grantId, epoch).toArray();
    if (!attempt || attempt.state !== "committed") return "unavailable";
    const current = grantIdentity(storage, grantId);
    if (!current || current.epoch !== epoch) {
      const [closed] = sql.exec(`SELECT 1 AS closed FROM mapi_grant_binding g
        JOIN mapi_session_fence f ON f.session_id = g.session_id
        WHERE g.grant_id = ? AND g.epoch = ? AND (g.closed = 1 OR f.closed = 1)`, grantId, epoch).toArray();
      sql.exec("UPDATE mapi_mint_attempt SET state = 'denied' WHERE attempt_id = ?", attemptId);
      sql.exec("INSERT OR IGNORE INTO mapi_grant_cleanup (grant_id, epoch) VALUES (?, ?)", grantId, epoch);
      return closed ? "closed" : "unavailable";
    }
    // Release must be tied to the exact buffered access credential, and the
    // guard must run synchronously in this transaction with the fence check.
    if (typeof receiptGuard !== "function") return "unavailable";
    const permitted = receiptGuard();
    if (permitted && typeof permitted.then === "function") Promise.resolve(permitted).catch(() => {});
    if (permitted !== true) return "unavailable";
    return sql.exec("UPDATE mapi_mint_attempt SET state = 'released' WHERE attempt_id = ? AND kind IN ('code', 'refresh') AND state = 'committed' RETURNING attempt_id",
      attemptId).toArray().length === 1 ? "released" : "unavailable";
  });
}

export function releaseAttempt(storage, attemptId, grantId, epoch, receiptGuard) {
  return releaseAttemptDecision(storage, attemptId, grantId, epoch, receiptGuard) === "released";
}

// When a post-commit live-session check fails, withhold the response and
// retain grant-scoped cleanup intent. A response is never recovered from SQL.
export function denyAttempt(storage, attemptId, grantId, epoch) {
  if (!id(attemptId) || !id(grantId) || !Number.isSafeInteger(epoch)) throw new TypeError("invalid attempt");
  return storage.transactionSync(() => {
    const sql = storage.sql;
    const changed = sql.exec(`UPDATE mapi_mint_attempt SET state = 'denied'
      WHERE attempt_id = ? AND grant_id = ? AND epoch = ? AND kind IN ('code', 'refresh') AND state = 'committed' RETURNING attempt_id`,
      attemptId, grantId, epoch).toArray();
    if (!changed.length) return false;
    sql.exec("UPDATE mapi_grant_binding SET closed = 1 WHERE grant_id = ? AND epoch = ?", grantId, epoch);
    sql.exec("INSERT OR IGNORE INTO mapi_grant_cleanup (grant_id, epoch) VALUES (?, ?)", grantId, epoch);
    return true;
  });
}

// A validated reused credential can require revocation even if the session is
// already closed or its authority is unavailable. Match the persisted grant
// identity before queuing cleanup; never broaden the operation to a subject.
export function quarantineGrant(storage, identity) {
  if (!identity || ![identity.grantId, identity.clientId, identity.subject].every(id)) {
    throw new TypeError("invalid grant identity");
  }
  return storage.transactionSync(() => {
    const sql = storage.sql;
    const [grant] = sql.exec("SELECT client_id, subject, epoch FROM mapi_grant_binding WHERE grant_id = ?", identity.grantId).toArray();
    if (!grant || grant.client_id !== identity.clientId || grant.subject !== identity.subject) return false;
    sql.exec("UPDATE mapi_grant_binding SET closed = 1 WHERE grant_id = ?", identity.grantId);
    sql.exec("INSERT OR IGNORE INTO mapi_grant_cleanup (grant_id, epoch) VALUES (?, ?)", identity.grantId, grant.epoch);
    return true;
  });
}

// Only for an authenticated, inactive refresh credential. Close the grant
// before yielding to Session so contenders cannot all see an open binding.
// The existing cleanup row is the durable denial receipt, never a mint permit.
export function claimRefreshReuse(storage, identity, scheduleCleanup) {
  return claimWithClosureCheck(storage, identity, scheduleCleanup, true);
}

// Opt-in collision fast path for an authenticated inactive refresh. A different
// mint is waiting for final Session approval. Close its grant first, then prove
// both the closure and the overlapping rotation before starting another RPC.
// Never reinterpret an authority failure after dispatch, or settle that mint
// here. Its own final check and synchronous release fence still apply.
export async function claimConcurrentRefreshReuse(storage, identity, scheduleCleanup) {
  return claimWithClosureCheck(storage, identity, scheduleCleanup, false);
}

// Capture overlap at the close itself. A rotation can settle while the wakeup
// awaits I/O. Never rely on a later attempt alone, or a disappeared cleanup.
// Keep the post-wakeup-only probe as a separate comparison.
async function claimWithClosureCheck(storage, identity, scheduleCleanup, snapshot) {
  const result = await refreshReuse(storage, identity, scheduleCleanup, true);
  if (result?.state !== "claimed") return result;
  const { issuer, clientId, subject, epoch, sessionId, projectId, routeGeneration } = result.grant;
  const [receipt] = storage.sql.exec(`SELECT j.done, EXISTS (
      SELECT 1 FROM mapi_mint_attempt a WHERE a.grant_id = g.grant_id AND a.epoch = g.epoch
        AND a.state = 'committed' AND a.kind = 'refresh') AS rotating
    FROM mapi_grant_binding g
    JOIN mapi_grant_cleanup j ON j.grant_id = g.grant_id AND j.epoch = g.epoch
    WHERE g.grant_id = ? AND g.issuer = ? AND g.client_id = ? AND g.subject = ?
      AND g.epoch = ? AND g.session_id = ? AND g.project_id = ? AND g.route_generation = ?
      AND g.closed = 1`, identity.grantId, issuer, clientId, subject, epoch, sessionId, projectId, routeGeneration).toArray();
  if (!receipt || ![0, 1].includes(receipt.done)) return null;
  if (receipt.done === 1 || (snapshot ? result.overlap : receipt.rotating === 1)) {
    return { state: "closed", pending: receipt.done === 0 };
  }
  return { state: "claimed", grant: result.grant, pending: true };
}

// A failed acknowledgement gets one independent read. Never retry the write
// or grant permission to run the reuse handler from this repair path.
export async function confirmRefreshClosure(storage, identity, scheduleCleanup) {
  const result = await refreshReuse(storage, identity, scheduleCleanup, false);
  return result?.state === "closed";
}

async function refreshReuse(storage, identity, scheduleCleanup, mayClaim) {
  if (!identity || ![identity.issuer, identity.grantId, identity.clientId, identity.subject].every(id) ||
      typeof scheduleCleanup !== "function") throw new TypeError("invalid reuse claim");
  const { issuer, grantId, clientId, subject } = identity;
  const result = storage.transactionSync(() => {
    const sql = storage.sql;
    const [row] = sql.exec(`SELECT g.closed, g.epoch, j.done FROM mapi_grant_binding g
      JOIN mapi_session_fence f ON f.session_id = g.session_id AND f.issuer = g.issuer
        AND f.project_id = g.project_id AND f.subject = g.subject AND f.route_generation = g.route_generation
      LEFT JOIN mapi_grant_cleanup j ON j.grant_id = g.grant_id AND j.epoch = g.epoch
      WHERE g.grant_id = ? AND g.issuer = ? AND g.client_id = ? AND g.subject = ?
        AND (f.epoch = g.epoch OR (f.closed = 1 AND f.epoch = g.epoch + 1))`,
      grantId, issuer, clientId, subject).toArray();
    if (!row || !Number.isSafeInteger(row.epoch) || row.epoch < 1) return null;
    if (row.closed) {
      if (row.done !== 0 && row.done !== 1) return null;
      return { state: "closed", pending: row.done === 0 };
    }
    if (!mayClaim) return null;
    const grant = grantIdentity(storage, grantId);
    if (!grant || row.done !== null) return null;
    sql.exec("UPDATE mapi_grant_binding SET closed = 1 WHERE grant_id = ? AND epoch = ?", grantId, grant.epoch);
    sql.exec("INSERT INTO mapi_grant_cleanup (grant_id, epoch) VALUES (?, ?)", grantId, grant.epoch);
    const overlap = sql.exec(`SELECT 1 FROM mapi_mint_attempt
      WHERE grant_id = ? AND epoch = ? AND kind = 'refresh' AND state = 'committed'
      LIMIT 1`, grantId, grant.epoch).toArray().length === 1;
    return { state: "claimed", grant, pending: true, overlap };
  });
  // Repair a missed wakeup on readback too. A failed scheduling operation
  // cannot acknowledge closure. The next caller must read SQL independently.
  if (result?.pending && await scheduleCleanup() !== true) return null;
  return result;
}

// Called inside the same synchronous transaction as the token-free Fosite
// reuse handler. The permit is derived from the validated stored credential,
// never from an HTTP header; exact grant identity and a pending cleanup job
// prevent a late handler from touching a grant that has already been cleaned.
export function quarantinedReuseAllowed(storage, identity) {
  if (!identity || ![identity.grantId, identity.clientId, identity.subject].every(id) ||
      !Number.isSafeInteger(identity.epoch) || identity.epoch < 1) return false;
  return storage.sql.exec(`SELECT 1 FROM mapi_grant_binding g JOIN mapi_grant_cleanup j
      ON j.grant_id = g.grant_id AND j.epoch = g.epoch
    WHERE g.grant_id = ? AND g.client_id = ? AND g.subject = ? AND g.epoch = ?
      AND g.closed = 1 AND j.done = 0 LIMIT 1`,
    identity.grantId, identity.clientId, identity.subject, identity.epoch).toArray().length === 1;
}

// Only the authenticated application boundary may close a session.
export function closeSession(storage, identity) {
  if (!identity || ![identity.issuer, identity.projectId, identity.subject, identity.sessionId].every(id) ||
      !Number.isSafeInteger(identity.routeGeneration) || identity.routeGeneration < 1) {
    throw new TypeError("invalid session identity");
  }
  return storage.transactionSync(() => {
    const sql = storage.sql;
    sql.exec(`INSERT OR IGNORE INTO mapi_session_fence
      (issuer, project_id, subject, session_id, epoch, route_generation, closed) VALUES (?, ?, ?, ?, 1, ?, 0)`,
      identity.issuer, identity.projectId, identity.subject, identity.sessionId, identity.routeGeneration);
    const [fence] = sql.exec("SELECT * FROM mapi_session_fence WHERE session_id = ?", identity.sessionId).toArray();
    if (!fence || fence.issuer !== identity.issuer || fence.project_id !== identity.projectId || fence.subject !== identity.subject ||
        fence.route_generation !== identity.routeGeneration) return null;
    if (!fence.closed) {
      sql.exec("UPDATE mapi_session_fence SET closed = 1, epoch = epoch + 1 WHERE session_id = ? AND closed = 0", identity.sessionId);
      sql.exec("UPDATE mapi_grant_binding SET closed = 1 WHERE session_id = ? AND epoch = ?", identity.sessionId, fence.epoch);
      sql.exec(`INSERT OR IGNORE INTO mapi_grant_cleanup (grant_id, epoch)
        SELECT grant_id, epoch FROM mapi_grant_binding WHERE session_id = ? AND epoch = ?`, identity.sessionId, fence.epoch);
      return fence.epoch + 1;
    }
    return fence.epoch;
  });
}

export function attemptStatus(storage, attemptId) {
  if (!id(attemptId)) return null;
  return storage.sql.exec("SELECT grant_id, epoch, state FROM mapi_mint_attempt WHERE attempt_id = ?", attemptId).toArray()[0] ?? null;
}

// Cancellation is valid only after the caller proves no mutation can still run.
export function cancelAttempt(storage, attemptId) {
  if (!id(attemptId)) throw new TypeError("invalid attempt");
  return storage.transactionSync(() => storage.sql.exec("UPDATE mapi_mint_attempt SET state = 'cancelled' WHERE attempt_id = ? AND kind IN ('code', 'refresh') AND state = 'reserved' RETURNING attempt_id", attemptId).toArray().length === 1);
}

export function pendingCleanup(storage, limit = 32) {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw new TypeError("invalid cleanup limit");
  return storage.sql.exec(`SELECT j.grant_id, j.epoch FROM mapi_grant_cleanup j
    WHERE j.done = 0 AND NOT EXISTS (SELECT 1 FROM mapi_mint_attempt a WHERE a.grant_id = j.grant_id AND a.state = 'reserved')
    ORDER BY j.grant_id, j.epoch LIMIT ?`, limit).toArray();
}

// The callback deletes Hydra grant state synchronously in this transaction.
export function cleanupGrant(storage, grantId, epoch, removeGrant) {
  if (!id(grantId) || !Number.isSafeInteger(epoch) || typeof removeGrant !== "function") throw new TypeError("invalid cleanup");
  return storage.transactionSync(() => {
    const sql = storage.sql;
    const [job] = sql.exec("SELECT done FROM mapi_grant_cleanup WHERE grant_id = ? AND epoch = ?", grantId, epoch).toArray();
    if (!job) return false;
    if (job.done) return true;
    if (sql.exec("SELECT 1 FROM mapi_mint_attempt WHERE grant_id = ? AND state = 'reserved' LIMIT 1", grantId).toArray().length) return false;
    const result = removeGrant(grantId);
    if (result === false) throw new Error("grant cleanup was not confirmed");
    if (result && typeof result.then === "function") throw new TypeError("cleanup callback must be synchronous");
    sql.exec("UPDATE mapi_grant_cleanup SET done = 1 WHERE grant_id = ? AND epoch = ?", grantId, epoch);
    return true;
  });
}
