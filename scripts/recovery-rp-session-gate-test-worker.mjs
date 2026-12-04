import { DurableObject } from 'cloudflare:workers';
import { RecoveryRPSessionGate } from '../worker/recovery-rp-session-gate.js';
import { recoveryControlHTTPAuthority, handleRecoveryControl } from '../worker/recovery-control-http.js';
export class IndependentRPAuthority extends DurableObject {
  async init(epoch){await this.ctx.storage.put('epoch',epoch);await this.ctx.storage.put('release',false);}
  async rotate(epoch){await this.ctx.storage.put('epoch',epoch);}
  async setRelease(value){await this.ctx.storage.put('release',value);}
  async setReleaseTTL(value){await this.ctx.storage.put('releaseTTL',value);}
  async setEpochTTL(value){await this.ctx.storage.put('epochTTL',value);}
  async setBarrierTTL(value){await this.ctx.storage.put('barrierTTL',value);}
  pauseNext(){this.pause=true;}
  pauseNextEpoch(){this.pauseEpoch=true;}
  waiting(){return this.paused===true;}
  releasePause(){if(!this.resume)throw Error('no paused token verification');this.resume();this.resume=null;}
  async verify(request){const epoch=await this.ctx.storage.get('epoch');if(this.pause){this.pause=false;this.paused=true;await new Promise(resolve=>{this.resume=resolve});this.paused=false;}return {nonce:request.nonce,projectId:request.projectId,epoch:request.epoch,valid:request.epoch===epoch&&request.token===`token_${epoch}`,expiresAt:Date.now()+60000};}
  async verifyEpoch(request){const epoch=await this.ctx.storage.get('epoch');if(this.pauseEpoch){this.pauseEpoch=false;this.paused=true;await new Promise(resolve=>{this.resume=resolve});this.paused=false;}return {...request,active:epoch===request.epoch,expiresAt:Date.now()+((await this.ctx.storage.get('epochTTL'))??10000)};}
  async verifyBarrier(request){return {...request,oldCredentialsDenied:(await this.ctx.storage.get('epoch'))===request.epoch,currentEpochEnforced:(await this.ctx.storage.get('epoch'))===request.epoch,expiresAt:Date.now()+((await this.ctx.storage.get('barrierTTL'))??10000)};}
  async verifyRelease(request){return {...request,reopened:await this.ctx.storage.get('release'),expiresAt:Date.now()+((await this.ctx.storage.get('releaseTTL'))??10000)};}
  async verifyBootstrapCoverage(request){return {...request,inventoryMember:!!await this.ctx.storage.get('bootstrap'),allPathsIntegrated:!!await this.ctx.storage.get('bootstrap'),heldUntilRelease:!!await this.ctx.storage.get('bootstrap'),expiresAt:Date.now()+10000};}
  async setBootstrap(value){await this.ctx.storage.put('bootstrap',value);}
  async verifyBootstrapRelease(request){const allowed=!!await this.ctx.storage.get('bootstrapRelease');return {...request,bootstrapComplete:allowed,projectActive:allowed,noRecovery:allowed,exclusiveReleaseHeld:allowed,expiresAt:Date.now()+10000};}
  async setBootstrapRelease(value){await this.ctx.storage.put('bootstrapRelease',value);}
}
export class GateFixture extends RecoveryRPSessionGate {
  constructor(ctx,env){const authority={
    verify:r=>env.AUTHORITY.getByName(r.projectId).verify(r),
  };const control=(operation,audience,binding,method)=>recoveryControlHTTPAuthority({origin:'https://authority.example',clientId:operation,clientSecret:'secret',operation,fetcher:async(url,options)=>{
    const request=new Request(url,options);if(request.headers.get('cf-access-client-id')!==operation||request.headers.get('cf-access-client-secret')!=='secret')return new Response(null,{status:403});
    const target=operation==='rp-coverage'?'verifyBootstrapCoverage':operation==='rp-release'?'verifyRelease':operation==='rp-epoch'?'verifyEpoch':operation==='rp-barrier'?'verifyBarrier':'verifyBootstrapRelease';
    const namespace={getByName:projectId=>({[method]:r=>env.AUTHORITY.getByName(projectId)[target](r)})};
    return handleRecoveryControl(request,{[audience]:operation,[binding]:namespace},{access:{aud:operation}});
  }});
  Object.assign(authority,control('rp-epoch','MAPI_RP_EPOCH_ACCESS_AUD','RECOVERY_RP_EPOCH_AUTHORITY','verifyEpoch'),control('rp-barrier','MAPI_RP_BARRIER_ACCESS_AUD','RECOVERY_RP_BARRIER_AUTHORITY','verifyBarrier'));
  super(ctx,{...env,RP_TOKEN_AUTHORITY:authority,RP_RELEASE_AUTHORITY:control('rp-release','MAPI_RP_RELEASE_ACCESS_AUD','RECOVERY_RP_RELEASE_AUTHORITY','verifyRelease'),RP_BOOTSTRAP_COVERAGE_AUTHORITY:control('rp-coverage','MAPI_RP_COVERAGE_ACCESS_AUD','RECOVERY_RP_COVERAGE_AUTHORITY','verify'),RP_BOOTSTRAP_RELEASE_AUTHORITY:control('rp-bootstrap-release','MAPI_RP_BOOTSTRAP_RELEASE_ACCESS_AUD','RECOVERY_RP_BOOTSTRAP_RELEASE_AUTHORITY','verifyRelease')});}
  async evict(){this.ctx.abort('synthetic RP restart');}
  async resurrectForTest(projectId,value){const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));const digest=Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('');this.ctx.storage.transactionSync(()=>{this.ctx.storage.sql.exec("UPDATE rp_state SET state='active',epoch='0',recovery_id=NULL,next_epoch=NULL WHERE project_id=?",projectId);this.ctx.storage.sql.exec('INSERT OR REPLACE INTO rp_session VALUES (?, ?, ?)',digest,'0',Date.now()+60000);});}
  sessionCount(){return this.ctx.storage.sql.exec('SELECT COUNT(*) n FROM rp_session').one().n;}
  async productionDisabled(secret,projectId,ticket){const old=this.env.MAPI_LOCAL_TEST;try{this.env.MAPI_LOCAL_TEST='0';try{await this.check(secret,projectId,ticket)}catch{return true}return false}finally{this.env.MAPI_LOCAL_TEST=old}}
  async bootstrapProductionDisabled(secret,request){const old=this.env.MAPI_LOCAL_TEST;try{this.env.MAPI_LOCAL_TEST='0';try{await this.bootstrapBarrier(secret,request);return false}catch{return true}}finally{this.env.MAPI_LOCAL_TEST=old}}
  async bootstrapReleaseProductionDisabled(secret,projectId,holdId,epoch,rpId,context){const old=this.env.MAPI_LOCAL_TEST;try{this.env.MAPI_LOCAL_TEST='0';try{await this.releaseBootstrapHold(secret,projectId,holdId,epoch,rpId,context);return false}catch{return true}}finally{this.env.MAPI_LOCAL_TEST=old}}
  bootstrapContext(){return this.ctx.storage.sql.exec('SELECT context_digest FROM rp_bootstrap_hold WHERE singleton=1').one().context_digest;}
}
const reject=async fn=>{try{await fn()}catch{return}throw Error('expected rejection')};
export default {async fetch(_request,env){try{
  let a=env.RP_GATE.getByName('one');const b=env.RP_GATE.getByName('other'),aa=env.AUTHORITY.getByName('proj_one'),bb=env.AUTHORITY.getByName('proj_other');
  await aa.init('0');await bb.init('0');await a.initialize('secret','proj_one','0');await b.initialize('secret','proj_other','0');
  const tickets=[];for(let i=0;i<70;i++)tickets.push(await a.open('secret','proj_one','token_0'));
  const other=await b.open('secret','proj_other','token_0');
  if(!await a.check('secret','proj_one',tickets[0])||!await b.check('secret','proj_other',other))throw Error('initial RP sessions failed');
  await aa.setEpochTTL(-1);if(await a.check('secret','proj_one',tickets[0]))throw Error('expired RP epoch proof accepted');await aa.setEpochTTL(10000);
  const op='A'.repeat(43);await a.startOperation('secret','proj_one',tickets[0],op);await a.startOperation('secret','proj_one',tickets[0],op);
  await aa.pauseNextEpoch();const delayedOperation=a.startOperation('secret','proj_one',tickets[0],'B'.repeat(43)).then(()=>false,()=>true);
  let operationWaiting=false;for(let i=0;i<100;i++){if(await aa.waiting()){operationWaiting=true;break;}}if(!operationWaiting)throw Error('RP operation authority did not pause');
  if(!await a.productionDisabled('secret','proj_one',tickets[0]))throw Error('production gate enabled');
  await reject(()=>a.begin('wrong','proj_one','recovery_1','epoch_1'));
  if(await a.begin('secret','proj_one','recovery_1','epoch_1')!=='draining')throw Error('RP barrier did not start');
  await aa.releasePause();if(!await delayedOperation)throw Error('in-flight RP operation escaped recovery barrier');
  if(await a.check('secret','proj_one',tickets[0]))throw Error('RP ticket survived fence');
  await reject(()=>a.open('secret','proj_one','token_0'));
  await reject(()=>a.startOperation('secret','proj_one',tickets[0],'B'.repeat(43)));
  let step=await a.advance('secret','proj_one','recovery_1','epoch_1');if(step.done||step.count!==64)throw Error('RP drain did not bound page');
  step=await a.advance('secret','proj_one','recovery_1','epoch_1');if(step.done||step.count!==6)throw Error('RP drained while operation was running');
  await reject(()=>a.evict());const pending=env.RP_GATE.getByName('one');a=pending;
  step=await pending.advance('secret','proj_one','recovery_1','epoch_1');if(step.done||step.count!==0)throw Error('RP operation was lost after restart');
  await reject(()=>pending.barrierEvidence('secret','proj_one','recovery_1','epoch_1'));
  await reject(()=>pending.finishOperation('secret','proj_other',op));await pending.finishOperation('secret','proj_one',op);await pending.finishOperation('secret','proj_one',op);
  step=await pending.advance('secret','proj_one','recovery_1','epoch_1');if(!step.done||step.count!==0)throw Error('RP drain did not finish');
  await reject(()=>a.barrierEvidence('secret','proj_one','recovery_1','epoch_1'));
  await aa.rotate('epoch_1');await aa.setBarrierTTL(-1);await reject(()=>a.barrierEvidence('secret','proj_one','recovery_1','epoch_1'));await aa.setBarrierTTL(10000);const proof=await a.barrierEvidence('secret','proj_one','recovery_1','epoch_1');if(!Object.values(proof).every(Boolean))throw Error('RP barrier evidence failed');
  await reject(()=>a.release('secret','proj_one','recovery_1','epoch_1'));
  await aa.setRelease(true);await aa.setReleaseTTL(-1);await reject(()=>a.release('secret','proj_one','recovery_1','epoch_1'));await aa.setReleaseTTL(10000);await a.release('secret','proj_one','recovery_1','epoch_1');
  await reject(()=>a.open('secret','proj_one','token_0'));const current=await a.open('secret','proj_one','token_epoch_1');
  await reject(()=>a.startOperation('secret','proj_one',current,op));
  if(!await a.check('secret','proj_one',current)||await a.check('secret','proj_one',tickets[0])||!await b.check('secret','proj_other',other))throw Error('RP release or project isolation failed');
  await reject(()=>a.begin('secret','proj_one','recovery_2','epoch_1'));
  await reject(()=>a.evict());const restarted=env.RP_GATE.getByName('one');
  if(!await restarted.check('secret','proj_one',current))throw Error('current RP session lost after restart');
  await aa.pauseNext();const delayedLogin=restarted.open('secret','proj_one','token_epoch_1').then(()=>false,()=>true);
  let loginWaiting=false;for(let i=0;i<100;i++){if(await aa.waiting()){loginWaiting=true;break;}}if(!loginWaiting)throw Error('token authority did not pause');
  await restarted.begin('secret','proj_one','recovery_2','epoch_2');await aa.releasePause();if(!await delayedLogin)throw Error('in-flight RP login escaped recovery barrier');
  step=await restarted.advance('secret','proj_one','recovery_2','epoch_2');if(!step.done)throw Error('second RP recovery did not drain');await aa.rotate('epoch_2');
  await restarted.barrierEvidence('secret','proj_one','recovery_2','epoch_2');await restarted.release('secret','proj_one','recovery_2','epoch_2');
  if(await restarted.check('secret','proj_one',current))throw Error('second RP recovery allowed previous epoch');
  await restarted.resurrectForTest('proj_one',tickets[0]);
  if(await restarted.check('secret','proj_one',tickets[0]))throw Error('independent epoch allowed restored RP session');
  await reject(()=>restarted.open('secret','proj_one','token_0'));
  const bootstrap=env.RP_GATE.getByName('bootstrap'),bootstrapAuthority=env.AUTHORITY.getByName('proj_bootstrap');await bootstrapAuthority.init('0');await bootstrap.initialize('secret','proj_bootstrap','0');
  const bootstrapTicket=await bootstrap.open('secret','proj_bootstrap','token_0'),bootstrapOp='C'.repeat(43),bootstrapRequest={version:1,nonce:'bootstrap_nonce',projectId:'proj_bootstrap',holdId:'bootstrap_hold',rpId:'rp_one',snapshotDigest:'b'.repeat(64),clients:1,replayThrough:100,clientEvidence:'c'.repeat(64),custodyEvidence:'d'.repeat(64),replayEvidence:'e'.repeat(64),rpEvidence:'a'.repeat(64)};
  await bootstrap.startOperation('secret','proj_bootstrap',bootstrapTicket,bootstrapOp);await bootstrap.begin('secret','proj_bootstrap','bootstrap_hold','bootstrap_epoch');await bootstrap.advance('secret','proj_bootstrap','bootstrap_hold','bootstrap_epoch');await reject(()=>bootstrap.bootstrapBarrier('secret',bootstrapRequest));
  await bootstrap.finishOperation('secret','proj_bootstrap',bootstrapOp);if(!(await bootstrap.advance('secret','proj_bootstrap','bootstrap_hold','bootstrap_epoch')).done)throw Error('bootstrap operation did not drain');await bootstrapAuthority.rotate('bootstrap_epoch');
  await reject(()=>bootstrap.bootstrapBarrier('secret',bootstrapRequest));await bootstrapAuthority.setBootstrap(true);const bootstrapProof=await bootstrap.bootstrapBarrier('secret',bootstrapRequest);if(!bootstrapProof.controlsInstalled||!bootstrapProof.heldUntilRelease||bootstrapProof.epoch!=='bootstrap_epoch')throw Error('bootstrap RP proof missing');
  if(!await bootstrap.bootstrapProductionDisabled('secret',bootstrapRequest))throw Error('production RP bootstrap enabled');await reject(()=>bootstrap.bootstrapBarrier('secret',{...bootstrapRequest,rpEvidence:'b'.repeat(64)}));await reject(()=>bootstrap.bootstrapBarrier('secret',{...bootstrapRequest,snapshotDigest:'f'.repeat(64)}));await bootstrapAuthority.setRelease(true);await reject(()=>bootstrap.release('secret','proj_bootstrap','bootstrap_hold','bootstrap_epoch'));
  await reject(()=>bootstrap.evict());const restoredBootstrap=env.RP_GATE.getByName('bootstrap');await reject(()=>restoredBootstrap.release('secret','proj_bootstrap','bootstrap_hold','bootstrap_epoch'));await reject(()=>restoredBootstrap.open('secret','proj_bootstrap','token_bootstrap_epoch'));
  const context=await restoredBootstrap.bootstrapContext();
  await reject(()=>restoredBootstrap.releaseBootstrapHold('secret','proj_bootstrap','bootstrap_hold','bootstrap_epoch','rp_one',context));
  await bootstrapAuthority.setBootstrapRelease(true);
  if(!await restoredBootstrap.bootstrapReleaseProductionDisabled('secret','proj_bootstrap','bootstrap_hold','bootstrap_epoch','rp_one',context))throw Error('production bootstrap release enabled');
  await reject(()=>restoredBootstrap.releaseBootstrapHold('secret','proj_bootstrap','bootstrap_hold','bootstrap_epoch','rp_one','f'.repeat(64)));
  const released=await restoredBootstrap.releaseBootstrapHold('secret','proj_bootstrap','bootstrap_hold','bootstrap_epoch','rp_one',context);
  if(!released.released||released.alreadyReleased)throw Error('bootstrap hold release failed');
  await reject(()=>restoredBootstrap.bootstrapBarrier('secret',bootstrapRequest));
  await reject(()=>restoredBootstrap.evict());
  const afterRelease=env.RP_GATE.getByName('bootstrap');
  if(!(await afterRelease.releaseBootstrapHold('secret','proj_bootstrap','bootstrap_hold','bootstrap_epoch','rp_one',context)).alreadyReleased)throw Error('bootstrap release was not durable');
  await afterRelease.release('secret','proj_bootstrap','bootstrap_hold','bootstrap_epoch');
  if(!await afterRelease.check('secret','proj_bootstrap',await afterRelease.open('secret','proj_bootstrap','token_bootstrap_epoch')))throw Error('RP did not resume after bootstrap release');
  return Response.json({ok:true});
}catch(error){return Response.json({error:String(error),stack:error?.stack},{status:500})}}};
