import { BrowserAdapter } from './browser-adapter.mjs';
import { SessionAuthority } from './session-authority.mjs';
import { resolvePrototypeScope } from './prototype-scope.mjs';

export const sameScope = (a, b) => ['projectId', 'orgId', 'generation', 'origin', 'objectName', 'schemaId', 'schemaVersion', 'database'].every(k => a[k] === b[k]);
const unavailable = () => Response.json({ code: 'flow.unavailable', message: 'Sign-in could not be completed.' }, { status: 403, headers: {'cache-control':'no-store'} });

// Keep the lookup private and authoritative for the selected org database.
// It uses Kratos's identifier normalization.
export class ScopedBrowser {
  constructor({ storage, service, baseURL, registry, bindings, owners, sessions, whoami, parallelFlows }) {
    Object.assign(this, { registry, bindings });
    const authority = new SessionAuthority(sessions, whoami);
    this.adapter = new BrowserAdapter({storage, service, baseURL, parallelFlows, authority: {
      issue: (scope, cookie, decision) => {
        if (!decision || !sameScope(scope, decision.scope)) throw new Error('session admission changed');
        const granted = new SessionAuthority(sessions, async (scope, cookie) => {
          const response = await whoami(scope, cookie);
          if (!response.ok) return response;
          const session = await response.clone().json();
          if (session.identity?.id !== decision.admission.identityId) return new Response(null, {status:403});
          const current = await resolvePrototypeScope(new Request(scope.origin), registry, bindings);
          const owner = await owners.lookup(scope, decision.identifier);
          const afterOwner = await resolvePrototypeScope(new Request(scope.origin), registry, bindings);
          if (!sameScope(scope, current) || !sameScope(scope, afterOwner) || !owner || owner.orgId !== scope.orgId || owner.database !== scope.database || owner.identityId !== decision.admission.identityId) return new Response(null, {status:403});
          return response;
        });
        return granted.issue(scope, cookie, decision.admission);
      },
      consume: (scope, continuation) => authority.consume(scope, continuation),
    },
      admit: async ({scope, identifier}) => {
        try {
          const before = await resolvePrototypeScope(new Request(scope.origin), registry, bindings);
          if (!sameScope(scope, before)) return false;
          const owner = await owners.lookup(scope, identifier);
          if (!owner || owner.orgId !== scope.orgId || owner.database !== scope.database || typeof owner.identityId !== 'string' || !owner.identityId) return false;
          const admission = await authority.admitIdentity(scope, owner.identityId);
          const after = await resolvePrototypeScope(new Request(scope.origin), registry, bindings);
          if (!admission || !sameScope(scope, after)) return false;
          return {authorized:true, scope, identifier, admission};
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
