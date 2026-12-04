import { SessionStore } from './session-authority.mjs';

const validScope = s => s && ['projectId', 'orgId', 'origin'].every(k => typeof s[k] === 'string' && s[k].length > 0) && Number.isSafeInteger(s.generation) && s.generation > 0;
const scopeKey = s => JSON.stringify([s.projectId, s.orgId, s.generation, s.origin]);
const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))), b => b.toString(16).padStart(2, '0')).join('');

// Internal-only. Scope and upstream selection come from trusted routing.
export class LogoutAuthority {
  constructor(namespace, cleanup) { this.namespace = namespace; this.cleanup = cleanup; }
  async logout(scope, handle) {
    if (!validScope(scope) || typeof handle !== 'string' || !/^[0-9a-f]{64}$/.test(handle)) return { status: 'unauthenticated' };
    const store = this.namespace.get(this.namespace.idFromName(scope.projectId));
    const key = scopeKey(scope), hashed = await digest(handle);
    let intent;
    try { intent = await store.beginLogout(key, hashed); } catch { return { status: 'unavailable' }; }
    if (!intent) return { status: 'unauthenticated' };
    if (intent.complete) return { status: 'complete' };
    try {
      if (!await this.cleanup(scope, intent.cookie, intent.sessionId)) return await this.status(store, key, hashed);
      await store.completeLogout(key, hashed);
      return { status: 'complete' };
    } catch { return await this.status(store, key, hashed); }
  }
  async status(store, key, hashed) {
    try { return { status: await store.logoutComplete(key, hashed) ? 'complete' : 'pending' }; }
    catch { return { status: 'unavailable' }; }
  }
}

// Separate prototype class: no public fetch endpoint and no production migration.
export class LogoutStore extends SessionStore {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql.exec('CREATE TABLE IF NOT EXISTS logout_intents (scope TEXT NOT NULL, handle TEXT NOT NULL, cookie TEXT, session_id TEXT NOT NULL, complete INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(scope, handle))');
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
}
