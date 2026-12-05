// Dedicated, authenticated service binding. This Worker has no public route.
import { readBoundedBody } from '../../../worker/request-body.js';
import { receiptCommand, receiptScope, tokenMatches } from './receipt-scope.mjs';

const noStore = { 'cache-control': 'no-store' };
const reply = status => new Response(null, { status, headers: noStore });

export default {
  async fetch(request, env) {
    const scope = receiptScope(env);
    const bearer = request.headers.get('authorization');
    if (!scope || new URL(request.url).pathname !== '/receipt-lifecycle' || request.method !== 'POST' ||
        env.MAPI_B3_OPERATOR_TOKEN === env.MAPI_B3_OWNER_TOKEN ||
        !bearer?.startsWith('Bearer ') || !tokenMatches(bearer.slice(7), env.MAPI_B3_OPERATOR_TOKEN)) return reply(404);

    let command;
    try {
      const body = await readBoundedBody(request, 512);
      if (body === null) return reply(400);
      command = receiptCommand(JSON.parse(new TextDecoder().decode(body)));
    } catch {
      return reply(400);
    }
    if (!command) return reply(400);

    try {
      const route = await env.PROJECT_REGISTRY.getByName('projects').resolve(scope.origin);
      if (!route || route.state !== 'active' || route.origin !== scope.origin || route.project_id !== scope.projectId) return reply(404);
      const owner = env.NEXTGEN_APPLICATION.getByName(route.object_name);
      const result = await owner.receiptLifecycle({
        origin: route.origin, projectId: route.project_id, objectName: route.object_name, generation: route.generation,
      }, env.MAPI_B3_OWNER_TOKEN, command, { actor: scope.actor, target: scope.target });
      return Response.json(result, { headers: noStore });
    } catch {
      // A restart may interrupt RPC. An independent restart-proof call decides
      // whether the requested isolate replacement occurred.
      return reply(503);
    }
  },
};
