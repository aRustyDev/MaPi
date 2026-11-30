import { WorkerEntrypoint } from "cloudflare:workers";

const idPattern = /^[A-Za-z0-9_-]{1,128}$/;

// Grant identities are supplied only by the private Hydra service.
export class HydraSessionAuthority extends WorkerEntrypoint {
  async verify(identity) {
    return this.#check(identity, null, false);
  }

  async administrativeJob(identity, jobId, list = false) {
    if (typeof jobId !== "string" || !/^[0-9a-f-]{36}$/.test(jobId) || typeof list !== "boolean") return false;
    return this.#check(identity, jobId, list);
  }

  // Only the synthetic staging recovery path can enumerate or close a whole
  // project's historical Hydra bindings. Production recovery remains disabled.
  async recoveryJob(projectId, recoveryId, issuer, epoch = null) {
    try {
      if(this.env.MAPI_LOCAL_TEST!=='1'||this.env.MAPI_HYDRA_RECOVERY_STAGING_ENABLED!=='1'||typeof projectId!=='string'||!idPattern.test(projectId)||typeof recoveryId!=='string'||!idPattern.test(recoveryId)||typeof issuer!=='string'||!this.env.MAPI_RELOCATION_CONTROL_TOKEN)return false;
      const url=new URL(issuer);if(url.protocol!=='https:'||url.username||url.password||url.pathname!==`/oauth/${projectId}`||url.search||url.hash)return false;
      const registry=this.env.PROJECT_REGISTRY.getByName('projects'),status=await registry.recoveryRestoreStatus(this.env.MAPI_RELOCATION_CONTROL_TOKEN,projectId,recoveryId),scope=await registry.recoveryScopeStatus(this.env.MAPI_RELOCATION_CONTROL_TOKEN,projectId,recoveryId);
      return !!status.journal&&status.journal.phase==='verified'&&status.recovery.origin===url.origin&&scope.recovery.recovery_id===recoveryId&&scope.recovery.epoch===status.recovery.epoch&&scope.recovery.object_id===status.recovery.object_id&&(epoch===null||epoch===status.recovery.epoch);
    } catch { return false; }
  }

  async clientWriterJob(projectId, issuer) {
    try {
      if(this.env.MAPI_LOCAL_TEST!=='1'||this.env.MAPI_HYDRA_WRITER_STAGING_ENABLED!=='1'||typeof projectId!=='string'||!idPattern.test(projectId)||typeof issuer!=='string')return false;
      const url=new URL(issuer);if(url.protocol!=='https:'||url.username||url.password||url.pathname!==`/oauth/${projectId}`||url.search||url.hash)return false;
      const route=await this.env.PROJECT_REGISTRY.getByName('projects').resolve(url.origin);return !!route&&route.state==='active'&&route.project_id===projectId&&route.origin===url.origin;
    } catch{return false;}
  }

  async #check(identity, jobId, list) {
    try {
      if (!identity || typeof identity.projectId !== "string" || typeof identity.userId !== "string" ||
          typeof identity.sessionId !== "string" || !idPattern.test(identity.projectId) ||
          !idPattern.test(identity.userId) || !idPattern.test(identity.sessionId) || typeof identity.issuer !== "string") return false;
      const issuer = new URL(identity.issuer);
      if (issuer.protocol !== "https:" || issuer.username || issuer.password ||
          issuer.pathname !== `/oauth/${identity.projectId}` || issuer.search || issuer.hash) return false;
      const route = await this.env.PROJECT_REGISTRY.getByName("projects").resolve(issuer.origin);
      if (!route || route.state !== "active" || route.project_id !== identity.projectId ||
          route.origin !== issuer.origin) return false;
      const ownerRoute = {
        projectId: route.project_id, origin: route.origin,
        objectName: route.object_name, generation: route.generation,
      };
      const owner = this.env.NEXTGEN_APPLICATION.getByName(route.object_name);
      return jobId ? await owner.hydraAdminIntent(identity, jobId, list, ownerRoute) === true :
        await owner.hydraSessionValid(identity, ownerRoute) === true;
    } catch {
      return false;
    }
  }
}
