import { NextgenApplication as Phase1Owner } from '../../../worker/phase1-owner.js';
import { withOwnerFence } from '../../../worker/owner-fence.js';
import { completeLifecycleIntent, pendingLifecycleIntent, prepareLifecycleIntent, prepareLifecycleStorage } from '../../../worker/talos-admin-intents.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const issueRequestId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const projectId = /^proj_[A-Za-z0-9_-]{1,128}$/;
const personId = /^user_[A-Za-z0-9_-]{1,128}$/;
const keyId = '[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}';
const issuePath = '/v2alpha1/admin/issuedApiKeys';
const keyPath = new RegExp(`^${issuePath}/${keyId}:(rotate|revoke|rotationReceipt)$`);
const actions = new Set(['issue', 'rotate', 'revoke', 'rotationReceipt']);
const unavailable = { status: 503 };
const denied = { status: 403 };

function equalToken(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string' || !left || left.length !== right.length || left.length > 512) return false;
  const lhs = encoder.encode(left), rhs = encoder.encode(right);
  return lhs.length === rhs.length && crypto.subtle.timingSafeEqual(lhs, rhs);
}

function actionFor(request, route) {
  if (!request || Object.keys(request).length !== 4 || !['project','method','url','body'].every(key => Object.hasOwn(request, key))) return null;
  const action = request?.url === issuePath ? 'issue' : keyPath.exec(request?.url)?.[1];
  if (!action || request.project !== route.projectId || request.method !== (action === 'rotationReceipt' ? 'GET' : 'POST') ||
      typeof request.body !== 'string' || request.body.length > 22_000 || (action === 'rotationReceipt' && request.body !== '')) return null;
  if (action === 'issue') {
    try {
      const id = JSON.parse(decoder.decode(Uint8Array.fromBase64(request.body)))?.request_id;
      if (typeof id !== 'string' || !issueRequestId.test(id)) return null;
    } catch { return null; }
  }
  return action;
}

