import { DurableObject } from 'cloudflare:workers';
import { canonicalOrigin } from './registry.js';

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
// A response is not evidence that restore or reopen are complete. There is
// intentionally no restore or reopen method.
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
}
