// Synthetic local driver only. Do not bind these test-only HTTP operations.
import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';
import { SessionAuthority, SessionStore } from './session-authority.mjs';
import { projectVerifiedSyntheticReceipt } from './race-case-register.mjs';
import { stageALane } from './stage-a-lanes.mjs';
export { SessionStore };
export { StageRaceInput, StageRacePin, StageRaceFixedInput, StageRaceFixedScope } from './race-stage-input.mjs';
const scope = stageALane('primary').scope;
const sessionId = '10000000-0000-0000-0000-000000000001';
const identityId = '20000000-0000-0000-0000-000000000001';
let handle, mode = 'active';
const session = () => ({active:true,id:sessionId,identity:{id:identityId,state:'active'},expires_at:new Date(Date.now()+60000).toISOString()});
export class Registry extends DurableObject {
  async invalidate() { this.invalid = true; }
  resolve(origin) { return {state:'active',origin,project_id:scope.projectId,object_name:scope.objectName,generation:this.invalid ? 2 : 1}; }
}
export class Bindings extends DurableObject {
  lookup(project) { return {project_id:project,origin:scope.origin,object_name:scope.objectName,generation:scope.generation,org_id:scope.orgId,database_id:scope.database,schema_id:scope.schemaId,schema_version:scope.schemaVersion}; }
}
export class InputAuth extends WorkerEntrypoint { authorize(proof, action) { return proof === 'synthetic-proof' && action === 'pin'; } }
export class KratosService extends WorkerEntrypoint {
  fetch(request) {
    if (new URL(request.url).pathname !== '/sessions/whoami' || request.headers.get('cookie') !== 'synthetic-cookie') return new Response(null,{status:400});
    if (mode === 'revoked') return new Response(null,{status:401});
    if (mode === 'outage') return new Response(null,{status:503});
    return Response.json(session());
  }
}
const makeAuthority = env => new SessionAuthority(env.SESSIONS, (_scope,cookie) => env.KRATOS.fetch(new Request('http://127.0.0.1:8788/sessions/whoami',{headers:{cookie}})));
export default {
  async fetch(request,env) {
    const {action,proof} = await request.json();
    if (action === 'setup') {
      const authority = makeAuthority(env);
      handle = await authority.consume(scope, await authority.issue(scope,'synthetic-cookie'));
      return Response.json({ok:true});
    }
    if (action === 'route') return Response.json({status:(await env.ROUTE.fetch('http://private.invalid/')).status});
    if (action === 'pin') return Response.json({ok:await env.PIN.pin(proof,handle)});
    if (action === 'bad-handle') return Response.json({ok:await env.PIN.pin(proof,'f'.repeat(64))});
    if (action === 'scope-change') { await env.REGISTRY.getByName('projects').invalidate(); return Response.json({ok:true}); }
    mode = action;
    const projection = await projectVerifiedSyntheticReceipt({input:env.INPUT,scopes:env.SCOPE,authority:makeAuthority(env)});
    return Response.json({present:!!projection, keys:projection ? Object.keys(projection).sort() : []});
  }
};
