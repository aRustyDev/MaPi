import { DurableObject } from 'cloudflare:workers';
import { canonicalOrigin } from './registry.js';
import { recoveryBookmarkDigest } from './recovery-restore.js';

function authorize(env, secret) {
  const token=env.MAPI_RELOCATION_CONTROL_TOKEN;
  if (env.MAPI_RECOVERY_EXECUTOR_PREPARE_ENABLED!=='1' || env.MAPI_RELOCATION_ENABLED!=='1' ||
      typeof token!=='string' || !token || typeof secret!=='string' || secret.length!==token.length) throw Error('Recovery executor denied');
  let difference=0; for(let i=0;i<token.length;i++) difference|=secret.charCodeAt(i)^token.charCodeAt(i);
  if(difference) throw Error('Recovery executor denied');
}
const identity=/^[A-Za-z0-9_-]{1,128}$/;

// Preparation only. The independently administered authority must lock the
// complete consumer inventory, verify backup and verify drain of older writers.
// The authority must keep its locks and writer drain in force until explicit
// release; expiry limits proof freshness and does not release those locks.
// A response is not evidence that restore or reopen are complete. The restore
// executor below is limited to synthetic staging and never reopens a route.
export class RecoveryCoordinator extends DurableObject {
  async prepare(secret, origin, projectId, recoveryId, epoch, backupDigest) {
    authorize(this.env,secret);
    if (typeof projectId!=='string' || typeof recoveryId!=='string' || typeof epoch!=='string' ||
        !identity.test(projectId) || !identity.test(recoveryId) || !identity.test(epoch) || epoch==='0' || typeof backupDigest!=='string' || !/^[a-f0-9]{64}$/.test(backupDigest)) throw Error('Invalid recovery executor identity');
    origin=canonicalOrigin(origin);
    const registry=this.env.PROJECT_REGISTRY.getByName('projects'), namespace=this.env.NEXTGEN_APPLICATION;
    const route=await registry.resolve(origin);
    if (!route || !['active','recovering'].includes(route.state) || route.project_id!==projectId ||
        !Number.isSafeInteger(route.generation) || route.generation<1 || !route.object_name) throw Error('Recovery route unavailable');
    const existing=await registry.recoveryStatus(secret,projectId);
    if (existing && (existing.recovery_id!==recoveryId || existing.epoch!==epoch || existing.origin!==origin || existing.object_name!==route.object_name || existing.generation!==route.generation)) throw Error('Conflicting recovery');
    const objectId=namespace.idFromName(route.object_name).toString(), nonce=crypto.randomUUID();
    if (!this.env.RECOVERY_PRECONDITION_AUTHORITY || typeof this.env.RECOVERY_PRECONDITION_AUTHORITY.verifyPreparation!=='function') throw Error('Independent recovery precondition authority unavailable');
    const request={version:1,nonce,projectId,recoveryId,epoch,origin,objectId,generation:route.generation,backupDigest};
    const proof=await this.env.RECOVERY_PRECONDITION_AUTHORITY.verifyPreparation(request);
    const now=Date.now();
    if (!proof || Object.keys(request).some(key=>proof[key]!==request[key]) || proof.writersDrained!==true || proof.inventoryLocked!==true || proof.backupVerified!==true ||
        !Number.isSafeInteger(now) || !Number.isSafeInteger(proof.expiresAt) || proof.expiresAt<=now || proof.expiresAt-now>30000) throw Error('Recovery preparation preconditions not verified');
    const current=await registry.resolve(origin);
    if (!current || current.state!==route.state || current.project_id!==projectId || current.object_name!==route.object_name || current.generation!==route.generation || Date.now()>=proof.expiresAt) throw Error('Recovery route changed during precondition verification');
    const recovery=await registry.beginProjectRecovery(secret,origin,projectId,recoveryId,epoch);
    if (recovery.object_id!==objectId || recovery.generation!==route.generation || recovery.recovery_id!==recoveryId || recovery.epoch!==epoch) throw Error('Recovery reservation changed');
    await registry.recordRecoveryBackup(secret,projectId,recoveryId,backupDigest);
    if (recovery.phase==='closing') {
      if (Date.now()>=proof.expiresAt) return {done:false,phase:'closing'};
      const owner=namespace.getByName(recovery.object_name);
      await owner.armRecovery(secret,projectId,recoveryId);
      await owner.freezeRecovery(secret,projectId,recoveryId);
      const anchor=await registry.captureRecoveryClock(secret,projectId,recoveryId);
      if (anchor.clock_kind!=='revision') throw Error('Revision recovery anchor required');
      return {done:false,phase:'anchored'};
    }
    if (recovery.phase!=='anchored' || recovery.clock_kind!=='revision') throw Error('Revision recovery anchor required');
    const page=await registry.captureRecoveryScopes(secret,projectId,recoveryId);
    return {done:page.done,phase:page.done?'prepared':'capturing-scopes',count:page.count};
  }

