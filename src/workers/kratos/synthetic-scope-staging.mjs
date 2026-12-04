// Isolated synthetic staging registry. No HTTP management API or public route.
import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';
import { ProjectRegistry } from '../../../worker/registry.js';
import { PrototypeScopeBindings } from './prototype-scope.mjs';
export { ProjectRegistry };
const S = Object.freeze({origin:'https://localhost:18476', projectId:'proj_mapi_synthetic_143', objectName:'mapi-synthetic-143', orgId:'org-mapi-synthetic-143', database:'kratos-staging-synthetic-143', schemaId:'default', schemaVersion:1, generation:1});
function matches(value) { return value?.projectId === S.projectId && value.origin === S.origin && value.objectName === S.objectName && value.generation === S.generation; }
export class SyntheticProjectOwner extends DurableObject {
  provisioningAttestation(origin, objectName, generation) {
    const value={projectId:S.projectId,origin,objectName,generation};
    if (!matches(value) || this.ctx.id.toString() !== this.env.NEXTGEN_APPLICATION.idFromName(S.objectName).toString()) throw Error('invalid synthetic owner');
    return {...value,objectId:this.ctx.id.toString()};
  }
  activateProvisioning(value) { if (!matches(value)) throw Error('invalid synthetic owner'); }
}
export class SyntheticScopeBindings extends PrototypeScopeBindings {
  initialize() {
    this.ctx.storage.transactionSync(() => {
      const sql=this.ctx.storage.sql;
      sql.exec('INSERT OR IGNORE INTO scope_organizations VALUES (?, ?, ?, ?)',S.orgId,S.database,S.schemaId,S.schemaVersion);
      sql.exec('INSERT OR IGNORE INTO scope_projects VALUES (?, ?, ?, ?, ?)',S.projectId,S.orgId,S.origin,S.objectName,S.generation);
      const row=this.lookup(S.projectId);
      if (!row || row.org_id!==S.orgId || row.database_id!==S.database || row.origin!==S.origin || row.object_name!==S.objectName || row.generation!==S.generation || row.schema_id!==S.schemaId || row.schema_version!==S.schemaVersion) throw Error('synthetic scope conflict');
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
    const registry=this.env.REGISTRY.getByName('projects'), bindings=this.env.BINDINGS.getByName('private');
    const before=await registry.reserve(S.origin,S.objectName);
    if (before.object_name!==S.objectName || before.generation!==S.generation || (before.project_id && before.project_id!==S.projectId)) throw Error('synthetic route conflict');
    await bindings.initialize();
    const route=await registry.activate(S.origin,S.objectName,S.projectId);
    if (!matches({origin:route.origin,projectId:route.project_id,objectName:route.object_name,generation:route.generation}) || route.state!=='active') throw Error('synthetic route unavailable');
    return {ok:true};
  }
}
export default { fetch() { return new Response(null,{status:404}); } };
