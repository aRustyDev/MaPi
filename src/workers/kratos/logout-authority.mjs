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

// Retain the prototype class name and namespace for existing fixtures.
export class LogoutStore extends SessionStore {}
