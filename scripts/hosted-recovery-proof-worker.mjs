import { DurableObject } from 'cloudflare:workers';
import app, { NextgenApplication } from '../worker/app.js';
import { ProjectRegistry } from '../worker/registry.js';
import { SessionFence } from '../experiments/hydra-phase0/session-fence.mjs';
import { hydraFenceName } from '../worker/hydra-fence-key.js';
import { recoveryInventoryPayload, recoveryInventoryCommitment, recoveryReceiptPayload } from '../worker/recovery-rp-evidence.js';
import { RecoveryCoordinator } from '../worker/recovery-coordinator.js';
import { recoveryBookmarkDigest } from '../worker/recovery-restore.js';
import { RecoveryCredentialInventory, snapshotDigest } from '../worker/recovery-credential-inventory.js';
import { RecoveryRPSessionGate } from '../worker/recovery-rp-session-gate.js';
import { RecoveryBootstrapSourceAuthority, bootstrapSourcePayload } from '../worker/recovery-bootstrap-source-authority.js';
import { RecoveryBootstrapRPAuthority, bootstrapRPPayload, bootstrapRPDigest } from '../worker/recovery-bootstrap-rp-authority.js';
import { RecoveryBootstrapAuthority, bootstrapEvidencePayload } from '../worker/recovery-bootstrap-authority.js';
import { RecoverySecretAuthority, bootstrapCustodyDigest } from '../worker/recovery-secret-authority.js';
import { RecoverySecretPolicy } from '../worker/recovery-secret-policy.js';
import { stagingClientMetadataDigest } from '../worker/hydra-client-writer.js';
import { reconcileStagingHydraClient } from '../worker/hydra-client-recovery.js';
import { LegacyInventoryFixture } from './recovery-credential-inventory-test-worker.mjs';
import { recoveryControlHTTPAuthority, handleRecoveryControl } from '../worker/recovery-control-http.js';
import { readPriorRecoverySnapshot, priorRecoverySnapshotDigest } from '../worker/recovery-prior-snapshot.js';
import { bootstrapAdminHTTPNamespace, handleBootstrapAdmin } from '../worker/recovery-bootstrap-admin-http.js';

function bootstrapAdminProof(env,role,action='register'){
 const tokens={bootstrap:env.MAPI_BOOTSTRAP_AUTHORITY_CONTROL_TOKEN,client:env.MAPI_BOOTSTRAP_SOURCE_CONTROL_TOKEN,replay:env.MAPI_BOOTSTRAP_SOURCE_CONTROL_TOKEN,rp:env.MAPI_BOOTSTRAP_RP_CONTROL_TOKEN},audiences={bootstrap:'bootstrap-register',client:'client-register',replay:'replay-register',rp:'rp-register'},aud=action==='advance'?'rp-advance':audiences[role];
 const remote={MAPI_LOCAL_TEST:'1',MAPI_RECOVERY_AUTHORITY_HTTP_STAGING_ENABLED:'1',MAPI_BOOTSTRAP_REGISTER_ACCESS_AUD:audiences.bootstrap,MAPI_CLIENT_SOURCE_REGISTER_ACCESS_AUD:audiences.client,MAPI_REPLAY_SOURCE_REGISTER_ACCESS_AUD:audiences.replay,MAPI_RP_REGISTER_ACCESS_AUD:audiences.rp,MAPI_RP_ADVANCE_ACCESS_AUD:'rp-advance',RECOVERY_BOOTSTRAP_AUTHORITY:env.RECOVERY_BOOTSTRAP_AUTHORITY,RECOVERY_BOOTSTRAP_SOURCE_AUTHORITY:env.PROOF_SOURCE_AUTHORITY,RECOVERY_BOOTSTRAP_RP_AUTHORITY:env.PROOF_RP_AUTHORITY,MAPI_BOOTSTRAP_AUTHORITY_CONTROL_TOKEN:tokens.bootstrap,MAPI_BOOTSTRAP_SOURCE_CONTROL_TOKEN:tokens.client,MAPI_BOOTSTRAP_RP_CONTROL_TOKEN:tokens.rp};
 return bootstrapAdminHTTPNamespace({origin:'https://authority.invalid',clientId:aud,clientSecret:'synthetic-access-secret',controlToken:tokens[role],role,action,fetcher:async(url,options)=>{const request=new Request(url,options);if(request.headers.get('cf-access-client-id')!==aud||request.headers.get('cf-access-client-secret')!=='synthetic-access-secret')return new Response(null,{status:403});return handleBootstrapAdmin(request,remote,{access:{aud}});}});
}

