// Local-only test RPC: provisions the existing registry and binding fixtures.
import { DurableObject } from 'cloudflare:workers';
import session from './browser-session-test-worker.mjs';
import { LogoutAuthority, LogoutStore } from './logout-authority.mjs';
import { kratosBrowserCleanup } from './logout-kratos.mjs';
import { FixtureRegistry, FixtureOwner, FixtureBindings } from './prototype-scope-fixture.mjs';
import { resolvePrototypeScope } from './prototype-scope.mjs';
export { LogoutStore, FixtureRegistry, FixtureOwner, FixtureBindings };
// Synthetic fixture ownership. This test-only RPC is not a production API.
export class FixtureIdentityOwners extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS owners (org TEXT NOT NULL, database_id TEXT NOT NULL, identifier TEXT NOT NULL, identity_id TEXT NOT NULL, PRIMARY KEY(org,database_id,identifier))');
  }
  seed(rows) { for (const row of rows) this.ctx.storage.sql.exec('INSERT INTO owners VALUES (?, ?, ?, ?)', ...row); }
  lookup(org, database, identifier) { return this.ctx.storage.sql.exec('SELECT identity_id FROM owners WHERE org=? AND database_id=? AND identifier=?', org, database, identifier).toArray()[0] ?? null; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // This internal-only GET is reachable solely through the fixture dispatch.
    const identityList = /^\/identities\/([0-9a-f-]+)\/sessions$/.exec(url.pathname);
    if (request.method === 'GET' && url.origin === 'http://browser-session.test' && identityList) {
      try {
        const scope = await resolvePrototypeScope(new Request(request.headers.get('x-fixture-origin')), env.REGISTRY.getByName('projects'), env.BINDINGS.getByName('private'));
        const options = {};
        if (url.searchParams.has('limit')) options.limit = Number(url.searchParams.get('limit'));
        if (url.searchParams.has('cursor')) options.cursor = url.searchParams.get('cursor');
        const result = await session.fetch(new Request('http://browser-session.test/rpc', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({operation:'listIdentity', scope, value:identityList[1], options})}), env);
        if (!result.ok) return new Response(null,{status:503});
        const value = (await result.json()).value;
        return Response.json(value, {status:value.status === 'ok' ? 200 : value.status === 'invalid' ? 400 : 503, headers:{'cache-control':'no-store'}});
      } catch { return new Response(null,{status:403}); }
    }
    if (request.method !== 'POST' || url.origin !== 'http://browser-session.test') return new Response(null, { status: 404 });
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
      if (url.pathname === '/seed-owners') {
        await env.OWNERS.getByName('private').seed(data.rows);
        return Response.json({ok:true});
      }
      if (url.pathname === '/admit') {
        const scope = await resolvePrototypeScope(new Request(data.origin), registry, bindings);
        if (!['projectId','orgId','database','generation','origin','objectName','schemaId','schemaVersion'].every(key => data.scope?.[key] === scope[key])) return Response.json({allowed:false});
        const owner = await env.OWNERS.getByName('private').lookup(scope.orgId, scope.database, data.identifier);
        if (!owner) return Response.json({allowed:false});
        const admin = env.KRATOS_ADMIN_ORIGINS[scope.database];
        if (!admin) return Response.json({allowed:false});
        const response = await fetch(admin + '/identities/' + encodeURIComponent(owner.identity_id));
        if (!response.ok) return Response.json({allowed:false});
        const identity = await response.json();
        const current = await resolvePrototypeScope(new Request(data.origin), registry, bindings);
        const unchanged = ['projectId','orgId','database','generation','origin','objectName','schemaId','schemaVersion'].every(key => current[key] === scope[key]);
        return Response.json({allowed: unchanged && identity.id === owner.identity_id && identity.state === 'active' && identity.schema_id === scope.schemaId && identity.traits?.email === data.identifier, identityId:owner.identity_id});
      }
      if (url.pathname === '/bump') { await registry.bump(data.origin); return Response.json({ok:true}); }
      if (url.pathname === '/resolve') return Response.json(await resolvePrototypeScope(new Request(data.url), registry, bindings));
    } catch { return new Response(null, {status: 403}); }
    return new Response(null, {status: 404});
  },
};