  async restoreStaging(secret, projectId, recoveryId, bookmark) {
    authorize(this.env,secret);
    if (this.env.MAPI_LOCAL_TEST!=='1' || this.env.MAPI_RECOVERY_RESTORE_STAGING_ENABLED!=='1') throw Error('Recovery restore is not enabled');
    const registry=this.env.PROJECT_REGISTRY.getByName('projects'), bookmarkDigest=await recoveryBookmarkDigest(bookmark);
    let status=await registry.recoveryRestoreStatus(secret,projectId,recoveryId);
    if (status.journal) {
      if(status.journal.bookmark_digest!==bookmarkDigest) throw Error('Recovery bookmark changed');
      if(status.journal.phase!=='reserved') return {phase:status.journal.phase,ambiguous:status.journal.phase==='claimed'};
    }
    if (!this.env.RECOVERY_RESTORE_AUTHORITY || typeof this.env.RECOVERY_RESTORE_AUTHORITY.verifyRestore!=='function') throw Error('Independent restore authority unavailable');
    const rec=status.recovery, nonce=crypto.randomUUID();
    const request={version:1,nonce,projectId,recoveryId,epoch:rec.epoch,origin:rec.origin,objectId:rec.object_id,generation:rec.generation,backupDigest:status.backupDigest,bookmarkDigest};
    const proof=await this.env.RECOVERY_RESTORE_AUTHORITY.verifyRestore(request), now=Date.now();
    if(!proof || Object.keys(request).some(key=>proof[key]!==request[key]) || proof.bookmarkVerified!==true || proof.epochDeployed!==true || proof.writersDrained!==true ||
        !Number.isSafeInteger(now) || !Number.isSafeInteger(proof.expiresAt) || proof.expiresAt<=now || proof.expiresAt-now>30000) throw Error('Recovery restore preconditions not verified');
    status=await registry.recoveryRestoreStatus(secret,projectId,recoveryId);
    if(status.recovery.epoch!==rec.epoch || status.recovery.object_id!==rec.object_id || status.recovery.generation!==rec.generation || status.backupDigest!==request.backupDigest || Date.now()>=proof.expiresAt) throw Error('Recovery changed during restore verification');
    const journal=await registry.reserveRecoveryRestore(secret,projectId,recoveryId,bookmarkDigest);
    if(journal.phase!=='reserved')return {phase:journal.phase,ambiguous:journal.phase==='claimed'};
    try { await this.env.NEXTGEN_APPLICATION.getByName(rec.object_name).scheduleStagingRecoveryRestore(secret,projectId,recoveryId,bookmark); } catch {}
    const after=await registry.recoveryRestoreStatus(secret,projectId,recoveryId);
    if (!after.journal || after.journal.bookmark_digest!==bookmarkDigest || after.journal.phase==='reserved') throw Error('Recovery restore was not claimed');
    return {phase:after.journal.phase,ambiguous:after.journal.phase==='claimed'};
  }

  async reconcileStaging(secret, projectId, recoveryId) {
    authorize(this.env,secret);
    if(this.env.MAPI_LOCAL_TEST!=='1'||this.env.MAPI_RECOVERY_RESTORE_STAGING_ENABLED!=='1'||this.env.MAPI_RECOVERY_ARCHIVE_STAGING_ENABLED!=='1'||this.env.MAPI_RECOVERY_CREDENTIAL_STAGING_ENABLED!=='1')throw Error('Recovery reconciliation is not enabled');
    const registry=this.env.PROJECT_REGISTRY.getByName('projects'), status=await registry.recoveryRestoreStatus(secret,projectId,recoveryId);
    if(!status.journal||status.journal.phase!=='verified')throw Error('Recovery restore has not been independently verified');
    const owner=this.env.NEXTGEN_APPLICATION.getByName(status.recovery.object_name);
    const staged=await owner.stageRecoveryScopes(secret,projectId,recoveryId);
    if(!staged.done)return {done:false,phase:'scopes'};
    const invalidated=await owner.advanceRecoveryInvalidation(secret,projectId,recoveryId);
    if(!invalidated.done)return {done:false,phase:'invalidating'};
    if(this.env.MAPI_RECOVERY_REPLAY_STAGING_ENABLED==='1'){
      for(const kind of ['assertions','dpop']){const replay=await owner.reconcileStagingReplay(secret,projectId,recoveryId,kind);if(!replay.done)return {done:false,phase:`replay-${kind}`};}
    }
    if(this.env.MAPI_HYDRA_RECOVERY_STAGING_ENABLED==='1'){const hydra=await owner.reconcileStagingHydraSessions(secret,projectId,recoveryId);if(!hydra.done)return {done:false,phase:'hydra-sessions'};}
    if(this.env.MAPI_HYDRA_CLIENT_RECOVERY_STAGING_ENABLED==='1'){const clients=await owner.reconcileStagingHydraClients(secret,projectId,recoveryId);if(!clients.done)return {done:false,phase:'hydra-clients'};}
    await registry.archiveStagingRecoveryCheckpoint(secret,projectId,recoveryId);
    await registry.reconcileStagingCredentials(secret,projectId,recoveryId);
    // RP verification and atomic reopening are intentionally separate gates.
    return {done:false,phase:'credentials-reconciled'};
  }

  async reopenStaging(secret, projectId, recoveryId) {
    authorize(this.env,secret);
    if(this.env.MAPI_LOCAL_TEST!=='1'||this.env.MAPI_RECOVERY_REOPEN_STAGING_ENABLED!=='1')throw Error('Recovery reopening is not enabled');
    const registry=this.env.PROJECT_REGISTRY.getByName('projects'),completed=await registry.stagingRecoveryCompletion(secret,projectId,recoveryId);
    if(completed)return completed;
    const prepared=await registry.prepareStagingRecoveryReopen(secret,projectId,recoveryId);
    await this.env.NEXTGEN_APPLICATION.getByName(prepared.recovery.object_name).activateStagingRecovery(secret,projectId,recoveryId);
    return registry.finalizeStagingRecovery(secret,projectId,recoveryId);
  }
}
