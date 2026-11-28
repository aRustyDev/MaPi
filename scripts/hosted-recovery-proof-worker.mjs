import { DurableObject } from 'cloudflare:workers';
import { NextgenApplication } from '../worker/app.js';
import { ProjectRegistry } from '../worker/registry.js';
import { SessionFence } from '../experiments/hydra-phase0/session-fence.mjs';
import { hydraFenceName } from '../worker/hydra-fence-key.js';
import { recoveryInventoryPayload, recoveryInventoryCommitment, recoveryReceiptPayload } from '../worker/recovery-rp-evidence.js';
import { RecoveryCoordinator } from '../worker/recovery-coordinator.js';

// Dedicated, disposable namespace only. Never deploy as an application Worker.
export class ProofOwner extends NextgenApplication {
  constructor(ctx, env) {
    const engine = {
      async sessionClosed(identity) { return (await env.PROOF_FENCES.getByName(hydraFenceName(identity)).state()).closed === 1; },
      async closeAdministrativeSession(identity) { return env.PROOF_FENCES.getByName(hydraFenceName(identity)).close(identity.sessionId); },
      async administrativeSessionPage(identity, _job, cursor) {
        if (identity.userId !== 'user_large_synthetic') throw Error('unexpected synthetic subject');
        return Array.from({length:256}, (_,i) => `sess_large_${String(i).padStart(4,'0')}`).filter(id => id > cursor).slice(0,4);
      },
    };
    super(ctx, {...env, MAPI_HYDRA_ENABLED:'1', HYDRA_ISSUER_WORKER:engine});
  }
  configureLarge(route) { this.env.HYDRA_ISSUER = `${route.origin}/oauth/${route.projectId}`; }
  async bookmark() { await this.ctx.storage.sync(); return this.ctx.storage.getCurrentBookmark(); }
  async restoreProof(bookmark) { await this.ctx.storage.onNextSessionRestoreBookmark(bookmark); this.ctx.abort('restore synthetic owner'); }
  removeSessions(project) { this.ctx.storage.sql.exec('DELETE FROM sessions WHERE project_id=?', project); }
  sessionCount(project) { return this.ctx.storage.sql.exec('SELECT COUNT(*) n FROM sessions WHERE project_id=?', project).one().n; }
  async verifyProductionGate(projectId) {
    const prior=this.env.MAPI_LOCAL_TEST;
    try {
      this.env.MAPI_LOCAL_TEST='0';
      try { await this.advanceRecoveryInvalidation(this.env.MAPI_RELOCATION_CONTROL_TOKEN,projectId,'proof-recovery'); }
      catch (error) { if (String(error).includes('Recovery invalidation is not enabled')) return true; throw error; }
      throw Error('production invalidation unexpectedly enabled');
    } finally { this.env.MAPI_LOCAL_TEST=prior; }
  }
  async cleanupProof() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
}
export class ProofRegistry extends ProjectRegistry {
  configureEvidenceForTest(issuer,key) { this.env.HYDRA_ISSUER=issuer; this.env.MAPI_RECOVERY_RP_EVIDENCE_ENABLED='1'; this.env.MAPI_RECOVERY_RP_INVENTORY_KEY=JSON.stringify(key); }
  securityForTest(project) { return this.ctx.storage.sql.exec('SELECT * FROM mapi_recovery_security_context WHERE project_id=?',project).one(); }
  async cleanupProof() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
}
export class ProofFence extends SessionFence {
  async cleanupProof() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
}
export class ProofCoordinator extends RecoveryCoordinator {
  constructor(ctx,env) { super(ctx,{...env,MAPI_RECOVERY_EXECUTOR_PREPARE_ENABLED:'1',RECOVERY_PRECONDITION_AUTHORITY:{async verifyPreparation(request){return {...request,writersDrained:true,inventoryLocked:true,backupVerified:true,expiresAt:Date.now()+30000};}}}); }
  async cleanupProof() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
}
export class ProofController extends DurableObject {
  async prepare() {
    const registry = this.env.PROJECT_REGISTRY.getByName('projects');
    const a = this.env.NEXTGEN_APPLICATION.getByName('primary'), b = this.env.NEXTGEN_APPLICATION.getByName('other');
    const origin = 'https://proof-a.invalid', otherOrigin = 'https://proof-b.invalid';
    await registry.reserve(origin, 'primary'); await registry.reserve(otherOrigin, 'other');
    const projectId = (await a.provision('Proof A', origin, { projectId: null, origin, objectName: 'primary', generation: 1 })).projectId;
    const otherId = (await b.provision('Proof B', otherOrigin, { projectId: null, origin: otherOrigin, objectName: 'other', generation: 1 })).projectId;
    const route = {projectId, origin, objectName:'primary', generation:1}, otherRoute = {projectId:otherId, origin:otherOrigin, objectName:'other', generation:1};
    await registry.activate(origin, 'primary', projectId); await registry.activate(otherOrigin, 'other', otherId);
    await a.addUser('a@example.test', 'Synthetic-password-123!', route); await b.addUser('b@example.test', 'Synthetic-password-123!', otherRoute);
    const session = await a.login('a@example.test', 'Synthetic-password-123!', '127.0.0.1', route);
    if (session.status !== 200) throw Error('synthetic login failed');
    const sessionId = (await a.session(session.cookie, 'read', '', route)).data.session_id;
    const names = [hydraFenceName({projectId,sessionId}), hydraFenceName({projectId:otherId,sessionId})];
    await this.ctx.storage.put('state', {projectId, otherId, route, otherRoute, sessionId, names});
    const fence = this.env.PROOF_FENCES.getByName(names[0]);
    await fence.linkGrant('synthetic_grant'); const admitted = await fence.admit('synthetic_grant','synthetic_attempt');
    await fence.settle('synthetic_attempt','committed');
    const bookmark = await a.bookmark();
    await a.removeSessions(projectId); if (await a.sessionCount(projectId) !== 0) throw Error('session mutation failed');
    await fence.close(sessionId);
    const coordinator=this.env.PROOF_COORDINATOR.getByName('coordinator');
    const bookmarkHash=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(bookmark)));
    const backupDigest=Array.from(bookmarkHash,b=>b.toString(16).padStart(2,'0')).join('');
    let step; do { step = await coordinator.prepare(this.env.MAPI_RELOCATION_CONTROL_TOKEN,origin,projectId,'proof-recovery','proof-epoch',backupDigest); } while (!step.done);
    const root=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
    const rp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
    const publicKey=async key=>{const {kty,crv,x,y}=await crypto.subtle.exportKey('jwk',key);return {kty,crv,x,y}};
    const sign=async(key,data)=>{const bytes=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,new TextEncoder().encode(JSON.stringify(data))));return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');};
    const security=await registry.securityForTest(projectId),now=security.closed_at,issuer=`${origin}/oauth/${projectId}`,rootPublic=await publicKey(root.publicKey);
    const context={projectId,recoveryId:'proof-recovery',epoch:'proof-epoch',objectId:security.object_id,generation:security.generation,issuer,closedAt:security.closed_at,backupDigest};
    const inventory={version:1,lockedAt:security.closed_at-1,issuedAt:now,expiresAt:now+600000,consumers:[{id:'synthetic_rp',key:await publicKey(rp.publicKey)}]};
    const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(recoveryInventoryCommitment(context,inventory)))));
    const digest=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
    const receipt={id:'synthetic_rp',issuedAt:now,expiresAt:now+600000,oldCredentialsDenied:true,downstreamSessionsInvalidated:true,currentEpochEnforced:true};
    receipt.signature=await sign(rp.privateKey,recoveryReceiptPayload(context,digest,receipt));
    await registry.configureEvidenceForTest(issuer,rootPublic);
    const proof=await registry.recordRecoveryRPEvidence(this.env.MAPI_RELOCATION_CONTROL_TOKEN,projectId,'proof-recovery',{inventory,signature:await sign(root.privateKey,recoveryInventoryPayload(context,inventory)),receipts:[receipt]});
    if(proof.inventoryDigest!==digest)throw Error('synthetic RP evidence mismatch');
    await this.ctx.storage.put('state', {projectId,otherId,route,otherRoute,sessionId,names,bookmark,admitted,rootPublic,digest});
    return {objectId:this.env.NEXTGEN_APPLICATION.idFromName('primary').toString(),epoch:'proof-epoch'};
  }
  async verify() {
    const s = await this.ctx.storage.get('state'); if (!s?.bookmark) throw Error('proof preparation incomplete');
    let a = this.env.NEXTGEN_APPLICATION.getByName('primary'); const b = this.env.NEXTGEN_APPLICATION.getByName('other');
    const registry = this.env.PROJECT_REGISTRY.getByName('projects');
    try { await a.restoreProof(s.bookmark); } catch {} a = this.env.NEXTGEN_APPLICATION.getByName('primary');
    if (await a.sessionCount(s.projectId) !== 1) throw Error('hosted restore did not resurrect session');
    let rejected = false; try { await a.login('a@example.test','Synthetic-password-123!','127.0.0.1',s.route); } catch { rejected = true; }
    if (!rejected) throw Error('restored owner accepted stale route');
    const fa = this.env.PROOF_FENCES.getByName(s.names[0]), fb = this.env.PROOF_FENCES.getByName(s.names[1]);
    if (!(await fa.state()).closed || (await fb.state()).closed || await fa.release('synthetic_attempt',s.admitted.epoch)) throw Error('fence isolation or release failed');
    if ((await registry.resolve(s.route.origin)).state !== 'recovering' || (await registry.resolve(s.otherRoute.origin)).state !== 'active') throw Error('registry isolation failed');
    if ((await b.login('b@example.test','Synthetic-password-123!','127.0.0.2',s.otherRoute)).status !== 200) throw Error('other project unavailable');
    await registry.configureEvidenceForTest(`${s.route.origin}/oauth/${s.projectId}`,s.rootPublic);
    if ((await registry.assertRecoveryRPEvidence(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery')).inventoryDigest!==s.digest) throw Error('independent RP evidence did not survive hosted restore');
    if (!await a.verifyProductionGate(s.projectId)) throw Error('production recovery gate was bypassed');
    let step; do { step = await a.stageRecoveryScopes(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery'); } while (!step.done);
    let done = false; for (let i=0;i<100;i++) { step = await a.advanceRecoveryInvalidation(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery'); if(step.done) { done=true; break; } }
    if (!done || await a.sessionCount(s.projectId) !== 0 || (await registry.resolve(s.route.origin)).state !== 'recovering') throw Error('invalidation failed or route reopened');
    return {restoredSession:true, staleRouteDenied:true, closedFencePreserved:true, heldReleaseDenied:true, otherProjectActive:true, syntheticRPEvidenceSurvived:true, productionInvalidationBlocked:true, invalidated:true, routeStillRecovering:true};
  }
  async largeDeletion() {
    const s = await this.ctx.storage.get('state'); if (!s?.otherRoute) throw Error('proof preparation incomplete');
    s.large = true; await this.ctx.storage.put('state', s);
    const owner = this.env.NEXTGEN_APPLICATION.getByName('other'); await owner.configureLarge(s.otherRoute);
    const started=Date.now(), job=await owner.hydraAdminBegin(this.env.MAPI_OPERATOR_TOKEN, 'user', 'user_large_synthetic', s.otherRoute);
    let done=false, calls=0;
    while (!done && calls++ < 80) done=(await owner.hydraAdminAdvance(this.env.MAPI_OPERATOR_TOKEN,'user','user_large_synthetic',job.jobId,s.otherRoute)).done;
    if (!done) throw Error('large synthetic deletion did not finish');
    const elapsedMs=Date.now()-started;
    for(let i=0;i<256;i++) {
      const id=`sess_large_${String(i).padStart(4,'0')}`;
      if (!(await this.env.PROOF_FENCES.getByName(hydraFenceName({projectId:s.otherId,sessionId:id})).state()).closed) throw Error('synthetic fence not closed');
    }
    return {sessions:256, calls, elapsedMs};
  }
  async cleanup() {
    const state = await this.ctx.storage.get('state');
    for (const name of state?.names ?? []) await this.env.PROOF_FENCES.getByName(name).cleanupProof();
    if(state?.large) for(let base=0;base<256;base+=16) await Promise.all(Array.from({length:16},(_,i) => {
      const sessionId=`sess_large_${String(base+i).padStart(4,'0')}`;
      return this.env.PROOF_FENCES.getByName(hydraFenceName({projectId:state.otherId,sessionId})).cleanupProof();
    }));
    for (const name of ['primary','other']) await this.env.NEXTGEN_APPLICATION.getByName(name).cleanupProof();
    await this.env.PROJECT_REGISTRY.getByName('projects').cleanupProof();
    await this.env.PROOF_COORDINATOR.getByName('coordinator').cleanupProof();
    await this.ctx.storage.deleteAll();
    return true;
  }
}
export default { async fetch(request, env) {
  if (request.method !== 'POST' || request.headers.get('authorization') !== `Bearer ${env.PROOF_TOKEN}`) return new Response(null,{status:404,headers:{'x-proof-ready':'1'}});
  try { const c=env.PROOF_CONTROLLER.getByName('controller'); const path=new URL(request.url).pathname; return Response.json(path==='/prepare' ? await c.prepare() : path==='/verify' ? await c.verify() : path==='/large' ? await c.largeDeletion() : path==='/cleanup' ? await c.cleanup() : null); }
  catch (error) { console.error(JSON.stringify({event:'proof_failure',stage:new URL(request.url).pathname, error:String(error).slice(0,300)})); return Response.json({error:String(error).slice(0,300)},{status:500}); }
} };
