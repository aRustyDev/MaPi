import { DurableObject } from 'cloudflare:workers';
import { timing } from './telemetry.mjs';

// Internal-only authority. Callers must resolve scope and provide a project-scoped
// private WhoAmI binding; never derive either from an untrusted request body.
const validScope = s => s && ['projectId', 'orgId', 'origin'].every(k => typeof s[k] === 'string' && s[k].length > 0) && Number.isSafeInteger(s.generation) && s.generation > 0;
const validIdentity = id => typeof id === 'string' && id.length > 0;
const scopeKey = s => JSON.stringify([s.projectId, s.orgId, s.generation, s.origin]);
const token = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('');
const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))), b => b.toString(16).padStart(2, '0')).join('');
const validToken = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);

export class SessionAuthority {
  constructor(namespace, whoami, options = {}) {
    this.namespace = namespace;
    this.whoami = whoami;
    this.timings = options.timings === true;
    this.timingSink = options.timingSink;
    this.browserProof = options.browserProof;
  }
  object(scope) { return this.namespace.get(this.namespace.idFromName(scope.projectId)); }
  async read(scope, cookie) {
    try {
      const response = await this.whoami(scope, cookie);
      if (response.status === 401 || response.status === 403) return { status: 'unauthenticated' };
      if (!response.ok) return { status: 'unavailable' };
      const session = await response.json();
      if (session.active !== true || typeof session.id !== 'string' || !session.id || !validIdentity(session.identity?.id) || session.identity.state === 'inactive' || !Number.isFinite(Date.parse(session.expires_at)) || Date.parse(session.expires_at) <= Date.now()) return { status: 'unauthenticated' };
      return { status: 'active', session };
    } catch { return { status: 'unavailable' }; }
  }
  // The browser captures an admission before it submits credentials to Kratos.
  async admitIdentity(scope, identityId) {
    if (!validScope(scope) || !validIdentity(identityId)) return null;
    const key = scopeKey(scope);
    const epoch = await this.object(scope).identityEpoch(key, identityId);
    return epoch === null ? null : { key, identityId, epoch };
  }
  async setIdentityEnabled(scope, identityId, enabled) {
    if (!validScope(scope) || !validIdentity(identityId) || typeof enabled !== 'boolean') throw new TypeError('invalid identity fence');
    return this.object(scope).setIdentityEnabled(scopeKey(scope), identityId, enabled);
  }
  async issue(scope, cookie, admission) {
    if (!validScope(scope) || typeof cookie !== 'string' || !cookie) throw new Error('session unavailable');
    const result = await this.read(scope, cookie);
    if (result.status !== 'active') throw new Error(`session ${result.status}`);
    const key = scopeKey(scope);
    const identityId = result.session.identity.id;
    if (admission !== undefined && (admission?.key !== key || admission.identityId !== identityId || !Number.isSafeInteger(admission.epoch) || admission.epoch < 0)) throw new Error('session admission changed');
    const continuation = token();
    const issued = await this.object(scope).issue(key, await digest(continuation), cookie, result.session.id, identityId, Date.parse(result.session.expires_at), admission?.epoch ?? null);
    if (!issued) throw new Error('session admission changed');
    return continuation;
  }
  async consume(scope, continuation) {
    if (!validScope(scope) || !validToken(continuation)) return null;
    const handle = token();
    const ok = await this.object(scope).consume(scopeKey(scope), await digest(continuation), await digest(handle));
    return ok ? handle : null;
  }
  async authenticate(scope, handle) {
    return this.#authenticate(scope, handle);
  }
  async authenticateBrowser(scope, handle) {
    const {status} = await this.#authenticate(scope, handle, this.browserProof);
    return {status};
  }
  async #authenticate(scope, handle, browserProof) {
    const observations = timing(this.timings, browserProof ? [13, 14, 15, 16] : [13, 14], this.timingSink);
    try {
      if (!validScope(scope) || !validToken(handle)) return { status: 'unauthenticated' };
      const key = scopeKey(scope);
      const handleDigest = await digest(handle);
      let binding;
      try { binding = await observations.measure(13, () => this.object(scope).lookup(key, handleDigest)); }
      catch { return { status: 'unavailable' }; }
      if (!binding) { observations.reject(13); return { status: 'unauthenticated' }; }
      let proof;
      if (browserProof) {
        try { proof = await observations.measure(15, () => browserProof(scope, binding)); }
        catch { return { status: 'unavailable' }; }
        if (!proof || !['active', 'fallback', 'unauthenticated', 'unavailable'].includes(proof.status)) {
          observations.fail(15);
          return { status: 'unavailable' };
        }
        if (proof.status === 'unavailable') observations.fail(15);
        if (proof.status === 'unauthenticated') observations.reject(15);
      }
      const stock = !browserProof || proof.status === 'fallback';
      const result = stock ? (browserProof ? await observations.measure(16, () => this.read(scope, binding.cookie)) : await this.read(scope, binding.cookie)) : proof;
      if (browserProof && stock && result.status === 'unavailable') observations.fail(16);
      if (browserProof && stock && result.status === 'unauthenticated') observations.reject(16);
      if (result.status !== 'active') return result;
      if (stock && (result.session.id !== binding.sessionId || result.session.identity.id !== binding.identityId)) return { status: 'unauthenticated' };
      // Recheck the local fence after the fresh authoritative session read.
      try {
        const retained = await observations.measure(14, () => this.object(scope).hasBinding(key, handleDigest));
        if (!retained) observations.reject(14);
        return retained && (stock || result.expiresAtMs > Date.now()) ? result : { status: 'unauthenticated' };
      } catch { return { status: 'unavailable' }; }
    } finally { observations.flush(); }
  }

  // Identity and scope for this private method must be authorized by the caller.
  // Inventory contains only sessions admitted through this authority.
  async listIdentity(scope, identityId, options = {}) {
    return this.listIdentityExcluding(scope, identityId, '', options);
  }
  async listSelf(scope, handle, options = {}) {
    const current = await this.authenticate(scope, handle);
    if (current.status !== 'active') return current;
    // Excluding the current session before pagination avoids short pages caused by it.
    return this.listIdentityExcluding(scope, current.session.identity.id, current.session.id, options, await digest(handle));
  }
  async listIdentityExcluding(scope, identityId, excludedId, options = {}, requestingHandle = '') {
    if (!options || typeof options !== 'object' || Array.isArray(options)) return { status: 'invalid' };
    const { limit = 20, cursor = '' } = options;
    if (!validScope(scope) || typeof identityId !== 'string' || !identityId || !Number.isSafeInteger(limit) || limit < 1 || limit > 50 || typeof cursor !== 'string' || cursor.length > 256) return { status: 'invalid' };
    const key = scopeKey(scope);
    let rows, epoch;
    try {
      const object = this.object(scope);
      epoch = await object.identityEpoch(key, identityId);
      rows = epoch === null ? [] : await object.candidates(key, identityId, cursor, excludedId);
    }
    catch { return { status: 'unavailable' }; }
    const sessions = [];
    let scanned = 0;
    for (const row of rows.slice(0, 100)) {
      scanned++;
      const result = await this.read(scope, row.cookie);
      if (result.status === 'unavailable') return { status: 'unavailable' };
      if (result.status === 'active' && result.session.id === row.sessionId && result.session.identity.id === identityId) {
        sessions.push({ id: row.sessionId, identityId, expiresAt: result.session.expires_at });
        if (sessions.length === limit) break;
      }
    }
    try {
      const retained = await this.object(scope).releaseInventory(key, identityId, epoch, requestingHandle, sessions.map(session => session.id));
      if (retained === null) return { status: 'unauthenticated' };
      const ids = new Set(retained);
      return { status: 'ok', sessions: sessions.filter(session => ids.has(session.id)), nextCursor: scanned < rows.length ? rows[scanned - 1].sessionId : null };
    } catch { return { status: 'unavailable' }; }
  }
  async revoke(scope, handle) {
    if (!validScope(scope) || !validToken(handle)) return false;
    return this.object(scope).revoke(scopeKey(scope), await digest(handle));
  }
}