export class ProofLegacyInventory extends LegacyInventoryFixture {}
export class ProofCustodyHarness extends DurableObject {
 async initialize(){const count=Number(this.env.MAPI_CUSTODY_PROOF_COUNT??65);if(!Number.isInteger(count)||count<17||count>256)throw Error('invalid synthetic custody count');const project='hosted_custody',snapshot='a'.repeat(64),rows=Array.from({length:count},(_,i)=>({clientId:`hosted_client_${String(i).padStart(3,'0')}`,version:'v1',state:'active'}));
  const custodyEvidence=await bootstrapCustodyDigest(project,snapshot,rows),request={version:1,nonce:'hosted_custody_nonce',projectId:project,snapshotDigest:snapshot,clients:rows.length,replayThrough:100,holdId:'hosted_hold',clientEvidence:'1'.repeat(64),custodyEvidence,replayEvidence:'2'.repeat(64),rpEvidence:'3'.repeat(64)};
  const prior=await this.ctx.storage.get('bulk');if(prior){if(JSON.stringify(prior.request)!==JSON.stringify(request))throw Error('custody fixture conflict');return {count:rows.length};}
  await this.env.PROOF_CUSTODY_SOURCE.getByName(project).configure(rows);await this.ctx.storage.put('bulk',{request,rows,cursor:0});return {count:rows.length};}
 async seed(){const state=await this.ctx.storage.get('bulk');if(!state)throw Error('custody fixture missing');const end=Math.min(state.cursor+8,state.rows.length),policy=this.env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global'),vault=this.env.RECOVERY_CLIENT_SECRET_AUTHORITY.getByName(state.request.projectId);
  for(let i=state.cursor;i<end;i++){const row=state.rows[i];await policy.registerOwner(this.env.MAPI_SECRET_POLICY_CONTROL_TOKEN,state.request.projectId,row.clientId);await vault.putSecret(this.env.MAPI_SECRET_CONTROL_TOKEN,state.request.projectId,row.clientId,row.version,'H'.repeat(40)+String(i).padStart(3,'0'));}
  const fresh=await this.ctx.storage.get('bulk');if(!fresh||fresh.cursor!==state.cursor)throw Error('custody seed checkpoint changed');fresh.cursor=end;await this.ctx.storage.put('bulk',fresh);return {done:end===state.rows.length,cursor:end};}
 async advance(){const state=await this.ctx.storage.get('bulk');if(!state||state.cursor!==state.rows.length)throw Error('custody seed incomplete');return this.env.RECOVERY_CLIENT_SECRET_AUTHORITY.getByName(state.request.projectId).advanceCustodyAudit(this.env.MAPI_SECRET_CONTROL_TOKEN,state.request);}
 async evictVault(){const state=await this.ctx.storage.get('bulk');if(!state)throw Error('custody fixture missing');try{await this.env.RECOVERY_CLIENT_SECRET_AUTHORITY.getByName(state.request.projectId).evictProof()}catch{}return true;}
 async verify(){const state=await this.ctx.storage.get('bulk');if(!state||state.cursor!==state.rows.length)throw Error('custody seed incomplete');const proof=await this.env.RECOVERY_CLIENT_SECRET_AUTHORITY.getByName(state.request.projectId).verifyCustody(state.request);if(proof.custodyComplete!==true||proof.heldUntilRelease!==true)throw Error('custody verification failed');return {verified:true,count:state.rows.length};}
 async cleanupProof(){const state=await this.ctx.storage.get('bulk'),project=state?.request?.projectId??'hosted_custody';await this.env.RECOVERY_CLIENT_SECRET_AUTHORITY.getByName(project).cleanupProof();await this.env.PROOF_CUSTODY_SOURCE.getByName(project).cleanupProof();await this.ctx.storage.deleteAll();}
}
export class ProofInventory extends RecoveryCredentialInventory {
  constructor(ctx,env){super(ctx,{...env,RECOVERY_INVENTORY_AUTHORITY:{verifyBootstrap:r=>env.RECOVERY_BOOTSTRAP_AUTHORITY.getByName(r.projectId).verifyBootstrap(r),async verifySeal(request){return {...request,bootstrapComplete:true,allWritersIntegrated:true,writersDrained:true,heldUntilRelease:true,expiresAt:Date.now()+10000};},async verifyRelease(request){return {...request,reopened:true,expiresAt:Date.now()+10000};}}});}
  async cleanupProof(){await this.ctx.storage.deleteAll();}
}
export class ProofBootstrapAuthority extends RecoveryBootstrapAuthority {
 constructor(ctx,env){super(ctx,{...env,RECOVERY_BOOTSTRAP_CLIENT_AUTHORITY:{verifyClientInventory:r=>env.PROOF_SOURCE_AUTHORITY.getByName(JSON.stringify([r.projectId,'client'])).verifyClientInventory(r)},RECOVERY_BOOTSTRAP_REPLAY_AUTHORITY:{verifyReplayHistory:r=>env.PROOF_SOURCE_AUTHORITY.getByName(JSON.stringify([r.projectId,'replay'])).verifyReplayHistory(r)},RECOVERY_BOOTSTRAP_DRAIN_AUTHORITY:{async verifyHold(r){const held=!(await ctx.storage.get('deny-hold'));return {...r,writersDrained:held,heldUntilRelease:held,expiresAt:Date.now()+10000}}},RECOVERY_BOOTSTRAP_CUSTODY_AUTHORITY:{verifyCustody:r=>env.RECOVERY_CLIENT_SECRET_AUTHORITY.getByName(r.projectId).verifyCustody(r)},RECOVERY_BOOTSTRAP_RP_AUTHORITY:{verifyControls:r=>env.PROOF_RP_AUTHORITY.getByName(r.projectId).verifyControls(r)}});}
 async denyHoldForTest(value){await this.ctx.storage.put('deny-hold',value===true);}
 async cleanupProof(){await this.ctx.storage.deleteAll();}
}
export class ProofSourceAuthority extends RecoveryBootstrapSourceAuthority {
 constructor(ctx,env){super(ctx,{...env,RECOVERY_BOOTSTRAP_SOURCE_DRAIN:{async verifyHold(r){const held=!(await ctx.storage.get('deny-hold'));return {...r,writersIntegrated:held,writersDrained:held,sourceComplete:held,heldUntilRelease:held,expiresAt:Date.now()+10000}}}});}
 async denyHoldForTest(value){await this.ctx.storage.put('deny-hold',value===true);}
 async cleanupProof(){await this.ctx.storage.deleteAll();}
}
export class ProofRPAuthority extends RecoveryBootstrapRPAuthority {
 constructor(ctx,env){super(ctx,{...env,RECOVERY_BOOTSTRAP_RP_GATES:env.PROOF_RP_GATE,RECOVERY_BOOTSTRAP_RP_INVENTORY_AUTHORITY:{async verifyInventory(r){return {...r,inventoryComplete:true,writersDrained:true,heldUntilRelease:true,expiresAt:Date.now()+10000}}},RECOVERY_BOOTSTRAP_RP_HOLD_AUTHORITY:{async verifyHeld(r){const held=!(await ctx.storage.get('deny-hold'));return {...r,allBarriersVerified:held,noRollback:held,heldUntilRelease:held,expiresAt:Date.now()+10000}}}});}
 async denyHoldForTest(value){await this.ctx.storage.put('deny-hold',value===true);}
 async cleanupProof(){await this.ctx.storage.deleteAll();}
}
export class ProofRPGate extends RecoveryRPSessionGate {
 constructor(ctx,env){super(ctx,{...env,RP_TOKEN_AUTHORITY:{async verifyBarrier(r){return {...r,oldCredentialsDenied:true,currentEpochEnforced:true,expiresAt:Date.now()+10000}}},RP_BOOTSTRAP_COVERAGE_AUTHORITY:{async verify(r){return {...r,inventoryMember:true,allPathsIntegrated:true,heldUntilRelease:true,expiresAt:Date.now()+10000}}}});}
 async cleanupProof(){await this.ctx.storage.deleteAll();}
}
export class ProofCustodySource extends DurableObject {
 async configure(rows){await this.ctx.storage.put('rows',rows);}
 async denyHoldForTest(value){await this.ctx.storage.put('deny-hold',value===true);}
 async getManifest(r){const held=!(await this.ctx.storage.get('deny-hold'));return {...r,rows:await this.ctx.storage.get('rows'),clientsComplete:held,versionsVerified:held,writersDrained:held,heldUntilRelease:held,expiresAt:Date.now()+10000};}
 async cleanupProof(){await this.ctx.storage.deleteAll();}
}
export class ProofSecretAuthority extends RecoverySecretAuthority {
  evictProof(){this.ctx.abort('synthetic custody vault restart');}
  constructor(ctx,env){const policy=env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global');super(ctx,{...env,RECOVERY_SECRET_POLICY:{authorizeStore:r=>policy.authorizeStore(r),authorizeRecovery:r=>policy.authorizeRecovery(r),authorizeWriter:r=>policy.authorizeWriter(r)},RECOVERY_BOOTSTRAP_CUSTODY_SOURCE:{getManifest:r=>env.PROOF_CUSTODY_SOURCE.getByName(r.projectId).getManifest(r)},HYDRA_SESSION_AUTHORITY:{async recoveryJob(){return true},async clientWriterJob(){return true}}});}
  async cleanupProof(){await this.ctx.storage.deleteAll();}
}
export class ProofSecretPolicy extends RecoverySecretPolicy {
  constructor(ctx,env){super(ctx,{...env,RECOVERY_OWNER_AUTHORITY:{async verifyOwnership(r){return {...r,exclusiveOwnership:true,verified:true,expiresAt:Date.now()+10000}}},RECOVERY_CLIENT_REVOCATION_AUTHORITY:{async verifyRecoveryRevocation(r){return {...r,clientGrantsFenced:true,downstreamSessionsRevoked:true,inFlightDrained:true,heldUntilRelease:true,expiresAt:Date.now()+Number(env.MAPI_PROOF_TTL_MS||10000)}}},RECOVERY_DRAIN_AUTHORITY:{async verifyDrain(r){return {...r,writersDrained:true,heldUntilRelease:true,currentSecretsVerified:true,expiresAt:Date.now()+10000}},async verifyRelease(r){return {...r,reopened:true,expiresAt:Date.now()+10000}}},HYDRA_SESSION_AUTHORITY:{async clientWriterJob(){return true}}});}
  async cleanupProof(){await this.ctx.storage.deleteAll();}
}
export class ProofPriorSnapshotAuthority extends DurableObject {
  async setMode(mode){if(!['deny','allow','mismatch','lineage-mismatch','history-denied','expired','pause'].includes(mode))throw Error('Invalid synthetic authority mode');await this.ctx.storage.put('mode',mode);}
  waitingForTest(){return this.waiting===true;}
  resumeForTest(){if(!this.resume)throw Error('Synthetic authority not waiting');this.resume();}
  async verifyPriorSnapshot(request){const mode=await this.ctx.storage.get('mode')??'deny',allowed=mode!=='deny';if(mode==='pause'){this.waiting=true;await new Promise(resolve=>{this.resume=resolve});this.waiting=false;this.resume=null;}return {...request,stateDigest:mode==='mismatch'?'0'.repeat(64):request.stateDigest,lineageDigest:mode==='lineage-mismatch'?'0'.repeat(64):request.lineageDigest,snapshotStateVerified:allowed,priorRecoveryCompleted:allowed,checkpointArchived:allowed,lineageArchived:allowed,interveningHistoryVerified:allowed&&mode!=='history-denied',interveningGrantsHeld:allowed,interveningRPSessionsHeld:allowed,writersDrained:allowed,heldUntilRelease:allowed,invalidationWillRerun:allowed,evidenceDigest:'e'.repeat(64),expiresAt:mode==='expired'?Date.now()-60000:Date.now()+20000};}
  async cleanupProof(){await this.ctx.storage.deleteAll();}
}

// Dedicated, disposable namespace only. Never deploy as an application Worker.
export class ProofOwner extends NextgenApplication {
  constructor(ctx, env) {
    let owner='unknown';try{if(ctx.id.toString()===env.NEXTGEN_APPLICATION.idFromName('primary').toString())owner='primary';else if(ctx.id.toString()===env.NEXTGEN_APPLICATION.idFromName('other').toString())owner='other';}catch{}
    const mode=env.MAPI_PROOF_CLEANUP_MODE==='1'?'cleanup':env.MAPI_PROOF_PROFILE_WARM==='1'?'profile-warm':'prepare';
    console.log(JSON.stringify({event:'proof_owner_constructor',owner,mode,phase:'enter'}));
    const engine = {
      async sessionClosed(identity) { return (await env.PROOF_FENCES.getByName(hydraFenceName(identity)).state()).closed === 1; },
      async closeAdministrativeSession(identity) { return env.PROOF_FENCES.getByName(hydraFenceName(identity)).close(identity.sessionId); },
      async administrativeSessionPage(identity, _job, cursor) {
        if (identity.userId !== 'user_large_synthetic') throw Error('unexpected synthetic subject');
        return Array.from({length:256}, (_,i) => `sess_large_${String(i).padStart(4,'0')}`).filter(id => id > cursor).slice(0,4);
      },
      async recoverySessionPage(project,recovery,user,session){if(!['proof-recovery','proof-recovery-2','proof-recovery-3'].includes(recovery))throw Error('unexpected synthetic recovery');const all=Array.from({length:5},(_,i)=>({userId:'synthetic_user',sessionId:`synthetic_session_${i}`}));return all.filter(row=>row.userId>user||(row.userId===user&&row.sessionId>session)).slice(0,4);},
      async closeRecoverySession(identity){await env.PROOF_FENCES.getByName(hydraFenceName(identity)).close(identity.sessionId);return true;},
      async reconcileRecoveryClient(project,recovery,epoch,client){const issuer=`https://proof-a.invalid/oauth/${project}`;let diagnosis=null;
       const policy={getByName(){const real=env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global');return {async authorizeRecoveryRevocation(r){const p=await real.authorizeRecoveryRevocation(r);diagnosis={mismatchedFields:Object.keys(r).filter(k=>p?.[k]!==r[k]),remainingMs:Number.isSafeInteger(p?.expiresAt)?p.expiresAt-Date.now():null,flags:['exclusiveOwnership','writersDrained','clientGrantsFenced','downstreamSessionsRevoked','inFlightDrained','heldUntilRelease'].filter(k=>p?.[k]!==true)};return p;}}}};
       try{return await reconcileStagingHydraClient({...env,HYDRA_ISSUER:issuer,HYDRA_SESSION_AUTHORITY:{async recoveryJob(){return true}},RECOVERY_SECRET_POLICY_OBJECT:policy,RECOVERY_CLIENT_METADATA_AUTHORITY:{async getRecovery(r){return {...r,redirectUris:['https://rp.invalid/callback'],exclusiveOwnership:true,fixedProfileVerified:true,writersDrained:true,heldUntilRelease:true,expiresAt:Date.now()+10000}}}},project,recovery,epoch,client,async input=>({status:200,body:input.path==='/mapi/recovery-client-active'?'reconciled':'absent'}));}
       catch(e){if(String(e).includes('Hydra revoked client unverified'))throw Error(`Synthetic revocation proof rejected ${JSON.stringify(diagnosis)}`);throw e;}},
      async recordAndCreateClient(project,event,client,version,digest){return {applied:true,action:'create',project,client,digest}},
      async recordAndRevokeClient(project,event,client,prior,version){return {applied:true,action:'revoke',project,client,prior}},
      async recordAndApplyClient(project,event,client,prior,version){const inv=env.RECOVERY_CREDENTIAL_INVENTORY.getByName(project),token=env.MAPI_INVENTORY_CONTROL_TOKEN,policy=env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global'),issuer=`https://proof-a.invalid/oauth/${project}`;await inv.recordClient(token,project,event,client,prior,version,'active');const row=await inv.pendingClient(token,project,event);if(row.applied===1)return {applied:true,alreadyApplied:true};await policy.beginWriter(env.MAPI_SECRET_POLICY_CONTROL_TOKEN,project,event,issuer);const request={version:1,nonce:crypto.randomUUID(),projectId:project,issuer,eventId:event,clientId:client,credentialVersion:version,sequence:row.sequence};const proof=await env.RECOVERY_CLIENT_SECRET_AUTHORITY.getByName(project).getWriterSecret(request);if(!proof.secret||!await inv.claimClient(token,project,event))throw Error('synthetic client write unavailable');await inv.confirmClient(token,project,event,version,'active');await policy.finishWriter(env.MAPI_SECRET_POLICY_CONTROL_TOKEN,project,event);return {applied:true,alreadyApplied:false};},
    };
    const restoreAuthority={storeUndo:request=>env.PROJECT_REGISTRY.getByName('projects').storeUndoProof(request)};
    try{super(ctx, {...env, MAPI_HYDRA_ENABLED:'1', HYDRA_ISSUER_WORKER:engine,RECOVERY_RESTORE_AUTHORITY:restoreAuthority});}
    catch(error){console.log(JSON.stringify({event:'proof_owner_constructor',owner,mode,phase:'failure',category:String(error).includes('internal error')?'internal':'other'}));throw error;}
    console.log(JSON.stringify({event:'proof_owner_constructor',owner,mode,phase:'complete'}));
  }
  async provision(name,origin,route) {
    const owner=route?.objectName==='primary'?'primary':route?.objectName==='other'?'other':'unknown';
    console.log(JSON.stringify({event:'proof_owner_provision',owner,phase:'enter'}));
    try { if(this.env.MAPI_LOCAL_TEST==='1'&&this.env.MAPI_PROOF_INJECT_FAILURE==='owner_provision'&&owner==='primary')throw Error('synthetic prepare fault');const result=await super.provision(name,origin,route);console.log(JSON.stringify({event:'proof_owner_provision',owner,phase:'complete'}));return result; }
    catch(error) { console.log(JSON.stringify({event:'proof_owner_provision',owner,phase:'failure',category:String(error).includes('internal error')?'internal':'other'}));throw error; }
  }
  configureLarge(route) { this.env.HYDRA_ISSUER = `${route.origin}/oauth/${route.projectId}`; }
  async bookmark() { await this.ctx.storage.sync(); return this.ctx.storage.getCurrentBookmark(); }
  async restoreProof(bookmark) { await this.ctx.storage.onNextSessionRestoreBookmark(bookmark); this.ctx.abort('restore synthetic owner'); }
  removeSessions(project) { this.ctx.storage.sql.exec('DELETE FROM sessions WHERE project_id=?', project); }
  seedReplayForTest() {this.ctx.storage.sql.exec('CREATE TABLE mapi_oauth_client_assertion_jtis (project_id TEXT NOT NULL,client_id TEXT NOT NULL,jti_hash BLOB NOT NULL,expires_at INTEGER NOT NULL,PRIMARY KEY(project_id,client_id,jti_hash));CREATE TABLE mapi_dpop_replay (project_id TEXT NOT NULL,jkt TEXT NOT NULL,jti_hash BLOB NOT NULL,expires_at INTEGER NOT NULL,PRIMARY KEY(project_id,jkt,jti_hash))');}
  replayCountsForTest(project){return {assertions:this.ctx.storage.sql.exec('SELECT COUNT(*) n FROM mapi_oauth_client_assertion_jtis WHERE project_id=?',project).one().n,dpop:this.ctx.storage.sql.exec('SELECT COUNT(*) n FROM mapi_dpop_replay WHERE project_id=?',project).one().n};}
  epochMatchesForTest(epoch){try{return JSON.parse(this.env.MAPI_RECOVERY_OBJECT_EPOCHS)[this.ctx.id.toString()]===epoch}catch{return false}}
  sessionCount(project) { return this.ctx.storage.sql.exec('SELECT COUNT(*) n FROM sessions WHERE project_id=?', project).one().n; }
  async priorSnapshotMarkerForTest(projectId,recoveryId){const rec=await this.env.PROJECT_REGISTRY.getByName('projects').recoveryStatus(this.env.MAPI_RELOCATION_CONTROL_TOKEN,projectId);if(!rec||rec.recovery_id!==recoveryId)throw Error('Synthetic recovery mismatch');const state=readPriorRecoverySnapshot(this.ctx.storage.sql,projectId,rec);return {recoveryId:state.stage.recovery_id,epoch:state.stage.epoch,generation:state.stage.generation,scopeDigest:state.stage.digest,stateDigest:await priorRecoverySnapshotDigest(state)};}
  bumpPriorCountForTest(delta){if(![1,-1].includes(delta))throw Error('Invalid synthetic checkpoint change');this.ctx.storage.sql.exec('UPDATE mapi_recovery_scope_stage SET row_count=row_count+? WHERE singleton=1',delta);}
  async priorSnapshotFeatureDisabledForTest(projectId,recoveryId){const old=this.env.MAPI_RECOVERY_PRIOR_SNAPSHOT_STAGING_ENABLED;try{this.env.MAPI_RECOVERY_PRIOR_SNAPSHOT_STAGING_ENABLED='0';try{await this.stageRecoveryScopes(this.env.MAPI_RELOCATION_CONTROL_TOKEN,projectId,recoveryId)}catch(error){return String(error).includes('Recovery staging checkpoint mismatch')}return false}finally{this.env.MAPI_RECOVERY_PRIOR_SNAPSHOT_STAGING_ENABLED=old}}
  async verifyProductionGate(projectId) {
    const prior=this.env.MAPI_LOCAL_TEST;
    try {
      this.env.MAPI_LOCAL_TEST='0';
      try { await this.advanceRecoveryInvalidation(this.env.MAPI_RELOCATION_CONTROL_TOKEN,projectId,'proof-recovery'); }
      catch (error) { if (String(error).includes('Recovery invalidation is not enabled')) return true; throw error; }
      throw Error('production invalidation unexpectedly enabled');
    } finally { this.env.MAPI_LOCAL_TEST=prior; }
  }
  async verifyProductionReconciliationGates(projectId){const old=this.env.MAPI_LOCAL_TEST;try{this.env.MAPI_LOCAL_TEST='0';let replay=false,hydra=false,clients=false;try{await this.reconcileStagingReplay(this.env.MAPI_RELOCATION_CONTROL_TOKEN,projectId,'proof-recovery','dpop')}catch{replay=true}try{await this.reconcileStagingHydraSessions(this.env.MAPI_RELOCATION_CONTROL_TOKEN,projectId,'proof-recovery')}catch{hydra=true}try{await this.reconcileStagingHydraClients(this.env.MAPI_RELOCATION_CONTROL_TOKEN,projectId,'proof-recovery')}catch{clients=true}return replay&&hydra&&clients}finally{this.env.MAPI_LOCAL_TEST=old}}
  async cleanupProof() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
}
export class ProofRegistry extends ProjectRegistry {
  constructor(ctx,env){const mode=env.MAPI_PROOF_CLEANUP_MODE==='1'?'cleanup':'prepare';console.log(JSON.stringify({event:'proof_registry_constructor',mode,phase:'enter'}));try{const cleaning=env.MAPI_LOCAL_TEST==='1'&&env.MAPI_PROOF_CLEANUP_MODE==='1';if(cleaning&&ctx.storage.sql.exec("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='mapi_recovery_epoch_deployments'").toArray().length)ctx.storage.sql.exec('DELETE FROM mapi_recovery_epoch_deployments');const fixtureEnv=cleaning?{...env,MAPI_RECOVERY_TARGET_OBJECT:undefined,MAPI_RECOVERY_OBJECT_EPOCHS:undefined}:env;const credentials={enabled:false},release={enabled:false},prior=recoveryControlHTTPAuthority({origin:'https://prior-authority.invalid',clientId:'synthetic-client',clientSecret:'synthetic-secret',operation:'prior-recovery-snapshot',fetcher:async(url,options)=>{const request=new Request(url,options);if(request.headers.get('cf-access-client-id')!=='synthetic-client'||request.headers.get('cf-access-client-secret')!=='synthetic-secret')return new Response(null,{status:403});return handleRecoveryControl(request,{MAPI_PRIOR_SNAPSHOT_ACCESS_AUD:'synthetic-audience',RECOVERY_PRIOR_SNAPSHOT_AUTHORITY:env.PROOF_PRIOR_AUTHORITY},{access:{aud:'synthetic-audience'}});}});super(ctx,{...fixtureEnv,RECOVERY_PRIOR_SNAPSHOT_AUTHORITY:prior,RECOVERY_RELEASE_AUTHORITY:{async verifyReopen(request){return {...request,rpBarriersHeld:release.enabled,credentialsVerified:release.enabled,epochDeployed:release.enabled,writersDrained:release.enabled,cutoverAuthorized:release.enabled,expiresAt:Date.now()+10000};}},RECOVERY_CREDENTIAL_AUTHORITY:{async verifyReconciliation(request){return {...request,storedCredentialsInvalidated:credentials.enabled,legacyCredentialsHandled:credentials.enabled,issuerGrantsReconciled:credentials.enabled,clientSecretsReconciled:credentials.enabled,replayStateReconciled:credentials.enabled,independentSourceVerified:credentials.enabled,inventoryDigest:'b'.repeat(64),evidenceDigest:'c'.repeat(64),expiresAt:Date.now()+10000};}},RECOVERY_RESTORE_AUTHORITY:{async verifyApplied(request){
    const undo=await ctx.storage.get('synthetic-undo'), owner=env.NEXTGEN_APPLICATION.getByName('primary');
    const expectedSessions=await ctx.storage.get('synthetic-expected-sessions')??1,valid=typeof undo==='string' && await owner.sessionCount(request.projectId)===expectedSessions;
    return {...request,undoDigest:valid?await recoveryBookmarkDigest(undo):'',evidenceDigest:'a'.repeat(64),restoredSnapshotVerified:valid,ownerIdentityVerified:valid,undoStored:valid,writersDrained:valid,expiresAt:Date.now()+10000};
  }}});this.testCredentialAuthority=credentials;this.testReleaseAuthority=release;console.log(JSON.stringify({event:'proof_registry_constructor',mode,phase:'complete'}));}catch(error){console.log(JSON.stringify({event:'proof_registry_constructor',mode,phase:'failure',category:String(error).includes('internal error')?'internal':'other'}));throw error;}}
  reserve(origin,objectName){const owner=['primary','other'].includes(objectName)?objectName:'unknown',mode=this.env.MAPI_PROOF_CLEANUP_MODE==='1'?'cleanup':'prepare',log=(phase,error)=>console.log(JSON.stringify({event:'proof_registry_reserve',owner,mode,phase,...(error?{category:String(error).includes('internal error')?'internal':'other'}:{})}));log('enter');try{const result=super.reserve(origin,objectName);log('complete');return result;}catch(error){log('failure',error);throw error;}}
  credentialAuthorityForTest(enabled){this.testCredentialAuthority.enabled=enabled;}
  releaseAuthorityForTest(enabled){this.testReleaseAuthority.enabled=enabled;}
  routeTriggerForTest(enabled){if(enabled)this.ctx.storage.sql.exec('CREATE TRIGGER mapi_test_route_trigger AFTER UPDATE ON project_routes BEGIN SELECT 1; END');else this.ctx.storage.sql.exec('DROP TRIGGER mapi_test_route_trigger');}
  configureEvidenceForTest(issuer,key) { this.env.HYDRA_ISSUER=issuer; this.env.MAPI_RECOVERY_RP_EVIDENCE_ENABLED='1'; this.env.MAPI_RECOVERY_RP_INVENTORY_KEY=JSON.stringify(key); }
  securityForTest(project) { return this.ctx.storage.sql.exec('SELECT * FROM mapi_recovery_security_context WHERE project_id=?',project).one(); }
  archiveCountForTest(project) { return this.ctx.storage.sql.exec('SELECT COUNT(*) n FROM mapi_recovery_checkpoint_archive WHERE project_id=?',project).one().n; }
  priorJournalCountForTest(project) { return this.ctx.storage.sql.exec('SELECT COUNT(*) n FROM mapi_recovery_prior_snapshot_journal WHERE project_id=?',project).one().n; }
  priorLineageLengthForTest(recoveryId){return this.ctx.storage.sql.exec('SELECT lineage_length FROM mapi_recovery_prior_snapshot_lineage WHERE recovery_id=?',recoveryId).toArray()[0]?.lineage_length??0;}
  swapArchiveDigestForTest(recoveryId,value){if(typeof value!=='string'||!/^[a-f0-9]{64}$/.test(value))throw Error('Invalid synthetic archive digest');return this.ctx.storage.transactionSync(()=>{const row=this.ctx.storage.sql.exec('SELECT scope_digest FROM mapi_recovery_checkpoint_archive WHERE recovery_id=?',recoveryId).one();this.ctx.storage.sql.exec('UPDATE mapi_recovery_checkpoint_archive SET scope_digest=? WHERE recovery_id=?',value,recoveryId);return row.scope_digest;});}
  async expectRestoredSessionsForTest(value){if(!Number.isSafeInteger(value)||value<0||value>1)throw Error('Invalid synthetic session count');await this.ctx.storage.put('synthetic-expected-sessions',value);}
  async storeUndoProof(request) { await this.ctx.storage.put('synthetic-undo',request.undoBookmark); await this.ctx.storage.sync(); return {nonce:request.nonce,undoDigest:request.undoDigest,stored:true}; }
  evictProof(){this.ctx.abort('synthetic registry restart');}
  async productionArchiveBlocked(projectId){const old=this.env.MAPI_LOCAL_TEST;try{this.env.MAPI_LOCAL_TEST='0';try{await this.archiveStagingRecoveryCheckpoint(this.env.MAPI_RELOCATION_CONTROL_TOKEN,projectId,'proof-recovery')}catch{return true}return false}finally{this.env.MAPI_LOCAL_TEST=old}}
  async productionReopenBlocked(projectId,recoveryId='proof-recovery'){const old=this.env.MAPI_LOCAL_TEST;try{this.env.MAPI_LOCAL_TEST='0';try{await this.prepareStagingRecoveryReopen(this.env.MAPI_RELOCATION_CONTROL_TOKEN,projectId,recoveryId)}catch(error){return String(error).includes('Recovery reopening is not enabled')}return false}finally{this.env.MAPI_LOCAL_TEST=old}}
  async productionPriorSnapshotBlocked(projectId,recoveryId,prior){const old=this.env.MAPI_LOCAL_TEST;try{this.env.MAPI_LOCAL_TEST='0';try{await this.verifyStagingPriorRecoverySnapshot(this.env.MAPI_RELOCATION_CONTROL_TOKEN,projectId,recoveryId,prior)}catch(error){return String(error).includes('Prior recovery snapshot reconciliation is not enabled')}return false}finally{this.env.MAPI_LOCAL_TEST=old}}
  async missingPriorAuthorityBlocked(projectId,recoveryId,prior){const old=this.env.RECOVERY_PRIOR_SNAPSHOT_AUTHORITY;try{this.env.RECOVERY_PRIOR_SNAPSHOT_AUTHORITY=undefined;try{await this.verifyStagingPriorRecoverySnapshot(this.env.MAPI_RELOCATION_CONTROL_TOKEN,projectId,recoveryId,prior)}catch(error){return String(error).includes('Independent prior snapshot authority unavailable')}return false}finally{this.env.RECOVERY_PRIOR_SNAPSHOT_AUTHORITY=old}}
  async cleanupProof() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
}
export class ProofFence extends SessionFence {
  async cleanupProof() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
}
export class ProofCoordinator extends RecoveryCoordinator {
  constructor(ctx,env) { super(ctx,{...env,MAPI_RECOVERY_EXECUTOR_PREPARE_ENABLED:'1',RECOVERY_PRECONDITION_AUTHORITY:{async verifyPreparation(request){return {...request,writersDrained:true,inventoryLocked:true,backupVerified:true,expiresAt:Date.now()+10000};}},RECOVERY_RESTORE_AUTHORITY:{async verifyRestore(request){return {...request,bookmarkVerified:true,epochDeployed:true,writersDrained:true,expiresAt:Date.now()+10000};}}}); }
  evictProof(){this.ctx.abort('synthetic coordinator restart');}
  async cleanupProof() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
}
export class ProofController extends DurableObject {
  profilePing(){return true;}
  evictProof(){this.ctx.abort('synthetic controller restart');}
  async epochReady(recoveryId,epoch){let registryReady=false,ownerReady=false;try{const s=await this.ctx.storage.get('state'),registry=this.env.PROJECT_REGISTRY.getByName('projects'),status=await registry.recoveryRestoreStatus(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,recoveryId);registryReady=status.recovery.epoch===epoch}catch{}try{ownerReady=await this.env.NEXTGEN_APPLICATION.getByName('primary').epochMatchesForTest(epoch)}catch{}return {ready:registryReady&&ownerReady,registryReady,ownerReady}}
  async prepare() {
    const registry = this.env.PROJECT_REGISTRY.getByName('projects');
    const a = this.env.NEXTGEN_APPLICATION.getByName('primary'), b = this.env.NEXTGEN_APPLICATION.getByName('other');
    const origin = 'https://proof-a.invalid', otherOrigin = 'https://proof-b.invalid';
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'reserve'}));
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'reserve_primary'}));await registry.reserve(origin, 'primary');
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'reserve_other'}));await registry.reserve(otherOrigin, 'other');
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'reserve_done'}));
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'provision'}));
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'provision_primary'}));
    const projectId = (await a.provision('Proof A', origin, { projectId: null, origin, objectName: 'primary', generation: 1 })).projectId;
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'provision_other'}));
    const otherId = (await b.provision('Proof B', otherOrigin, { projectId: null, origin: otherOrigin, objectName: 'other', generation: 1 })).projectId;
    const route = {projectId, origin, objectName:'primary', generation:1}, otherRoute = {projectId:otherId, origin:otherOrigin, objectName:'other', generation:1};
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'activate_primary'}));await registry.activate(origin, 'primary', projectId);
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'activate_other'}));await registry.activate(otherOrigin, 'other', otherId);
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'login'}));
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'login_add_primary'}));await a.addUser('a@example.test', 'Synthetic-password-123!', route);
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'login_add_other'}));await b.addUser('b@example.test', 'Synthetic-password-123!', otherRoute);
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'login_authenticate'}));
    const session = await a.login('a@example.test', 'Synthetic-password-123!', '127.0.0.1', route);
    if (session.status !== 200) throw Error('synthetic login failed');
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'login_session'}));
    const sessionId = (await a.session(session.cookie, 'read', '', route)).data.session_id;
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'login_done'}));
    const names = [hydraFenceName({projectId,sessionId}), hydraFenceName({projectId:otherId,sessionId})];
    await this.ctx.storage.put('state', {projectId, otherId, route, otherRoute, sessionId, names});
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'seed'}));
    const fence = this.env.PROOF_FENCES.getByName(names[0]);
    await fence.linkGrant('synthetic_grant'); const admitted = await fence.admit('synthetic_grant','synthetic_attempt');
    await fence.settle('synthetic_attempt','committed');
    await a.seedReplayForTest();
    const credentialInventory=this.env.RECOVERY_CREDENTIAL_INVENTORY.getByName(projectId),inventorySecret=this.env.MAPI_INVENTORY_CONTROL_TOKEN;
    const replay=[{kind:'assertion',actor:'synthetic_client',proofDigest:'a'.repeat(64),expiresAt:123456,operationId:'assertion_op'},...Array.from({length:65},(_,i)=>({kind:'dpop',actor:'synthetic_key',proofDigest:i.toString(16).padStart(64,'0'),expiresAt:123456,operationId:`dpop_op_${i}`}))];
    const clients=[{clientId:'synthetic_client',version:'version_1',state:'active',metadataDigest:await stagingClientMetadataDigest('synthetic_client',['https://rp.invalid/callback'])},{clientId:'synthetic_revoked',version:'version_1',state:'revoked'}],through=Date.now();
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'custody'}));
    await this.env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global').registerOwner(this.env.MAPI_SECRET_POLICY_CONTROL_TOKEN,projectId,'synthetic_client');await this.env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global').registerOwner(this.env.MAPI_SECRET_POLICY_CONTROL_TOKEN,projectId,'synthetic_revoked');
    const vault=this.env.RECOVERY_CLIENT_SECRET_AUTHORITY.getByName(projectId);await vault.putSecret(this.env.MAPI_SECRET_CONTROL_TOKEN,projectId,'synthetic_client','version_1','s'.repeat(43));await vault.putSecret(this.env.MAPI_SECRET_CONTROL_TOKEN,projectId,'synthetic_client','version_2','r'.repeat(43));
    const clientRows=clients.map(r=>({client_id:r.clientId,version:r.version,state:r.state,metadata_digest:r.metadataDigest??''})),replayRows=replay.map((r,i)=>({kind:r.kind,actor:r.actor,proof_digest:r.proofDigest,expires_at:r.expiresAt,operation_id:r.operationId,sequence:clients.length+i+1})).sort((x,y)=>x.kind<y.kind?-1:x.kind>y.kind?1:x.sequence-y.sequence);
    const commitment=await snapshotDigest(projectId,clients.length+replay.length,clientRows,replayRows),custodyRows=clients.map(r=>({clientId:r.clientId,version:r.version,state:r.state}));await this.env.PROOF_CUSTODY_SOURCE.getByName(projectId).configure(custodyRows);
    const evidence={version:1,projectId,snapshotDigest:commitment,replayThrough:through,clients:clients.length,replays:replay.length,clientEvidence:'1'.repeat(64),custodyEvidence:await bootstrapCustodyDigest(projectId,commitment,custodyRows),replayEvidence:'3'.repeat(64),rpEvidence:await bootstrapRPDigest(projectId,commitment,'synthetic_hold',['synthetic_rp']),holdId:'synthetic_hold',issuedAt:Date.now(),expiresAt:Date.now()+600000};
    const key=await crypto.subtle.importKey('jwk',JSON.parse(this.env.MAPI_BOOTSTRAP_TEST_PRIVATE_JWK),{name:'ECDSA',namedCurve:'P-256'},false,['sign']);const bootstrapBytes=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,new TextEncoder().encode(JSON.stringify(bootstrapEvidencePayload(evidence))))),signature=btoa(String.fromCharCode(...bootstrapBytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
    await credentialInventory.initialize(inventorySecret,projectId);try{await credentialInventory.bootstrap(inventorySecret,projectId,clients,replay,through);throw Error('unsigned bootstrap accepted')}catch(error){if(String(error).includes('unsigned bootstrap accepted'))throw error;}
    const rpGate=this.env.PROOF_RP_GATE.getByName(JSON.stringify([projectId,'synthetic_rp'])),rpSecret=this.env.MAPI_RP_SESSION_CONTROL_TOKEN;await rpGate.initialize(rpSecret,projectId,'0');await rpGate.begin(rpSecret,projectId,evidence.holdId,'bootstrap_epoch');if(!(await rpGate.advance(rpSecret,projectId,evidence.holdId,'bootstrap_epoch')).done)throw Error('synthetic RP gate not frozen');
    const custodyRequest={version:1,nonce:'proof_custody_nonce',projectId,snapshotDigest:commitment,clients:clients.length,replayThrough:through,holdId:evidence.holdId,clientEvidence:evidence.clientEvidence,custodyEvidence:evidence.custodyEvidence,replayEvidence:evidence.replayEvidence,rpEvidence:evidence.rpEvidence};if(!(await vault.advanceCustodyAudit(this.env.MAPI_SECRET_CONTROL_TOKEN,custodyRequest)).done)throw Error('synthetic custody audit incomplete');
    const signBootstrap=async(payload,jwk)=>{const k=await crypto.subtle.importKey('jwk',JSON.parse(jwk),{name:'ECDSA',namedCurve:'P-256'},false,['sign']),b=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},k,new TextEncoder().encode(JSON.stringify(payload))));return btoa(String.fromCharCode(...b)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');};
    const sourceBase={version:1,projectId,snapshotDigest:commitment,replayThrough:through,holdId:evidence.holdId,issuedAt:evidence.issuedAt,expiresAt:evidence.expiresAt};
    for(const [kind,sourceDigest,count,jwk] of [['client',evidence.clientEvidence,clients.length,this.env.MAPI_BOOTSTRAP_CLIENT_TEST_PRIVATE_JWK],['replay',evidence.replayEvidence,replay.length,this.env.MAPI_BOOTSTRAP_REPLAY_TEST_PRIVATE_JWK]]){const claim={...sourceBase,kind,sourceDigest,count};await bootstrapAdminProof(this.env,kind).getByName(projectId).register(this.env.MAPI_BOOTSTRAP_SOURCE_CONTROL_TOKEN,claim,await signBootstrap(bootstrapSourcePayload(claim),jwk));}
    const rpManifest={version:1,projectId,snapshotDigest:commitment,holdId:evidence.holdId,rpIds:['synthetic_rp'],issuedAt:evidence.issuedAt,expiresAt:evidence.expiresAt},rpAuthority=this.env.PROOF_RP_AUTHORITY.getByName(projectId);await bootstrapAdminProof(this.env,'rp').getByName(projectId).register(this.env.MAPI_BOOTSTRAP_RP_CONTROL_TOKEN,rpManifest,await signBootstrap(bootstrapRPPayload(rpManifest),this.env.MAPI_BOOTSTRAP_RP_TEST_PRIVATE_JWK));if(!(await bootstrapAdminProof(this.env,'rp','advance').getByName(projectId).advance(this.env.MAPI_BOOTSTRAP_RP_CONTROL_TOKEN,custodyRequest)).done)throw Error('synthetic RP audit incomplete');
    const bootstrapAuthority=this.env.RECOVERY_BOOTSTRAP_AUTHORITY.getByName(projectId);await bootstrapAdminProof(this.env,'bootstrap').getByName(projectId).register(this.env.MAPI_BOOTSTRAP_AUTHORITY_CONTROL_TOKEN,evidence,signature);
    const bootstrapRequest={version:1,nonce:'hosted_verify_nonce',projectId,snapshotDigest:commitment,replayThrough:through,clients:clients.length,replays:replay.length};
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'holds'}));
    if(this.env.MAPI_LOCAL_TEST==='1'&&this.env.MAPI_PROOF_INJECT_FAILURE==='holds')throw Error('synthetic prepare fault');
    const heldAuthorities=[[this.env.PROOF_SOURCE_AUTHORITY.getByName(JSON.stringify([projectId,'client'])),'Bootstrap source drain unverified'],[this.env.PROOF_SOURCE_AUTHORITY.getByName(JSON.stringify([projectId,'replay'])),'Bootstrap source drain unverified'],[this.env.PROOF_CUSTODY_SOURCE.getByName(projectId),'Bootstrap custody source unverified'],[rpAuthority,'RP holds unverified'],[bootstrapAuthority,'Bootstrap dependency unverified']];
    for(const [held,expectedError] of heldAuthorities){await held.denyHoldForTest(true);let denied=false;try{await bootstrapAuthority.verifyBootstrap(bootstrapRequest)}catch(error){if(!String(error).includes(expectedError))throw error;denied=true}finally{await held.denyHoldForTest(false)}if(!denied)throw Error('bootstrap accepted a missing independent hold');if(!(await bootstrapAuthority.verifyBootstrap(bootstrapRequest)).heldUntilRelease)throw Error('bootstrap did not recover after hold restored');}
    if((await registry.resolve(otherOrigin)).state!=='active')throw Error('bootstrap authority failure affected other project');
    await credentialInventory.bootstrap(inventorySecret,projectId,clients,replay,through);await a.configureLarge(route);
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'client_writer'}));
    const adminEnv={...this.env,MAPI_APP_ORIGIN:origin,MAPI_HYDRA_ENABLED:'1'},adminBody={eventId:'client_event',clientId:'synthetic_client',priorVersion:'version_1',version:'version_2'};
    const adminRequest=(token,body)=>new Request(`${origin}/_mapi/admin/hydra/client-secret`,{method:'POST',headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},body:JSON.stringify(body)});
    if((await app.fetch(adminRequest(this.env.MAPI_OPERATOR_TOKEN,adminBody),{...adminEnv,MAPI_LOCAL_TEST:'0'})).status!==404)throw Error('client administration enabled outside staging');
    if((await app.fetch(adminRequest('wrong',adminBody),adminEnv)).status!==404)throw Error('client administration accepted wrong operator');
    if((await app.fetch(adminRequest(this.env.MAPI_OPERATOR_TOKEN,{...adminBody,secret:'forbidden'}),adminEnv)).status!==400)throw Error('client administration accepted secret input');
    const admin=await app.fetch(adminRequest(this.env.MAPI_OPERATOR_TOKEN,adminBody),adminEnv);if(admin.status!==200||!(await admin.json()).applied)throw Error('journaled client writer failed');
    // Route validation only; lifecycle effects and proof services are tested
    // separately, and this hosted engine is synthetic.
    const lifeEnv={...adminEnv,MAPI_HYDRA_CLIENT_LIFECYCLE_STAGING_ENABLED:'1'},lifeBody={action:'create',eventId:'create_event',clientId:'create_client',version:'version_1',metadataDigest:'a'.repeat(64)};
    const lifeRequest=(token,body)=>new Request(`${origin}/_mapi/admin/hydra/clients`,{method:'POST',headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},body:JSON.stringify(body)});
    if((await app.fetch(lifeRequest(this.env.MAPI_OPERATOR_TOKEN,lifeBody),{...lifeEnv,MAPI_LOCAL_TEST:'0'})).status!==404||(await app.fetch(lifeRequest('wrong',lifeBody),lifeEnv)).status!==404)throw Error('lifecycle route exposed');
    if((await app.fetch(lifeRequest(this.env.MAPI_OPERATOR_TOKEN,{...lifeBody,secret:'forbidden'}),lifeEnv)).status!==400)throw Error('lifecycle route accepted secret');
    const lifeResponse=await app.fetch(lifeRequest(this.env.MAPI_OPERATOR_TOKEN,lifeBody),lifeEnv),lifeResult=await lifeResponse.json();if(lifeResponse.status!==200||lifeResult.action!=='create'||lifeResult.project!==projectId||lifeResult.digest!==lifeBody.metadataDigest)throw Error('lifecycle create route mismatch');
    const revokeBody={action:'revoke',eventId:'revoke_event',clientId:'create_client',priorVersion:'version_1',version:'version_2'},revokeResponse=await app.fetch(lifeRequest(this.env.MAPI_OPERATOR_TOKEN,revokeBody),lifeEnv),revokeResult=await revokeResponse.json();if(revokeResponse.status!==200||revokeResult.action!=='revoke'||revokeResult.prior!==revokeBody.priorVersion)throw Error('lifecycle revoke route mismatch');
    console.log(JSON.stringify({event:'proof_prepare_checkpoint',phase:'recovery'}));
    const bookmark = await a.bookmark();
    await a.removeSessions(projectId); if (await a.sessionCount(projectId) !== 0) throw Error('session mutation failed');
    await fence.close(sessionId);
    const coordinator=this.env.PROOF_COORDINATOR.getByName('coordinator');
    const bookmarkHash=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(bookmark)));
    const backupDigest=Array.from(bookmarkHash,b=>b.toString(16).padStart(2,'0')).join('');
    let step; do { step = await coordinator.prepare(this.env.MAPI_RELOCATION_CONTROL_TOKEN,origin,projectId,'proof-recovery','proof-epoch',backupDigest); } while (!step.done);
    const inventorySeal=await credentialInventory.seal(inventorySecret,projectId,'proof-recovery','proof-epoch');await this.env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global').freezeRecovery(this.env.MAPI_SECRET_POLICY_CONTROL_TOKEN,projectId,'proof-recovery','proof-epoch',inventorySeal.snapshot_digest);
    const root=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
    const rp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
    const publicKey=async key=>{const {kty,crv,x,y}=await crypto.subtle.exportKey('jwk',key);return {kty,crv,x,y}};
    const sign=async(key,data)=>{const bootstrapBytes=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,new TextEncoder().encode(JSON.stringify(data))));return btoa(String.fromCharCode(...bootstrapBytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');};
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
    await this.ctx.storage.put('state', {projectId,otherId,route,otherRoute,sessionId,sessionCookie:session.cookie,names,bookmark,admitted,rootPublic,digest});
    return {objectId:this.env.NEXTGEN_APPLICATION.idFromName('primary').toString(),epoch:'proof-epoch',independentHoldFailuresRejected:heldAuthorities.length,otherProjectUnaffected:true};
  }
  async verify() {
    const s = await this.ctx.storage.get('state'); if (!s?.bookmark) throw Error('proof preparation incomplete');
    let a = this.env.NEXTGEN_APPLICATION.getByName('primary'); const b = this.env.NEXTGEN_APPLICATION.getByName('other');
    let registry = this.env.PROJECT_REGISTRY.getByName('projects');
    const coordinator=this.env.PROOF_COORDINATOR.getByName('coordinator');
    const restored=await coordinator.restoreStaging(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery',s.bookmark);
    if(restored.phase!=='scheduled'||restored.ambiguous) throw Error('hosted restore was not journaled');
    const retry=await coordinator.restoreStaging(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery',s.bookmark);
    if(retry.phase!=='scheduled'||retry.ambiguous) throw Error('restore retry rescheduled the bookmark');
    a = this.env.NEXTGEN_APPLICATION.getByName('primary');
    if (await a.sessionCount(s.projectId) !== 1) throw Error('hosted restore did not resurrect session');
    if(!(await registry.verifyStagingRecoveryApplied(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery')).verified)throw Error('hosted restore was not independently verified');
    let rejected = false; try { await a.login('a@example.test','Synthetic-password-123!','127.0.0.1',s.route); } catch { rejected = true; }
    if (!rejected) throw Error('restored owner accepted stale route');
    const fa = this.env.PROOF_FENCES.getByName(s.names[0]), fb = this.env.PROOF_FENCES.getByName(s.names[1]);
    if (!(await fa.state()).closed || (await fb.state()).closed || await fa.release('synthetic_attempt',s.admitted.epoch)) throw Error('fence isolation or release failed');
    if ((await registry.resolve(s.route.origin)).state !== 'recovering' || (await registry.resolve(s.otherRoute.origin)).state !== 'active') throw Error('registry isolation failed');
    if ((await b.login('b@example.test','Synthetic-password-123!','127.0.0.2',s.otherRoute)).status !== 200) throw Error('other project unavailable');
    await registry.configureEvidenceForTest(`${s.route.origin}/oauth/${s.projectId}`,s.rootPublic);
    if ((await registry.assertRecoveryRPEvidence(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery')).inventoryDigest!==s.digest) throw Error('independent RP evidence did not survive hosted restore');
    if (!await a.verifyProductionGate(s.projectId)||!await a.verifyProductionReconciliationGates(s.projectId)) throw Error('production recovery gate was bypassed');
    let step; do { step = await a.stageRecoveryScopes(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery'); } while (!step.done);
    s.duringRecoveryBookmark=await a.bookmark();await this.ctx.storage.put('state',s);
    let refused=false;try{await registry.archiveStagingRecoveryCheckpoint(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery')}catch{refused=true}if(!refused)throw Error('unfinished recovery checkpoint was archived');
    const firstInvalidation=await a.advanceRecoveryInvalidation(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery');if(firstInvalidation.done)throw Error('synthetic recovery did not expose a partial invalidation');s.duringInvalidationBookmark=await a.bookmark();s.duringInvalidationSessions=await a.sessionCount(s.projectId);await this.ctx.storage.put('state',s);
    let done = false; for (let i=0;i<100;i++) { step = await a.advanceRecoveryInvalidation(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery'); if(step.done) { done=true; break; } }
    if (!done || await a.sessionCount(s.projectId) !== 0 || (await registry.resolve(s.route.origin)).state !== 'recovering') throw Error('invalidation failed or route reopened');
    if(!await registry.productionArchiveBlocked(s.projectId))throw Error('production checkpoint archive was enabled');
    const archived=await registry.archiveStagingRecoveryCheckpoint(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery');
    if(JSON.stringify(archived)!==JSON.stringify(await registry.archiveStagingRecoveryCheckpoint(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery')))throw Error('checkpoint archive retry changed');
    try{await registry.evictProof()}catch{}registry=this.env.PROJECT_REGISTRY.getByName('projects');
    if(JSON.stringify(archived)!==JSON.stringify(await registry.archiveStagingRecoveryCheckpoint(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery')) || !(await a.advanceRecoveryInvalidation(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery')).done)throw Error('checkpoint archive did not survive restart');
    await a.configureLarge(s.route);
    let rejectedCredentials=false;for(let i=0;i<12;i++){try{await coordinator.reconcileStaging(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery')}catch{rejectedCredentials=true;break}}if(!rejectedCredentials)throw Error('missing credential reconciliation was accepted');
    const replay=await a.replayCountsForTest(s.projectId);if(replay.assertions!==1||replay.dpop!==65)throw Error('independent replay history not restored');
    for(let i=0;i<5;i++){const identity={projectId:s.projectId,userId:'synthetic_user',sessionId:`synthetic_session_${i}`,issuer:`${s.route.origin}/oauth/${s.projectId}`};if(!(await this.env.PROOF_FENCES.getByName(hydraFenceName(identity)).state()).closed)throw Error('synthetic Hydra recovery fence remained open');}
    await registry.credentialAuthorityForTest(true);
    const reconciliation=await coordinator.reconcileStaging(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery');
    if(reconciliation.phase!=='credentials-reconciled'||(await registry.resolve(s.route.origin)).state!=='recovering')throw Error('synthetic credential reconciliation failed');
    await registry.configureEvidenceForTest(`${s.route.origin}/oauth/${s.projectId}`,s.rootPublic);
    if(!await registry.productionReopenBlocked(s.projectId))throw Error('production reopening was enabled');
    let releaseDenied=false;try{await coordinator.reopenStaging(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery')}catch{releaseDenied=true}if(!releaseDenied)throw Error('unverified reopening was accepted');
    await registry.releaseAuthorityForTest(true);
    await registry.prepareStagingRecoveryReopen(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery');
    await a.activateStagingRecovery(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery');
    const newRoute={...s.route,generation:s.route.generation+1};
    if((await registry.resolve(s.route.origin)).state!=='recovering')throw Error('owner activation reopened route before registry commit');
    let blocked=false;try{await a.login('a@example.test','Synthetic-password-123!','127.0.0.3',newRoute)}catch{blocked=true}if(!blocked)throw Error('owner served before atomic route cutover');
    try{await a.evict()}catch{}a=this.env.NEXTGEN_APPLICATION.getByName('primary');
    await registry.releaseAuthorityForTest(false);
    let finalDenied=false;try{await registry.finalizeStagingRecovery(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery')}catch{finalDenied=true}
    if(!finalDenied||(await registry.resolve(s.route.origin)).state!=='recovering')throw Error('lost release authority reopened route');
    await registry.releaseAuthorityForTest(true);
    await registry.routeTriggerForTest(true);let triggerDenied=false;try{await registry.finalizeStagingRecovery(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery')}catch{triggerDenied=true}
    if(!triggerDenied||(await registry.resolve(s.route.origin)).state!=='recovering')throw Error('recovery route trigger bypassed atomic cutover');
    await registry.routeTriggerForTest(false);
    const attempts=await Promise.allSettled([registry.finalizeStagingRecovery(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery'),registry.finalizeStagingRecovery(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery')]);
    const reopened=attempts.find(item=>item.status==='fulfilled')?.value;
    if(!reopened?.done||reopened.generation!==2||(await registry.resolve(s.route.origin)).state!=='active')throw Error('atomic recovery reopening failed');
    if((await a.session(s.sessionCookie,'read','',newRoute)).status!==401)throw Error('restored session survived reopening');
    const newSession=await a.login('a@example.test','Synthetic-password-123!','127.0.0.4',newRoute);if(newSession.status!==200)throw Error('new session failed after reopening');
    s.secondCookie=newSession.cookie;await this.ctx.storage.put('state',s);
    let staleDenied=false;try{await a.login('a@example.test','Synthetic-password-123!','127.0.0.5',s.route)}catch{staleDenied=true}if(!staleDenied)throw Error('old route became active');
    if(!(await coordinator.reopenStaging(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery')).done)throw Error('completed reopen retry failed');
    try{await registry.evictProof()}catch{}registry=this.env.PROJECT_REGISTRY.getByName('projects');
    if(!(await registry.stagingRecoveryCompletion(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery')).done||(await registry.resolve(s.otherRoute.origin)).state!=='active')throw Error('recovery completion did not survive registry restart');
    return {restoredSession:true,restoreJournaled:true,restoreRetryDidNotRepeat:true,staleRouteDenied:true, closedFencePreserved:true, heldReleaseDenied:true, otherProjectActive:true, syntheticRPEvidenceSurvived:true, productionInvalidationBlocked:true, invalidated:true,checkpointArchived:true,syntheticReplayRestored:true,syntheticHydraSessionsFenced:true,syntheticCredentialReconciliation:true,productionReopenBlocked:true,stagingReopenAtomic:true,oldSessionDenied:true,newSessionUsable:true};
  }
  async prepareSecond(snapshotMode='active') {
    const s=await this.ctx.storage.get('state'),registry=this.env.PROJECT_REGISTRY.getByName('projects'),a=this.env.NEXTGEN_APPLICATION.getByName('primary'),coordinator=this.env.PROOF_COORDINATOR.getByName('coordinator');
    if(!s?.secondCookie||await a.sessionCount(s.projectId)!==1)throw Error('first recovery did not leave one session');
    const credentialInventory=this.env.RECOVERY_CREDENTIAL_INVENTORY.getByName(s.projectId),inventorySecret=this.env.MAPI_INVENTORY_CONTROL_TOKEN;await this.env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global').releaseRecovery(this.env.MAPI_SECRET_POLICY_CONTROL_TOKEN,s.projectId,'proof-recovery','proof-epoch');await credentialInventory.release(inventorySecret,s.projectId,'proof-recovery','proof-epoch');
    if(!['active','during-stage','during-invalidation'].includes(snapshotMode))throw Error('Invalid synthetic snapshot mode');const route={...s.route,generation:2},bookmark=snapshotMode==='during-stage'?s.duringRecoveryBookmark:snapshotMode==='during-invalidation'?s.duringInvalidationBookmark:await a.bookmark();if(!bookmark)throw Error('prior recovery snapshot missing');const expectedRestoredSessions=snapshotMode==='during-invalidation'?s.duringInvalidationSessions:1;if(!Number.isSafeInteger(expectedRestoredSessions))throw Error('synthetic snapshot session count missing');await registry.expectRestoredSessionsForTest(expectedRestoredSessions);const backupDigest=await recoveryBookmarkDigest(bookmark);
    await a.removeSessions(s.projectId);
    let step;do{step=await coordinator.prepare(this.env.MAPI_RELOCATION_CONTROL_TOKEN,route.origin,s.projectId,'proof-recovery-2','proof-epoch-2',backupDigest)}while(!step.done);
    const inventorySeal=await credentialInventory.seal(inventorySecret,s.projectId,'proof-recovery-2','proof-epoch-2');await this.env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global').freezeRecovery(this.env.MAPI_SECRET_POLICY_CONTROL_TOKEN,s.projectId,'proof-recovery-2','proof-epoch-2',inventorySeal.snapshot_digest);
    const root=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']),rp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
    const pub=async key=>{const {kty,crv,x,y}=await crypto.subtle.exportKey('jwk',key);return {kty,crv,x,y}};
    const sign=async(key,data)=>{const bootstrapBytes=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,new TextEncoder().encode(JSON.stringify(data))));return btoa(String.fromCharCode(...bootstrapBytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')};
    const security=await registry.securityForTest(s.projectId),now=security.closed_at,issuer=`${route.origin}/oauth/${s.projectId}`,rootPublic=await pub(root.publicKey);
    const context={projectId:s.projectId,recoveryId:'proof-recovery-2',epoch:'proof-epoch-2',objectId:security.object_id,generation:security.generation,issuer,closedAt:security.closed_at,backupDigest};
    const inventory={version:1,lockedAt:now-1,issuedAt:now,expiresAt:now+600000,consumers:[{id:'synthetic_rp',key:await pub(rp.publicKey)}]};
    const digestBytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(recoveryInventoryCommitment(context,inventory))))),digest=Array.from(digestBytes,b=>b.toString(16).padStart(2,'0')).join('');
    const receipt={id:'synthetic_rp',issuedAt:now,expiresAt:now+600000,oldCredentialsDenied:true,downstreamSessionsInvalidated:true,currentEpochEnforced:true};receipt.signature=await sign(rp.privateKey,recoveryReceiptPayload(context,digest,receipt));
    await registry.configureEvidenceForTest(issuer,rootPublic);await registry.recordRecoveryRPEvidence(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery-2',{inventory,signature:await sign(root.privateKey,recoveryInventoryPayload(context,inventory)),receipts:[receipt]});
    s.second={bookmark,rootPublic,route,snapshotMode,expectedRestoredSessions};await this.ctx.storage.put('state',s);return {objectId:security.object_id,epoch:'proof-epoch-2'};
  }
  async verifySecondPriorRecoverySnapshot(){
    const s=await this.ctx.storage.get('state'),registry=this.env.PROJECT_REGISTRY.getByName('projects'),coordinator=this.env.PROOF_COORDINATOR.getByName('coordinator');if(!['during-stage','during-invalidation'].includes(s?.second?.snapshotMode))throw Error('prior recovery snapshot not selected');
    const restored=await coordinator.restoreStaging(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery-2',s.second.bookmark);if(restored.phase!=='scheduled'||restored.ambiguous)throw Error('prior recovery snapshot restore was not journaled');
    let owner=this.env.NEXTGEN_APPLICATION.getByName('primary');if(await owner.sessionCount(s.projectId)!==s.second.expectedRestoredSessions)throw Error('prior recovery snapshot restored unexpected synthetic sessions');await registry.verifyStagingRecoveryApplied(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery-2');
    const marker=await owner.priorSnapshotMarkerForTest(s.projectId,'proof-recovery-2'),authority=this.env.PROOF_PRIOR_AUTHORITY.getByName(s.projectId),token=this.env.MAPI_RELOCATION_CONTROL_TOKEN;
    if(!await registry.productionPriorSnapshotBlocked(s.projectId,'proof-recovery-2',marker)||!await registry.productionReopenBlocked(s.projectId,'proof-recovery-2')||!await owner.priorSnapshotFeatureDisabledForTest(s.projectId,'proof-recovery-2')||!await registry.missingPriorAuthorityBlocked(s.projectId,'proof-recovery-2',marker))throw Error('prior recovery gate was bypassed');
    const expectRejection=async(fn,expected)=>{try{await fn()}catch(error){if(String(error).includes(expected))return;throw error}throw Error('prior recovery negative test was accepted');};
    await expectRejection(()=>registry.verifyStagingPriorRecoverySnapshot(token,s.projectId,'proof-recovery-2',{...marker,scopeDigest:'0'.repeat(64)}),'Prior recovery archive mismatch');
    for(const [mode,reason] of [['deny','Prior recovery snapshot not independently verified'],['mismatch','Control authority unavailable or invalid'],['lineage-mismatch','Control authority unavailable or invalid'],['history-denied','Prior recovery snapshot not independently verified'],['expired','Prior recovery snapshot not independently verified']]){await authority.setMode(mode);await expectRejection(()=>coordinator.reconcileStaging(token,s.projectId,'proof-recovery-2'),reason);if(await registry.priorJournalCountForTest(s.projectId)!==0||JSON.stringify(await owner.priorSnapshotMarkerForTest(s.projectId,'proof-recovery-2'))!==JSON.stringify(marker))throw Error('unverified prior snapshot changed state');}
    try{await owner.evict()}catch{}owner=this.env.NEXTGEN_APPLICATION.getByName('primary');await authority.setMode('deny');await expectRejection(()=>coordinator.reconcileStaging(token,s.projectId,'proof-recovery-2'),'Prior recovery snapshot not independently verified');
    let reopenDenied=false;try{await coordinator.reopenStaging(token,s.projectId,'proof-recovery-2')}catch{reopenDenied=true}if(!reopenDenied||(await registry.resolve(s.route.origin)).state!=='recovering'||(await registry.resolve(s.otherRoute.origin)).state!=='active'||await registry.archiveCountForTest(s.projectId)!==1)throw Error('unverified prior snapshot changed recovery isolation');
    let staleDenied=false;try{await owner.login('a@example.test','Synthetic-password-123!','127.0.0.7',s.second.route)}catch{staleDenied=true}if(!staleDenied)throw Error('restored prior recovery snapshot served traffic');
    await authority.setMode('pause');const pending=coordinator.reconcileStaging(token,s.projectId,'proof-recovery-2').then(()=>({accepted:true}),error=>({accepted:false,error:String(error)}));let waiting=false;for(let i=0;i<100;i++){if(await authority.waitingForTest()){waiting=true;break}await new Promise(resolve=>setTimeout(resolve,25));}if(!waiting)throw Error('synthetic authority did not pause');await owner.bumpPriorCountForTest(1);await authority.resumeForTest();const changed=await pending;if(changed.accepted||!changed.error.includes('Prior recovery snapshot changed'))throw Error('changed prior snapshot was accepted');await owner.bumpPriorCountForTest(-1);if(JSON.stringify(await owner.priorSnapshotMarkerForTest(s.projectId,'proof-recovery-2'))!==JSON.stringify(marker))throw Error('synthetic checkpoint was not restored');
    await authority.setMode('allow');const race=await Promise.allSettled([coordinator.reconcileStaging(token,s.projectId,'proof-recovery-2'),coordinator.reconcileStaging(token,s.projectId,'proof-recovery-2')]),journalCount=await registry.priorJournalCountForTest(s.projectId);if(!race.some(result=>result.status==='fulfilled')||journalCount!==1)throw Error(`prior snapshot reconciliation did not converge (${JSON.stringify({journalCount,results:race.map(result=>result.status==='fulfilled'?'fulfilled':String(result.reason).slice(0,100))})})`);
    try{await owner.evict()}catch{}owner=this.env.NEXTGEN_APPLICATION.getByName('primary');await registry.credentialAuthorityForTest(true);await owner.configureLarge(s.route);let step,done=false;for(let i=0;i<120;i++){step=await coordinator.reconcileStaging(token,s.projectId,'proof-recovery-2');if(step.phase==='credentials-reconciled'){done=true;break}}if(!done||await registry.archiveCountForTest(s.projectId)!==2)throw Error('prior snapshot recovery did not reconcile');
    await registry.configureEvidenceForTest(`${s.route.origin}/oauth/${s.projectId}`,s.second.rootPublic);await registry.releaseAuthorityForTest(true);const reopened=await coordinator.reopenStaging(token,s.projectId,'proof-recovery-2');if(!reopened.done||reopened.generation!==3)throw Error('prior snapshot staging reopening failed');
    const route={...s.route,generation:3};if((await owner.session(s.sessionCookie,'read','',route)).status!==401||(await owner.session(s.secondCookie,'read','',route)).status!==401||(await registry.resolve(s.otherRoute.origin)).state!=='active')throw Error('prior snapshot invalidation or isolation failed');
    return {priorRecoverySnapshotRestored:true,snapshotMode:s.second.snapshotMode,missingEvidenceDenied:true,mismatchedEvidenceDenied:true,expiredEvidenceDenied:true,changedSnapshotDenied:true,productionReopenBlocked:true,productionReconciliationBlocked:true,priorCheckpointJournaled:true,concurrentRetriesConverged:true,stagedRecoveryReconciled:true,stagingReopened:true,oldSessionsDenied:true,otherProjectActive:true,archivesRetained:true};
  }
  async verifySecond() {
    const s=await this.ctx.storage.get('state'),registry=this.env.PROJECT_REGISTRY.getByName('projects'),coordinator=this.env.PROOF_COORDINATOR.getByName('coordinator');let a=this.env.NEXTGEN_APPLICATION.getByName('primary');
    const restored=await coordinator.restoreStaging(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery-2',s.second.bookmark);if(restored.phase!=='scheduled'||restored.ambiguous)throw Error('second restore did not schedule');
    a=this.env.NEXTGEN_APPLICATION.getByName('primary');if(await a.sessionCount(s.projectId)!==1)throw Error('second restore did not restore session');
    await registry.verifyStagingRecoveryApplied(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery-2');await registry.credentialAuthorityForTest(true);await a.configureLarge(s.route);
    let step,done=false;for(let i=0;i<100;i++){step=await coordinator.reconcileStaging(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery-2');if(step.phase==='credentials-reconciled'){done=true;break}}if(!done)throw Error('second recovery invalidation failed');
    if(await registry.archiveCountForTest(s.projectId)!==2)throw Error('multi-era archive did not retain both checkpoints');
    await registry.configureEvidenceForTest(`${s.route.origin}/oauth/${s.projectId}`,s.second.rootPublic);await registry.releaseAuthorityForTest(true);
    const result=await coordinator.reopenStaging(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery-2');if(!result.done||result.generation!==3)throw Error('second recovery did not reopen');
    const route={...s.route,generation:3};if((await a.session(s.secondCookie,'read','',route)).status!==401)throw Error('second recovery resurrected session');
    const thirdSession=await a.login('a@example.test','Synthetic-password-123!','127.0.0.6',route);if(thirdSession.status!==200||(await registry.resolve(s.otherRoute.origin)).state!=='active')throw Error('second recovery isolation failed');s.thirdCookie=thirdSession.cookie;await this.ctx.storage.put('state',s);
    return {secondRestore:true,checkpointsRetained:true,secondReopen:true,oldSessionDenied:true,otherProjectActive:true};
  }
  async prepareThirdOlder(){
    const s=await this.ctx.storage.get('state'),registry=this.env.PROJECT_REGISTRY.getByName('projects'),owner=this.env.NEXTGEN_APPLICATION.getByName('primary'),coordinator=this.env.PROOF_COORDINATOR.getByName('coordinator');
    if(!s?.thirdCookie||!s.duringInvalidationBookmark||await owner.sessionCount(s.projectId)!==1)throw Error('second recovery did not leave one session');
    const inventory=this.env.RECOVERY_CREDENTIAL_INVENTORY.getByName(s.projectId),inventorySecret=this.env.MAPI_INVENTORY_CONTROL_TOKEN;
    await this.env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global').releaseRecovery(this.env.MAPI_SECRET_POLICY_CONTROL_TOKEN,s.projectId,'proof-recovery-2','proof-epoch-2');await inventory.release(inventorySecret,s.projectId,'proof-recovery-2','proof-epoch-2');
    const route={...s.route,generation:3},bookmark=s.duringInvalidationBookmark,backupDigest=await recoveryBookmarkDigest(bookmark);await registry.expectRestoredSessionsForTest(s.duringInvalidationSessions);await owner.removeSessions(s.projectId);
    let step;do{step=await coordinator.prepare(this.env.MAPI_RELOCATION_CONTROL_TOKEN,route.origin,s.projectId,'proof-recovery-3','proof-epoch-3',backupDigest)}while(!step.done);
    const seal=await inventory.seal(inventorySecret,s.projectId,'proof-recovery-3','proof-epoch-3');await this.env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global').freezeRecovery(this.env.MAPI_SECRET_POLICY_CONTROL_TOKEN,s.projectId,'proof-recovery-3','proof-epoch-3',seal.snapshot_digest);
    const root=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']),rp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
    const pub=async key=>{const {kty,crv,x,y}=await crypto.subtle.exportKey('jwk',key);return {kty,crv,x,y}};
    const sign=async(key,data)=>{const b=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,new TextEncoder().encode(JSON.stringify(data))));return btoa(String.fromCharCode(...b)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')};
    const security=await registry.securityForTest(s.projectId),now=security.closed_at,issuer=`${route.origin}/oauth/${s.projectId}`,rootPublic=await pub(root.publicKey),context={projectId:s.projectId,recoveryId:'proof-recovery-3',epoch:'proof-epoch-3',objectId:security.object_id,generation:security.generation,issuer,closedAt:security.closed_at,backupDigest};
    const inventoryProof={version:1,lockedAt:now-1,issuedAt:now,expiresAt:now+600000,consumers:[{id:'synthetic_rp',key:await pub(rp.publicKey)}]},digestBytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(recoveryInventoryCommitment(context,inventoryProof))))),digest=Array.from(digestBytes,b=>b.toString(16).padStart(2,'0')).join('');
    const receipt={id:'synthetic_rp',issuedAt:now,expiresAt:now+600000,oldCredentialsDenied:true,downstreamSessionsInvalidated:true,currentEpochEnforced:true};receipt.signature=await sign(rp.privateKey,recoveryReceiptPayload(context,digest,receipt));await registry.configureEvidenceForTest(issuer,rootPublic);await registry.recordRecoveryRPEvidence(this.env.MAPI_RELOCATION_CONTROL_TOKEN,s.projectId,'proof-recovery-3',{inventory:inventoryProof,signature:await sign(root.privateKey,recoveryInventoryPayload(context,inventoryProof)),receipts:[receipt]});
    s.third={bookmark,rootPublic,route,expectedRestoredSessions:s.duringInvalidationSessions};await this.ctx.storage.put('state',s);return {objectId:security.object_id,epoch:'proof-epoch-3'};
  }
  async verifyThirdOlder(){
    const s=await this.ctx.storage.get('state'),registry=this.env.PROJECT_REGISTRY.getByName('projects'),coordinator=this.env.PROOF_COORDINATOR.getByName('coordinator'),token=this.env.MAPI_RELOCATION_CONTROL_TOKEN;if(!s?.third?.bookmark)throw Error('older snapshot not prepared');
    const restored=await coordinator.restoreStaging(token,s.projectId,'proof-recovery-3',s.third.bookmark);if(restored.phase!=='scheduled'||restored.ambiguous)throw Error('older snapshot restore not journaled');let owner=this.env.NEXTGEN_APPLICATION.getByName('primary');if(await owner.sessionCount(s.projectId)!==s.third.expectedRestoredSessions)throw Error('older snapshot restored unexpected sessions');await registry.verifyStagingRecoveryApplied(token,s.projectId,'proof-recovery-3');
    const marker=await owner.priorSnapshotMarkerForTest(s.projectId,'proof-recovery-3'),authority=this.env.PROOF_PRIOR_AUTHORITY.getByName(s.projectId);if(marker.generation!==2||!await registry.productionPriorSnapshotBlocked(s.projectId,'proof-recovery-3',marker)||!await registry.productionReopenBlocked(s.projectId,'proof-recovery-3'))throw Error('older snapshot identity or production gate mismatch');
    const reject=async(fn,expected)=>{try{await fn()}catch(error){if(String(error).includes(expected))return;throw error}throw Error('older snapshot negative test was accepted');};
    const original=await registry.swapArchiveDigestForTest('proof-recovery-2','0'.repeat(64));try{await reject(()=>coordinator.reconcileStaging(token,s.projectId,'proof-recovery-3'),'Prior recovery archive mismatch')}finally{await registry.swapArchiveDigestForTest('proof-recovery-2',original)}
    for(const [mode,reason] of [['lineage-mismatch','Control authority unavailable or invalid'],['history-denied','Prior recovery snapshot not independently verified'],['deny','Prior recovery snapshot not independently verified'],['expired','Prior recovery snapshot not independently verified']]){await authority.setMode(mode);await reject(()=>coordinator.reconcileStaging(token,s.projectId,'proof-recovery-3'),reason);if(await registry.priorJournalCountForTest(s.projectId)!==0||JSON.stringify(await owner.priorSnapshotMarkerForTest(s.projectId,'proof-recovery-3'))!==JSON.stringify(marker))throw Error('unverified older snapshot changed state');}
    await authority.setMode('pause');const pending=coordinator.reconcileStaging(token,s.projectId,'proof-recovery-3').then(()=>({accepted:true}),error=>({accepted:false,error:String(error)}));let waiting=false;for(let i=0;i<100;i++){if(await authority.waitingForTest()){waiting=true;break}await new Promise(resolve=>setTimeout(resolve,25));}if(!waiting)throw Error('synthetic lineage authority did not pause');const before=await registry.swapArchiveDigestForTest('proof-recovery-2','0'.repeat(64));try{await authority.resumeForTest();const changed=await pending;if(changed.accepted||!changed.error.includes('Prior recovery archive mismatch'))throw Error('changed recovery lineage was accepted');}finally{await registry.swapArchiveDigestForTest('proof-recovery-2',before)}if(await registry.priorJournalCountForTest(s.projectId)!==0||JSON.stringify(await owner.priorSnapshotMarkerForTest(s.projectId,'proof-recovery-3'))!==JSON.stringify(marker))throw Error('changed lineage modified recovery state');
    await authority.setMode('allow');const attempts=await Promise.allSettled([coordinator.reconcileStaging(token,s.projectId,'proof-recovery-3'),coordinator.reconcileStaging(token,s.projectId,'proof-recovery-3')]);if(!attempts.some(x=>x.status==='fulfilled')||await registry.priorJournalCountForTest(s.projectId)!==1||await registry.priorLineageLengthForTest('proof-recovery-3')!==2)throw Error('older snapshot lineage did not converge');
    try{await owner.evict()}catch{}owner=this.env.NEXTGEN_APPLICATION.getByName('primary');await registry.credentialAuthorityForTest(true);await owner.configureLarge(s.route);let done=false;for(let i=0;i<120;i++){const step=await coordinator.reconcileStaging(token,s.projectId,'proof-recovery-3');if(step.phase==='credentials-reconciled'){done=true;break}}if(!done||await registry.archiveCountForTest(s.projectId)!==3)throw Error('older snapshot recovery did not reconcile');
    await registry.configureEvidenceForTest(`${s.route.origin}/oauth/${s.projectId}`,s.third.rootPublic);await registry.releaseAuthorityForTest(true);const reopened=await coordinator.reopenStaging(token,s.projectId,'proof-recovery-3');if(!reopened.done||reopened.generation!==4)throw Error('older snapshot staging reopening failed');
    const route={...s.route,generation:4};for(const cookie of [s.sessionCookie,s.secondCookie,s.thirdCookie])if((await owner.session(cookie,'read','',route)).status!==401)throw Error('older snapshot revived an old session');if((await registry.resolve(s.otherRoute.origin)).state!=='active')throw Error('older snapshot changed other project');
    return {olderSnapshotRestored:true,lineageLengthTwo:true,missingArchiveDenied:true,mismatchedLineageDenied:true,changedLineageDenied:true,unverifiedHistoryDenied:true,expiredEvidenceDenied:true,productionReconciliationBlocked:true,productionReopenBlocked:true,concurrentRetriesConverged:true,stagingReopened:true,oldSessionsDenied:true,otherProjectActive:true,archivesRetained:true};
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
  async migrationPrepare(){const records=[];for(const [format,sealed] of [[1,false],[1,true],[2,false],[2,true]]){const obj=this.env.PROOF_LEGACY_INVENTORY.getByName(`legacy_${format}_${sealed}`),result=await obj.testUpgrade(format,sealed,true);if(!result?.ok||!result.oldBookmark)throw Error('hosted legacy migration failed');records.push({format,sealed,bookmark:result.oldBookmark,oldDigest:result.oldDigest});try{await obj.evict()}catch{}}await this.ctx.storage.put('legacyRestore',records);return {prepared:true};}
  async migrationCheck(){for(const [format,sealed] of [[1,false],[1,true],[2,false],[2,true]])if(!await this.env.PROOF_LEGACY_INVENTORY.getByName(`legacy_${format}_${sealed}`).verifyRetained(format,sealed))throw Error('hosted legacy migration did not survive');return {verified:true};}
  async migrationRestoreBefore(){const records=await this.ctx.storage.get('legacyRestore');if(!Array.isArray(records)||records.length!==4)throw Error('legacy restore evidence missing');for(const r of records){let obj=this.env.PROOF_LEGACY_INVENTORY.getByName(`legacy_${r.format}_${r.sealed}`);try{await obj.restoreProof(r.bookmark)}catch{}obj=this.env.PROOF_LEGACY_INVENTORY.getByName(`legacy_${r.format}_${r.sealed}`);if(!await obj.verifyRolledBack(r.format,r.sealed,r.oldDigest))throw Error('legacy rollback was not fenced');}await this.ctx.storage.put('legacyRestored',true);return {verified:true};}
  async migrationCheckRollback(){const records=await this.ctx.storage.get('legacyRestore');if(!await this.ctx.storage.get('legacyRestored')||!Array.isArray(records)||records.length!==4)throw Error('legacy rollback evidence missing');for(const r of records)if(!await this.env.PROOF_LEGACY_INVENTORY.getByName(`legacy_${r.format}_${r.sealed}`).verifyRolledBack(r.format,r.sealed,r.oldDigest))throw Error('legacy rollback fencing changed');return {verified:true};}
  async cleanup() {
    const state = await this.ctx.storage.get('state');
    await this.env.PROOF_CUSTODY_HARNESS.getByName('custody').cleanupProof();for(const [format,sealed] of [[1,false],[1,true],[2,false],[2,true]])await this.env.PROOF_LEGACY_INVENTORY.getByName(`legacy_${format}_${sealed}`).cleanupProof();
    for (const name of state?.names ?? []) await this.env.PROOF_FENCES.getByName(name).cleanupProof();
    if(state?.projectId){await this.env.RECOVERY_CREDENTIAL_INVENTORY.getByName(state.projectId).cleanupProof();await this.env.RECOVERY_BOOTSTRAP_AUTHORITY.getByName(state.projectId).cleanupProof();await this.env.PROOF_PRIOR_AUTHORITY.getByName(state.projectId).cleanupProof();await this.env.PROOF_CUSTODY_SOURCE.getByName(state.projectId).cleanupProof();await this.env.PROOF_RP_GATE.getByName(JSON.stringify([state.projectId,'synthetic_rp'])).cleanupProof();await this.env.PROOF_RP_AUTHORITY.getByName(state.projectId).cleanupProof();for(const kind of ['client','replay'])await this.env.PROOF_SOURCE_AUTHORITY.getByName(JSON.stringify([state.projectId,kind])).cleanupProof();await this.env.RECOVERY_CLIENT_SECRET_AUTHORITY.getByName(state.projectId).cleanupProof();await this.env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global').cleanupProof();for(let i=0;i<5;i++){const identity={projectId:state.projectId,userId:'synthetic_user',sessionId:`synthetic_session_${i}`,issuer:`${state.route.origin}/oauth/${state.projectId}`};await this.env.PROOF_FENCES.getByName(hydraFenceName(identity)).cleanupProof();}}
    if(state?.large) for(let base=0;base<256;base+=16) await Promise.all(Array.from({length:16},(_,i) => {
      const sessionId=`sess_large_${String(base+i).padStart(4,'0')}`;
      return this.env.PROOF_FENCES.getByName(hydraFenceName({projectId:state.otherId,sessionId})).cleanupProof();
    }));
    if(!state?.projectId)await this.env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global').cleanupProof();
    for (const name of ['primary','other']) await this.env.NEXTGEN_APPLICATION.getByName(name).cleanupProof();
    await this.env.PROJECT_REGISTRY.getByName('projects').cleanupProof();
    await this.env.PROOF_COORDINATOR.getByName('coordinator').cleanupProof();
    await this.ctx.storage.deleteAll();
    return true;
  }
}
async function proofFetch(request, env) {
  if (request.method !== 'POST' || request.headers.get('authorization') !== `Bearer ${env.PROOF_TOKEN}`) return new Response(null,{status:404,headers:{'x-proof-ready':'1'}});
  if (env.MAPI_LOCAL_TEST === '1' && env.MAPI_PROOF_CLEANUP_MODE === '1' && new URL(request.url).pathname !== '/cleanup') return new Response(null,{status:404});
  if (env.MAPI_LOCAL_TEST === '1' && new URL(request.url).pathname === '/diagnostic-nonjson') return new Response('synthetic diagnostic',{status:503});
  if (env.MAPI_LOCAL_TEST === '1' && env.MAPI_PROOF_PROFILE_MODE === '1' && new URL(request.url).pathname === '/profile-identities') return Response.json({primary:env.NEXTGEN_APPLICATION.idFromName('primary').toString(),other:env.NEXTGEN_APPLICATION.idFromName('other').toString(),controller:env.PROOF_CONTROLLER.idFromName('controller').toString()});
  if (env.MAPI_LOCAL_TEST === '1' && env.MAPI_PROOF_PROFILE_WARM === '1' && ['/profile-warm-primary','/profile-warm-other','/profile-warm-controller'].includes(new URL(request.url).pathname)) {const target=new URL(request.url).pathname.slice('/profile-warm-'.length);if(target==='controller')await env.PROOF_CONTROLLER.getByName('controller').profilePing();else await env.NEXTGEN_APPLICATION.getByName(target).epochMatchesForTest('synthetic-profile-warm');return Response.json(true);}
  try { const path=new URL(request.url).pathname;const bulk=env.PROOF_CUSTODY_HARNESS.getByName('custody');if(path==='/custody-init')return Response.json(await bulk.initialize());if(path==='/custody-seed')return Response.json(await bulk.seed());if(path==='/custody-advance')return Response.json(await bulk.advance());if(path==='/custody-evict')return Response.json(await bulk.evictVault());if(path==='/custody-verify')return Response.json(await bulk.verify());if(path==='/refresh-recovery'){try{await env.NEXTGEN_APPLICATION.getByName('primary').evict()}catch{}try{await env.PROJECT_REGISTRY.getByName('projects').evictProof()}catch{}try{await env.PROOF_COORDINATOR.getByName('coordinator').evictProof()}catch{}try{await env.PROOF_CONTROLLER.getByName('controller').evictProof()}catch{}return Response.json({refreshed:true});}const c=env.PROOF_CONTROLLER.getByName('controller');if(path==='/prepare'){console.log(JSON.stringify({event:'proof_prepare',phase:'start'}));const result=await c.prepare();console.log(JSON.stringify({event:'proof_prepare',phase:'complete'}));return Response.json(result);}return Response.json(path==='/migration-prepare' ? await c.migrationPrepare() : path==='/migration-check' ? await c.migrationCheck() : path==='/migration-restore-before' ? await c.migrationRestoreBefore() : path==='/migration-check-rollback' ? await c.migrationCheckRollback() : path==='/ready-first' ? await c.epochReady('proof-recovery','proof-epoch') : path==='/verify' ? await c.verify() : path==='/prepare-second' ? await c.prepareSecond() : path==='/prepare-second-during' ? await c.prepareSecond('during-stage') : path==='/prepare-second-partial' ? await c.prepareSecond('during-invalidation') : path==='/ready-second' ? await c.epochReady('proof-recovery-2','proof-epoch-2') : path==='/verify-second' ? await c.verifySecond() : path==='/verify-second-during' ? await c.verifySecondPriorRecoverySnapshot() : path==='/prepare-third-older' ? await c.prepareThirdOlder() : path==='/ready-third' ? await c.epochReady('proof-recovery-3','proof-epoch-3') : path==='/verify-third-older' ? await c.verifyThirdOlder() : path==='/large' ? await c.largeDeletion() : path==='/cleanup' ? await c.cleanup() : null); }
  catch (error) { console.error(JSON.stringify({event:'proof_failure',stage:new URL(request.url).pathname, error:String(error).slice(0,300)})); return Response.json({error:String(error).slice(0,300)},{status:500}); }
}
export default { async fetch(request, env) { const response=await proofFetch(request,env);const headers=new Headers(response.headers);headers.set('x-proof-handler','1');return new Response(response.body,{status:response.status,headers}); } };
