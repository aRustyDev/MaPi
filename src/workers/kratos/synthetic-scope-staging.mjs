// Isolated synthetic staging registry. No HTTP management API or public route.
import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';
import { ProjectRegistry } from '../../../worker/registry.js';
import { PrototypeScopeBindings } from './prototype-scope.mjs';
import { stageALane } from './stage-a-lanes.mjs';
export { ProjectRegistry };

const laneScope = env => stageALane(env.SYNTHETIC_STAGE_LANE).scope;
function matches(value, scope) { return value?.projectId === scope.projectId && value.origin === scope.origin && value.objectName === scope.objectName && value.generation === scope.generation; }
export class SyntheticProjectOwner extends DurableObject {
  provisioningAttestation(origin, objectName, generation) {
    const scope = laneScope(this.env);
    const value={projectId:scope.projectId,origin,objectName,generation};
    if (!matches(value, scope) || this.ctx.id.toString() !== this.env.NEXTGEN_APPLICATION.idFromName(scope.objectName).toString()) throw Error('invalid synthetic owner');
    return {...value,objectId:this.ctx.id.toString()};
  }
  activateProvisioning(value) { if (!matches(value, laneScope(this.env))) throw Error('invalid synthetic owner'); }
}
export class SyntheticScopeBindings extends PrototypeScopeBindings {
  initialize() {
    const scope = laneScope(this.env);
    this.ctx.storage.transactionSync(() => {
      const sql=this.ctx.storage.sql;
      sql.exec('INSERT OR IGNORE INTO scope_organizations VALUES (?, ?, ?, ?)',scope.orgId,scope.database,scope.schemaId,scope.schemaVersion);
      sql.exec('INSERT OR IGNORE INTO scope_projects VALUES (?, ?, ?, ?, ?)',scope.projectId,scope.orgId,scope.origin,scope.objectName,scope.generation);
      const row=this.lookup(scope.projectId);
      if (!row || row.org_id!==scope.orgId || row.database_id!==scope.database || row.origin!==scope.origin || row.object_name!==scope.objectName || row.generation!==scope.generation || row.schema_id!==scope.schemaId || row.schema_version!==scope.schemaVersion) throw Error('synthetic scope conflict');
    });
  }
}
async function authorized(expected, supplied) {
  if (typeof expected!=='string' || expected.length<32 || typeof supplied!=='string' || supplied.length<32 || supplied.length>512) return false;
  const enc=new TextEncoder();
  const [a,b]=await Promise.all([crypto.subtle.digest('SHA-256',enc.encode(expected)),crypto.subtle.digest('SHA-256',enc.encode(supplied))]);
  const x=new Uint8Array(a),y=new Uint8Array(b);let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0;
}
export class SyntheticBootstrap extends WorkerEntrypoint {
  async initialize(token) {
    if (!await authorized(this.env.SYNTHETIC_BOOTSTRAP_TOKEN,token)) throw Error('unauthorized');
    const scope = laneScope(this.env);
    const registry=this.env.REGISTRY.getByName('projects'), bindings=this.env.BINDINGS.getByName('private');
    const before=await registry.reserve(scope.origin,scope.objectName);
    if (before.object_name!==scope.objectName || before.generation!==scope.generation || (before.project_id && before.project_id!==scope.projectId)) throw Error('synthetic route conflict');
    await bindings.initialize();
    const route=await registry.activate(scope.origin,scope.objectName,scope.projectId);
    if (!matches({origin:route.origin,projectId:route.project_id,objectName:route.object_name,generation:route.generation}, scope) || route.state!=='active') throw Error('synthetic route unavailable');
    return {ok:true};
  }
}
export default { fetch() { return new Response(null,{status:404}); } };