export class NextgenApplication extends Phase1Owner {
  #routeAllowed(route) {
    if (this.env.MAPI_TALOS_ADMIN_FENCE !== '1' || this.env.MAPI_RELOCATION_ENABLED === '1' ||
        this.env.MAPI_RECOVERY_INVALIDATION_ENABLED === '1' || this.env.MAPI_MAINTENANCE === '1' ||
        this.env.MAPI_RELOCATION_CONTROL_TOKEN || this.env.MAPI_SCHEMA_MIGRATION_TOKEN ||
        route?.generation !== 1) return false;
    const scopes = JSON.parse(this.env.MAPI_TALOS_ADMIN_PROJECTS ?? 'null');
    if (!Array.isArray(scopes) || scopes.length !== 2 || scopes[0] === scopes[1] ||
        scopes.some(id => typeof id !== 'string' || !projectId.test(id)) || !scopes.includes(route.projectId)) return false;
    const fence = this.ctx.storage.sql.exec('SELECT move_id FROM mapi_owner_fence WHERE singleton = 1').toArray()[0];
    return fence?.move_id === null;
  }

  #sessionForLifecycle(route, cookie, csrf, action) {
    if (typeof cookie !== 'string' || !/^__Host-zitadel_session=[^\s;,]{1,8192}$/.test(cookie)) return null;
    const session = super.session(cookie, 'read', '', route);
    if (typeof session?.then === 'function' || session?.status >= 500) throw Error('Session unavailable');
    if (session?.status !== 200 || session.data?.project_id !== route.projectId || !personId.test(session.data?.user_id ?? '')) return null;
    if (action !== 'rotationReceipt') {
      const proof = super.session(cookie, 'csrf', '', route);
      if (typeof proof?.then === 'function' || proof?.status >= 500) throw Error('Session unavailable');
      if (proof?.status !== 200 || !equalToken(csrf, proof.data?.csrf_token)) return null;
    }
    const principalId = session.data.user_id;
    const grants = this.ctx.storage.sql.exec(`SELECT project_id AS projectId, principal_id AS principal, action,
      revoked_at AS revokedAt FROM mapi_trusted_lifecycle_grants WHERE project_id = ? AND principal_id = ? AND action = ?`,
    route.projectId, principalId, action).toArray();
    return { principalId, sessionExpiresAt: Date.parse(session.data.expires_at),
      projection: { route, principal: principalId, action, grants } };
  }

  async talosLifecycle(route, request, cookie, csrf) {
    try {
      if (!this.#routeAllowed(route) || !this.env.TALOS_ADMIN_PROJECTS || !this.env.MAPI_TALOS_KETO_LIFECYCLE) return unavailable;
      const action = actionFor(request, route);
      if (!action) return denied;
      const hash = await crypto.subtle.digest('SHA-256', encoder.encode(JSON.stringify([request.project, request.method, request.url, request.body])));
      if (!this.#routeAllowed(route)) return unavailable;
      const captured = withOwnerFence(this.ctx.storage, route, () => this.#sessionForLifecycle(route, cookie, csrf, action));
      if (!captured) return denied;
      const serialized = JSON.stringify(captured.projection);
      const digest = await crypto.subtle.digest('SHA-256', encoder.encode(serialized));
      const evaluated = await this.env.MAPI_TALOS_KETO_LIFECYCLE.check(captured.projection);
      if (evaluated?.digest !== new Uint8Array(digest).toHex()) return unavailable;
      if (evaluated.decision === 'deny') return denied;
      if (evaluated.decision !== 'allow' || !this.#routeAllowed(route)) return unavailable;
      const prepared = prepareLifecycleIntent(this.ctx.storage, route, action, new Uint8Array(hash).toHex(), () => {
        const current = this.#sessionForLifecycle(route, cookie, csrf, action);
        // Use the detached Keto decision only while its inputs and the native
        // session still match inside the owner's prepare transaction.
        if (!current || current.sessionExpiresAt !== captured.sessionExpiresAt ||
            JSON.stringify(current.projection) !== serialized) return null;
        return current;
      });
      if (prepared.state !== 'prepared') return prepared.state === 'denied' ? denied : unavailable;
      const { intent } = prepared;
      // Do not let Talos see an intent until the owner's barrier is durable.
      await this.ctx.storage.sync();
      const terminal = await this.env.TALOS_ADMIN_PROJECTS.getByName(route.projectId).commitPreparedLifecycle(intent, request);
      if (!completeLifecycleIntent(this.ctx.storage, route, intent, terminal)) return unavailable;
      return terminal.response ?? unavailable;
    } catch { return unavailable; }
  }

  async reconcileTalosLifecycle(route, token) {
    try {
      if (!equalToken(token, this.env.MAPI_TALOS_ADMIN_CONTROL_TOKEN) || !this.#routeAllowed(route)) return false;
      const intent = withOwnerFence(this.ctx.storage, route, () => pendingLifecycleIntent(this.ctx.storage.sql));
      if (!intent) return true;
      const terminal = await this.env.TALOS_ADMIN_PROJECTS.getByName(route.projectId).resolvePreparedLifecycle(intent);
      return completeLifecycleIntent(this.ctx.storage, route, intent, terminal);
    } catch { return false; }
  }

  setTalosLifecycleGrant(route, token, principal, action, allowed) {
    try {
      if (!equalToken(token, this.env.MAPI_TALOS_ADMIN_CONTROL_TOKEN) || !this.#routeAllowed(route) ||
          typeof principal !== 'string' || !personId.test(principal) || !actions.has(action) || typeof allowed !== 'boolean') return false;
      return withOwnerFence(this.ctx.storage, route, () => {
        const sql = this.ctx.storage.sql;
        prepareLifecycleStorage(sql);
        if (pendingLifecycleIntent(sql)) return false;
        sql.exec(`CREATE TABLE IF NOT EXISTS mapi_trusted_lifecycle_grants (
          project_id TEXT NOT NULL, principal_id TEXT NOT NULL, action TEXT NOT NULL, revoked_at INTEGER,
          PRIMARY KEY (project_id, principal_id, action)
        ) WITHOUT ROWID`);
        sql.exec(`INSERT INTO mapi_trusted_lifecycle_grants VALUES (?, ?, ?, ?)
          ON CONFLICT (project_id, principal_id, action) DO UPDATE SET revoked_at = excluded.revoked_at`,
        route.projectId, principal, action, allowed ? null : Date.now());
        return true;
      });
    } catch { return false; }
  }
}
