import { BrowserAdapter } from './browser-adapter.mjs';
import { SessionAuthority } from './session-authority.mjs';
import { resolvePrototypeScope } from './prototype-scope.mjs';

export const sameScope = (a, b) => ['projectId', 'orgId', 'generation', 'origin', 'objectName', 'schemaId', 'schemaVersion', 'database'].every(k => a[k] === b[k]);
const unavailable = () => Response.json({ code: 'flow.unavailable', message: 'Sign-in could not be completed.' }, { status: 403, headers: {'cache-control':'no-store'} });

// One instance belongs to one serialized BrowserAdapter/DO. The lookup must be
// private and authoritative for the selected org database, using the
// identifier normalization from Kratos. Keep this adapter and its scope private.
export class ScopedBrowser {
  constructor({ storage, service, baseURL, registry, bindings, owners, sessions, whoami }) {
    Object.assign(this, { registry, bindings, owners });
    this.admitted = null;
    const gatedWhoami = async (scope, cookie) => {
      const response = await whoami(scope, cookie);
      if (!response.ok) return response;
      const session = await response.clone().json();
      if (!this.admitted || !sameScope(scope, this.admitted.scope) || session.identity?.id !== this.admitted.identityId) return new Response(null, {status:403});
      try {
        const current = await resolvePrototypeScope(new Request(scope.origin), registry, bindings);
        const owner = await owners.lookup(scope.orgId, scope.database, this.admitted.identifier);
        const afterOwner = await resolvePrototypeScope(new Request(scope.origin), registry, bindings);
        if (!sameScope(scope, current) || !sameScope(scope, afterOwner) || !owner || owner.orgId !== scope.orgId || owner.database !== scope.database || owner.identityId !== this.admitted.identityId) return new Response(null, {status:403});
      } catch { return new Response(null, {status:503}); }
      return response;
    };
    const authority = new SessionAuthority(sessions, gatedWhoami);
    this.adapter = new BrowserAdapter({storage, service, baseURL, authority: {
      issue: (scope, cookie) => authority.issue(scope, cookie, this.admitted?.admission ?? null),
      consume: (scope, continuation) => authority.consume(scope, continuation),
    },
      admit: async ({scope, identifier}) => {
        this.admitted = null;
        try {
          const before = await resolvePrototypeScope(new Request(scope.origin), registry, bindings);
          if (!sameScope(scope, before)) return false;
          const owner = await owners.lookup(scope.orgId, scope.database, identifier);
          if (!owner || owner.orgId !== scope.orgId || owner.database !== scope.database || typeof owner.identityId !== 'string' || !owner.identityId) return false;
          const admission = await authority.admitIdentity(scope, owner.identityId);
          const after = await resolvePrototypeScope(new Request(scope.origin), registry, bindings);
          if (!admission || !sameScope(scope, after)) return false;
          this.admitted = {scope, identifier, admission, identityId:owner.identityId};
          return true;
        } catch { return false; }
      },
    });
  }
  async fetch(request, expectedScope) {
    let scope;
    try { scope = await resolvePrototypeScope(request, this.registry, this.bindings); }
    catch { return unavailable(); }
    if (expectedScope && !sameScope(scope, expectedScope)) return unavailable();
    return this.adapter.fetch(request, scope);
  }
}