// Bind this class as a SQLite Durable Object. No public fetch endpoint exists.
export class SessionStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx = ctx;
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS bindings (continuation TEXT PRIMARY KEY, handle TEXT UNIQUE, scope TEXT NOT NULL, cookie TEXT NOT NULL, session_id TEXT NOT NULL, identity_id TEXT NOT NULL, expires INTEGER NOT NULL)`);
    this.sql.exec('CREATE INDEX IF NOT EXISTS bindings_inventory ON bindings (scope, identity_id, session_id)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS logout_intents (scope TEXT NOT NULL, handle TEXT NOT NULL, cookie TEXT, session_id TEXT NOT NULL, complete INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(scope, handle))');
    this.sql.exec(`CREATE TABLE IF NOT EXISTS identity_state (
      scope TEXT NOT NULL, identity_id TEXT NOT NULL, epoch INTEGER NOT NULL, enabled INTEGER NOT NULL,
      PRIMARY KEY (scope, identity_id)
    )`);
  }
  beginLogout(scope, handle) {
    return this.ctx.storage.transactionSync(() => {
      let row = this.sql.exec('SELECT cookie, session_id, complete FROM logout_intents WHERE scope = ? AND handle = ?', scope, handle).toArray()[0];
      if (!row) {
        const binding = this.sql.exec('DELETE FROM bindings WHERE scope = ? AND handle = ? AND expires > ? RETURNING cookie, session_id', scope, handle, Date.now()).toArray()[0];
        if (!binding) return null;
        this.sql.exec('INSERT INTO logout_intents (scope, handle, cookie, session_id) VALUES (?, ?, ?, ?)', scope, handle, binding.cookie, binding.session_id);
        row = { ...binding, complete: 0 };
      }
      return { cookie: row.cookie, sessionId: row.session_id, complete: !!row.complete };
    });
  }
  intentCount() { return this.sql.exec("SELECT count(*) AS n FROM logout_intents").one().n; }
  logoutComplete(scope, handle) { return this.sql.exec('SELECT complete FROM logout_intents WHERE scope = ? AND handle = ?', scope, handle).toArray()[0]?.complete === 1; }
  completeLogout(scope, handle) { this.sql.exec('UPDATE logout_intents SET complete = 1, cookie = NULL WHERE scope = ? AND handle = ?', scope, handle); }
  identityEpoch(scope, identityId) {
    const row = this.sql.exec('SELECT epoch, enabled FROM identity_state WHERE scope = ? AND identity_id = ?', scope, identityId).toArray()[0];
    return row?.enabled === 0 ? null : (row?.epoch ?? 0);
  }
  setIdentityEnabled(scope, identityId, enabled) {
    return this.ctx.storage.transactionSync(() => {
      if (enabled && this.identityEpoch(scope, identityId) === 0) return false;
      const flag = Number(enabled);
      const changed = this.sql.exec(`INSERT INTO identity_state VALUES (?, ?, 1, ?)
        ON CONFLICT(scope, identity_id) DO UPDATE SET epoch = epoch + 1, enabled = excluded.enabled
        WHERE enabled != excluded.enabled RETURNING epoch`, scope, identityId, flag).toArray();
      if (!enabled && changed.length) this.sql.exec('DELETE FROM bindings WHERE scope = ? AND identity_id = ?', scope, identityId);
      return changed.length === 1;
    });
  }
  issue(scope, continuation, cookie, sessionId, identityId, expires, expectedEpoch) {
    return this.ctx.storage.transactionSync(() => {
      const epoch = this.identityEpoch(scope, identityId);
      if (epoch === null || (expectedEpoch ?? 0) !== epoch) return false;
      this.sql.exec('INSERT INTO bindings VALUES (?, NULL, ?, ?, ?, ?, ?)', continuation, scope, cookie, sessionId, identityId, expires);
      return true;
    });
  }
  consume(scope, continuation, handle) {
    return this.ctx.storage.transactionSync(() => {
      const rows = this.sql.exec('UPDATE bindings SET handle = ?, continuation = ? WHERE continuation = ? AND handle IS NULL AND scope = ? AND expires > ? RETURNING handle', handle, `used:${continuation}`, continuation, scope, Date.now()).toArray();
      return rows.length === 1;
    });
  }
  lookup(scope, handle) {
    const row = this.sql.exec('SELECT cookie, session_id, identity_id FROM bindings WHERE handle = ? AND scope = ? AND expires > ?', handle, scope, Date.now()).toArray()[0];
    return row ? { cookie: row.cookie, sessionId: row.session_id, identityId: row.identity_id } : null;
  }
  hasBinding(scope, handle) {
    return this.sql.exec('SELECT 1 FROM bindings WHERE handle = ? AND scope = ? AND expires > ?', handle, scope, Date.now()).toArray().length === 1;
  }
  releaseInventory(scope, identityId, epoch, requestingHandle, liveIds) {
    if (requestingHandle && !this.hasBinding(scope, requestingHandle)) return null;
    if (epoch === null || this.identityEpoch(scope, identityId) !== epoch || !liveIds.length) return [];
    return this.sql.exec(`SELECT DISTINCT session_id FROM bindings
      WHERE scope = ? AND identity_id = ? AND handle IS NOT NULL AND expires > ?
      AND session_id IN (SELECT value FROM json_each(?))`, scope, identityId, Date.now(), JSON.stringify(liveIds)).toArray().map(row => row.session_id);
  }
  candidates(scope, identityId, cursor, excludedId = '') {
    return this.sql.exec(`SELECT session_id, MIN(cookie) AS cookie FROM bindings
      WHERE scope = ? AND identity_id = ? AND handle IS NOT NULL AND expires > ? AND session_id > ? AND session_id != ?
      GROUP BY session_id ORDER BY session_id LIMIT 101`, scope, identityId, Date.now(), cursor, excludedId).toArray().map(row => ({ sessionId: row.session_id, cookie: row.cookie }));
  }
  revoke(scope, handle) { return this.sql.exec('DELETE FROM bindings WHERE handle = ? AND scope = ? RETURNING handle', handle, scope).toArray().length === 1; }
}
