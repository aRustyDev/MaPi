// Local-only test RPC: provisions the existing registry and binding fixtures.
import session from './browser-session-test-worker.mjs';
import { LogoutAuthority, LogoutStore } from './logout-authority.mjs';
import { kratosBrowserCleanup } from './logout-kratos.mjs';
import { FixtureRegistry, FixtureOwner, FixtureBindings } from './prototype-scope-fixture.mjs';
import { resolvePrototypeScope } from './prototype-scope.mjs';
export { LogoutStore, FixtureRegistry, FixtureOwner, FixtureBindings };
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/logout') {
      const {scope, handle} = await request.json();
      const service = {fetch: request => fetch(request)};
      const cleanup = kratosBrowserCleanup(service, env.KRATOS_ORIGINS[scope.database], service, env.KRATOS_ADMIN_ORIGINS[scope.database]);
      return Response.json(await new LogoutAuthority(env.SESSIONS, cleanup).logout(scope, handle));
    }
    if (url.pathname === '/intent-count') {
      const {scope} = await request.json();
      return Response.json(await env.SESSIONS.getByName(scope.projectId).intentCount());
    }
    if (url.pathname === '/rpc') return session.fetch(request, env);
    if (request.method !== 'POST' || url.origin !== 'http://browser-session.test') return new Response(null, { status: 404 });
    const data = await request.json();
    const registry = env.REGISTRY.getByName('projects'), bindings = env.BINDINGS.getByName('private');
    try {
      if (url.pathname === '/seed') {
        for (const row of data.projects) {
          await registry.reserve(row.origin, row.objectName);
          await env.NEXTGEN_APPLICATION.getByName(row.objectName).prepare(row.projectId);
          await registry.activate(row.origin, row.objectName, row.projectId);
        }
        await bindings.seed(data.projects.map(row => [row.projectId, row.orgId, row.origin, row.objectName, 1]), data.organizations);
        return Response.json({ ok: true });
      }
      if (url.pathname === '/bump') { await registry.bump(data.origin); return Response.json({ok:true}); }
      if (url.pathname === '/resolve') return Response.json(await resolvePrototypeScope(new Request(data.url), registry, bindings));
    } catch { return new Response(null, {status: 403}); }
    return new Response(null, {status: 404});
  },
};
