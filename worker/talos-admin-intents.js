import { withOwnerFence } from './owner-fence.js';

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const principal = /^user_[A-Za-z0-9_-]{1,128}$/;
const actions = new Set(['issue', 'rotate', 'revoke', 'rotationReceipt']);
const maxLifetime = 15_000;

export function prepareLifecycleStorage(sql) {
  sql.exec(`CREATE TABLE IF NOT EXISTS mapi_talos_admin_intent (
    singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
    operation_id TEXT NOT NULL,
    intent TEXT NOT NULL
  )`);
}

export function lifecycleStorageReady(sql) {
  return sql.exec("SELECT name FROM sqlite_schema WHERE type = 'table' AND name = 'mapi_talos_admin_intent'").toArray().length === 1;
}

export function pendingLifecycleIntent(sql) {
  const entry = sql.exec('SELECT intent FROM mapi_talos_admin_intent WHERE singleton = 1').toArray()[0];
  return entry ? JSON.parse(entry.intent) : null;
}

export function prepareLifecycleIntent(storage, route, action, requestHash, authenticate, now = Date.now) {
  if (!actions.has(action) || typeof requestHash !== 'string' || !/^[a-f0-9]{64}$/.test(requestHash)) return { state: 'denied' };
  return withOwnerFence(storage, route, () => {
    const sql = storage.sql;
    if (pendingLifecycleIntent(sql)) return { state: 'busy' };
    // Authenticate in the same owner turn as grant evaluation and installation
    // of the barrier. Never install it from a detached authorization result.
    const identity = authenticate();
    if (identity === null) return { state: 'denied' };
    if (typeof identity?.principalId !== 'string' || !principal.test(identity.principalId) ||
        !Number.isSafeInteger(identity.sessionExpiresAt)) throw Error('Invalid lifecycle identity');
    const time = now();
    const expiresAt = Math.min(identity.sessionExpiresAt, time + maxLifetime);
    if (expiresAt <= time) return { state: 'denied' };
    const intent = { projectId: route.projectId, principalId: identity.principalId,
      operationId: crypto.randomUUID(), routeGeneration: route.generation, action, requestHash, expiresAt };
    sql.exec('INSERT INTO mapi_talos_admin_intent (singleton, operation_id, intent) VALUES (1, ?, ?)', intent.operationId, JSON.stringify(intent));
    return { state: 'prepared', intent };
  });
}

// Only call after obtaining a terminal result through the private Talos RPC.
// Expiry, timeout and an absent reply cannot release an unresolved intent.
export function completeLifecycleIntent(storage, route, intent, terminal) {
  const status = terminal?.status ?? terminal?.response?.status;
  if (!intent || typeof intent.operationId !== 'string' || !uuid.test(intent.operationId) ||
      intent.projectId !== route.projectId || intent.routeGeneration !== route.generation ||
      !(terminal?.state === 'cancelled' || (terminal?.state === 'committed' &&
        Number.isInteger(status) && status >= 200 && status <= 599))) return false;
  return withOwnerFence(storage, route, () => {
    const sql = storage.sql;
    sql.exec('DELETE FROM mapi_talos_admin_intent WHERE singleton = 1 AND operation_id = ? AND intent = ?', intent.operationId, JSON.stringify(intent));
    return sql.exec('SELECT changes() AS count').one().count === 1;
  });
}
