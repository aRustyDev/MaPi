import { readBoundedText } from '../../../worker/request-body.js';
import { c3Scope, c3UserId } from './c3-fixture.mjs';

const unavailable = () => new Response(null, { status: 503 });

export async function c3Evaluate(request, env) {
  const url = new URL(request.url);
  if (url.hostname !== 'keto-evaluator.internal' || url.search) return new Response(null, { status: 404 });
  if (url.pathname === '/c3-ready' && request.method === 'GET' && env.CF_VERSION_METADATA?.id) {
    return Response.json({ version: env.CF_VERSION_METADATA.id });
  }
  if (url.pathname !== '/check' || request.method !== 'POST') return new Response(null, { status: 404 });
  const scope = c3Scope(env, 'alpha');
  const viewer = env.MAPI_C3_OUTAGE_USER;
  if (env.MAPI_C3_FAILURE_ENABLED === '1' && scope && c3UserId.test(viewer ?? '')) {
    try {
      const { binding } = JSON.parse(await readBoundedText(request.clone(), 70 * 1024));
      if (binding?.project === scope.projectId && binding.route?.projectId === scope.projectId &&
          binding.route.origin === scope.origin && binding.action === 'list' &&
          binding.principalType === 'user' && binding.principal === viewer) {
        console.log(JSON.stringify({ event: 'mapi.c3.evaluator.unavailable', version: env.CF_VERSION_METADATA?.id }));
        return unavailable();
      }
    } catch {
      // Preserve the ordinary evaluator's handling of requests outside the fixture.
    }
  }
  return env.EVALUATOR.fetch(request);
}

export default { fetch: c3Evaluate };
