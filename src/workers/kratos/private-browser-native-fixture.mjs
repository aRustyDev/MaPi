// Loopback-only fixture: the default export delegates unmodified browser
// requests to the real private entry point. The control origin is never exposed
// by the HTTPS browser server.
import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';
import candidate, { PrivateBrowser, SessionStore } from './private-browser.mjs';
import { FixtureRegistry, FixtureOwner, FixtureBindings } from './prototype-scope-fixture.mjs';
export { PrivateBrowser, SessionStore, FixtureRegistry, FixtureOwner, FixtureBindings };
export class NativeFixtureOwners extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS owners(org TEXT, db TEXT, identifier TEXT, identity_id TEXT, PRIMARY KEY(org,db,identifier))'); }
  seed(org, db, identifier, identityId) { this.ctx.storage.sql.exec('INSERT INTO owners VALUES (?, ?, ?, ?)', org, db, identifier, identityId); }
  lookup(org, db, identifier) {
    const row = this.ctx.storage.sql.exec('SELECT identity_id FROM owners WHERE org=? AND db=? AND identifier=?', org, db, identifier).toArray()[0];
    return row ? {orgId:org, database:db, identityId:row.identity_id} : null;
  }
}
export class NativeFixtureOwnerService extends WorkerEntrypoint {
  async lookup(scope, identifier) { return (await this.env.OWNERS.getByName('private').lookup(scope.orgId, scope.database, identifier))?.identityId ?? null; }
}
export default { async fetch(request, env) {
  const url = new URL(request.url);
  if (url.origin === 'http://private-browser-fixture.test' && url.pathname === '/seed' && request.method === 'POST') {
    const {origin, identityId, otherIdentityId} = await request.json();
    const registry = env.REGISTRY.getByName('projects');
    await registry.reserve(origin, 'fixture-owner');
    await env.NEXTGEN_APPLICATION.getByName('fixture-owner').prepare('proj_fixture');
    await registry.activate(origin, 'fixture-owner', 'proj_fixture');
    await env.BINDINGS.getByName('private').seed([['proj_fixture','org-fixture',origin,'fixture-owner',1]], [['org-fixture','db-fixture','default',1]]);
    await env.OWNERS.getByName('private').seed('org-fixture','db-fixture','member@example.invalid',identityId);
    if (otherIdentityId) await env.OWNERS.getByName('private').seed('org-fixture','db-fixture','other@example.invalid',otherIdentityId);
    return new Response(null,{status:204});
  }
  return candidate.fetch(request, env);
} };
