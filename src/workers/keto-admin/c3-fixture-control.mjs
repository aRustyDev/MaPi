// Service-bound operator control. A request can select only a fixed action.
import { readBoundedText } from '../../../worker/request-body.js';
import { tokenMatches } from './receipt-scope.mjs';
import { c3Scope } from './c3-fixture.mjs';

const actions = new Set(['seed-alpha', 'seed-beta', 'earlier-policy', 'restore-policy', 'state', 'state-empty', 'point-denied', 'point-outage']);
const headers = { 'cache-control': 'no-store' };
const reply = status => new Response(null, { status, headers });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const token = request.headers.get('authorization');
    if (request.method !== 'POST' || url.pathname !== '/fixture' || url.search ||
        env.MAPI_C3_FIXTURE_TOKEN === env.MAPI_C3_CONTROL_TOKEN ||
        !token?.startsWith('Bearer ') || !tokenMatches(token.slice(7), env.MAPI_C3_CONTROL_TOKEN)) return reply(404);
    let action;
    try {
      const body = JSON.parse(await readBoundedText(request, 512));
      if (!body || Object.keys(body).length !== 1 || !actions.has(body.action)) return reply(400);
      action = body.action;
    } catch { return reply(400); }

    const lane = action === 'state-empty' ? 'empty' : action === 'seed-beta' ? 'beta' : 'alpha';
    const scope = c3Scope(env, lane);
    if (!scope) return reply(404);
    try {
      const row = await env.PROJECT_REGISTRY.getByName('projects').resolve(scope.origin);
      if (!row || row.state !== 'active' || row.origin !== scope.origin || row.project_id !== scope.projectId) return reply(404);
      const route = { origin: row.origin, projectId: row.project_id, objectName: row.object_name, generation: row.generation };
      const owner = env.NEXTGEN_APPLICATION.getByName(route.objectName);
      const ownerToken = env.MAPI_C3_FIXTURE_TOKEN;
      let result;
      switch (action) {
        case 'seed-alpha':
        case 'seed-beta':
          result = { members: await owner.c3SeedUsers(ownerToken, route, lane) };
          break;
        case 'earlier-policy':
          result = await owner.c3EarlierPolicy(ownerToken, route);
          break;
        case 'restore-policy':
          result = await owner.c3RestorePolicy(ownerToken, route);
          break;
        case 'state':
        case 'state-empty':
          result = { ...await owner.c3State(ownerToken, route, lane), controlVersion: env.CF_VERSION_METADATA?.id };
          break;
        default:
          result = await owner.c3Point(ownerToken, route, action);
      }
      return Response.json(result, { headers });
    } catch { return reply(503); }
  },
};
