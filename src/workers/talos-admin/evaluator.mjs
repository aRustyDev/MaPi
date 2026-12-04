import { WorkerEntrypoint } from 'cloudflare:workers';
import wasm from '../../../.mapi/keto-sqlite-do/reactor.wasm';
import { evaluateLifecycleGrant } from '../../experiments/keto-sqlite-do/owner-snapshot/lifecycle-policy.mjs';

export class KetoLifecycleEvaluator extends WorkerEntrypoint {
  async check(projection) {
    try {
      const scope = JSON.parse(this.env.MAPI_TALOS_ADMIN_PROJECTS ?? 'null');
      if (!Array.isArray(scope) || scope.length !== 2 || scope[0] === scope[1] ||
          scope.some(id => typeof id !== 'string' || !/^proj_[A-Za-z0-9_-]{1,128}$/.test(id)) ||
          !scope.includes(projection?.route?.projectId)) return { decision: 'unavailable' };
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(projection)));
      const allow = evaluateLifecycleGrant(wasm, projection);
      return { decision: allow ? 'allow' : 'deny', digest: new Uint8Array(digest).toHex() };
    } catch { return { decision: 'unavailable' }; }
  }
}

export default { fetch() { return new Response(null, { status: 404 }); } };
