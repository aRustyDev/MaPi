import { readBoundedText } from '../../../worker/request-body.js';
import c3 from './c3-fixture-control.mjs';
import receipts from './receipt-control.mjs';
import { assertC3Scope, c3Scope } from './c3-fixture.mjs';
import { tokenMatches } from './receipt-scope.mjs';
import { storageCommands } from './integrated-storage.mjs';

const headers = { 'cache-control': 'no-store' };
const reply = status => new Response(null, { status, headers });

export default {
  async fetch(request, env) {
    const { pathname, search } = new URL(request.url);
    if (pathname === '/fixture') return c3.fetch(request, env);
    if (pathname === '/receipt-lifecycle' && !search) return receipts.fetch(request, env);
    const bearer = request.headers.get('authorization');
    if (pathname !== '/integrated-storage' || request.method !== 'POST' || search ||
        env.MAPI_INTEGRATED_STORAGE_ENABLED !== '1' || env.MAPI_C3_CONTROL_TOKEN === env.MAPI_C3_FIXTURE_TOKEN ||
        !bearer?.startsWith('Bearer ') || !tokenMatches(bearer.slice(7), env.MAPI_C3_CONTROL_TOKEN)) return reply(404);

    let body;
    try { body = JSON.parse(await readBoundedText(request, 256)); } catch { return reply(400); }
    if (!body || Object.keys(body).length !== 1 || !storageCommands.has(body.action)) return reply(400);
    const scope = c3Scope(env, 'alpha');
    if (!scope) return reply(404);
    try {
      const row = await env.PROJECT_REGISTRY.getByName('projects').resolve(scope.origin);
      if (row?.state !== 'active') return reply(404);
      const route = { origin: row.origin, projectId: row.project_id, objectName: row.object_name, generation: row.generation };
      assertC3Scope(env, route);
      const owner = env.NEXTGEN_APPLICATION.getByName(route.objectName);
      const result = await owner.integratedStorage(route, env.MAPI_C3_FIXTURE_TOKEN, body.action);
      return Response.json({ ...result, controlVersion: env.CF_VERSION_METADATA?.id }, { headers });
    } catch { return reply(503); }
  },
};
