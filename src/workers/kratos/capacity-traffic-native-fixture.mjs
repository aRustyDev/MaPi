// Local test-only control origin. Browser requests use the real default entry.
import {DurableObject,WorkerEntrypoint} from 'cloudflare:workers';
import candidate,{PrivateBrowser,SessionStore} from './private-browser.mjs';
import {FixtureRegistry,FixtureOwner,FixtureBindings} from './prototype-scope-fixture.mjs';
export {PrivateBrowser,SessionStore,FixtureRegistry,FixtureOwner,FixtureBindings};
export class CapacityOwners extends DurableObject {
  constructor(ctx,env){super(ctx,env);ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS owners(org TEXT, db TEXT, identifier TEXT, identity_id TEXT, PRIMARY KEY(org,db,identifier))');}
  seed(org,db,identifier,id){this.ctx.storage.sql.exec('INSERT INTO owners VALUES (?,?,?,?)',org,db,identifier,id);}
  lookup(scope,identifier){const row=this.ctx.storage.sql.exec('SELECT identity_id FROM owners WHERE org=? AND db=? AND identifier=?',scope.orgId,scope.database,identifier).toArray()[0];return row?.identity_id??null;}
}
export class CapacityOwnerService extends WorkerEntrypoint {lookup(scope,identifier){return this.env.OWNERS.getByName('private').lookup(scope,identifier);}}
export default {async fetch(request,env){
  if(new URL(request.url).origin==='http://capacity-fixture.test' && new URL(request.url).pathname==='/seed' && request.method==='POST'){
    const {origin,project,org,database,email,id}=await request.json(), registry=env.REGISTRY.getByName('projects');
    await registry.reserve(origin,'owner');await env.NEXTGEN_APPLICATION.getByName('owner').prepare(project);await registry.activate(origin,'owner',project);
    await env.BINDINGS.getByName('private').seed([[project,org,origin,'owner',1]],[[org,database,'default',1]]);
    await env.OWNERS.getByName('private').seed(org,database,email,id);return new Response(null,{status:204});
  }
  return candidate.fetch(request,env);
}};
