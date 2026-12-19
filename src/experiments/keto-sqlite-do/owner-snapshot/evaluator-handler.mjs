// Common private service-binding protocol. The owner captures and rechecks
// current authority. A response from this worker is only a detached decision.
import { listPolicyDigest } from './keto-policy.mjs';
import { readBoundedBody } from '../../../../worker/request-body.js';

const encoder = new TextEncoder();

export function createEvaluator(evaluateSnapshot) {
  return {
    async fetch(request) {
      try {
        if (new URL(request.url).pathname !== '/check') return new Response(null, { status: 404 });
        if (request.method !== 'POST') return new Response(null, { status: 405 });
        const bytes = await readBoundedBody(request, 70 * 1024);
        if (bytes === null) throw Error('oversize');
        const body = JSON.parse(new TextDecoder().decode(bytes));
        if (Object.keys(body).length !== 3 || typeof body.nonce !== 'string' ||
            !/^[0-9a-f-]{36}$/.test(body.nonce) || !body.binding || typeof body.snapshot !== 'string') {
          throw Error('invalid request');
        }
        const input = JSON.stringify({ nonce: body.nonce, binding: body.binding, snapshot: body.snapshot });
        const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(input))).toHex();
        const snapshot = JSON.parse(body.snapshot);
        const { action, policyDigest, principal, principalType, project, route } = body.binding;
        if (snapshot.principal !== principal || JSON.stringify(snapshot.route) !== JSON.stringify(route) ||
            snapshot.route.projectId !== project || principalType !== 'user' || !['create', 'delete', 'list'].includes(action)) {
          throw Error('binding mismatch');
        }
        // Preserve the C1 wire shape while C2 owners require their policy pin.
        const pinnedList = action === 'list' && policyDigest !== undefined;
        if (action === 'list' && (snapshot.policyDigest !== policyDigest ||
            (pinnedList ? policyDigest !== await listPolicyDigest() : snapshot.adminRevision !== undefined))) {
          throw Error('list policy mismatch');
        }
        const allowed = evaluateSnapshot(body.snapshot, action);
        return Response.json(pinnedList ? { digest, allowed, policyDigest } : { digest, allowed });
      } catch {
        return new Response(null, { status: 503 });
      }
    },
  };
}
