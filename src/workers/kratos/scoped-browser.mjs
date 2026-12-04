import { BrowserAdapter } from './browser-adapter.mjs';
import { SessionAuthority } from './session-authority.mjs';
import { resolvePrototypeScope } from './prototype-scope.mjs';

const same = (a, b) => ['projectId', 'orgId', 'generation', 'origin', 'objectName', 'schemaId', 'schemaVersion', 'database'].every(k => a[k] === b[k]);
const unavailable = () => Response.json({ code: 'flow.unavailable', message: 'Sign-in could not be completed.' }, { status: 403, headers: {'cache-control':'no-store'} });

// One instance belongs to one serialized BrowserAdapter/DO. The lookup must be
// private and authoritative for the selected org database; its identifier must
// follow the exact normalization used by Kratos. Never expose this object or
// its scope argument as a public RPC. This is not a commit/revocation fence.
export class ScopedBrowser {
  constructor({ storage, service, baseURL, registry, bindings, owners, sessions, whoami }) {
    Object.assign(this, { registry, bindings, owners });
    this.admitted = null;
    const gatedWhoami = async (scope, cookie) => {
      const response = await whoami(scope, cookie);
      if (!response.ok) return response;
      const session = await response.clone().json();
      if (!this.admitted || !same(scope, this.admitted.scope) || session.identity?.id !== this.admitted.identityId) return new Response(null, {status:403});
      try {
        const current = await resolvePrototypeScope(new Request(scope.origin), registry, bindings);
        const owner = await owners.lookup(scope.orgId, scope.database, this.admitted.identifier);
        const afterOwner = await resolvePrototypeScope(new Request(scope.origin), registry, bindings);
        if (!same(scope, current) || !same(scope, afterOwner) || !owner || owner.orgId !== scope.orgId || owner.database !== scope.database || owner.identityId !== this.admitted.identityId) return new Response(null, {status:403});
      } catch { return new Response(null, {status:503}); }
      return response;
    };
    const authority = new SessionAuthority(sessions, gatedWhoami);
    this.adapter = new BrowserAdapter({storage, service, baseURL, authority,
      admit: async ({scope, identifier}) => {
        this.admitted = null;
        try {
          const before = await resolvePrototypeScope(new Request(scope.origin), registry, bindings);
          if (!same(scope, before)) return false;
          const owner = await owners.lookup(scope.orgId, scope.database, identifier);
          const after = await resolvePrototypeScope(new Request(scope.origin), registry, bindings);
          if (!same(scope, after) || !owner || owner.orgId !== scope.orgId || owner.database !== scope.database || typeof owner.identityId !== 'string' || !owner.identityId) return false;
          this.admitted = {scope, identifier, identityId:owner.identityId};
          return true;
        } catch { return false; }
      },
    });
  }
  async fetch(request) {
    let scope;
    try { scope = await resolvePrototypeScope(request, this.registry, this.bindings); }
    catch { return unavailable(); }
    return this.adapter.fetch(request, scope);
  }
}
