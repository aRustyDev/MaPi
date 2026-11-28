import { DurableObject } from 'cloudflare:workers';
import { RecoveryRPSessionGate } from '../worker/recovery-rp-session-gate.js';
export class IndependentRPAuthority extends DurableObject {
  async init(epoch){await this.ctx.storage.put('epoch',epoch);await this.ctx.storage.put('release',false);}
  async rotate(epoch){await this.ctx.storage.put('epoch',epoch);}
  async setRelease(value){await this.ctx.storage.put('release',value);}
  pauseNext(){this.pause=true;}
  waiting(){return this.paused===true;}
  releasePause(){if(!this.resume)throw Error('no paused token verification');this.resume();this.resume=null;}
  async verify(request){const epoch=await this.ctx.storage.get('epoch');if(this.pause){this.pause=false;this.paused=true;await new Promise(resolve=>{this.resume=resolve});this.paused=false;}return {nonce:request.nonce,projectId:request.projectId,epoch:request.epoch,valid:request.epoch===epoch&&request.token===`token_${epoch}`,expiresAt:Date.now()+60000};}
  async verifyEpoch(request){return {...request,active:(await this.ctx.storage.get('epoch'))===request.epoch};}
  async verifyBarrier(request){return {...request,oldCredentialsDenied:(await this.ctx.storage.get('epoch'))===request.epoch,currentEpochEnforced:(await this.ctx.storage.get('epoch'))===request.epoch};}
  async verifyRelease(request){return {...request,reopened:await this.ctx.storage.get('release')};}
}
export class GateFixture extends RecoveryRPSessionGate {
  constructor(ctx,env){const authority={
    verify:r=>env.AUTHORITY.getByName(r.projectId).verify(r),
    verifyEpoch:r=>env.AUTHORITY.getByName(r.projectId).verifyEpoch(r),
    verifyBarrier:r=>env.AUTHORITY.getByName(r.projectId).verifyBarrier(r),
  };super(ctx,{...env,RP_TOKEN_AUTHORITY:authority,RP_RELEASE_AUTHORITY:{verifyRelease:r=>env.AUTHORITY.getByName(r.projectId).verifyRelease(r)}});}
  async evict(){this.ctx.abort('synthetic RP restart');}
  async resurrectForTest(projectId,value){const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));const digest=Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('');this.ctx.storage.transactionSync(()=>{this.ctx.storage.sql.exec("UPDATE rp_state SET state='active',epoch='0',recovery_id=NULL,next_epoch=NULL WHERE project_id=?",projectId);this.ctx.storage.sql.exec('INSERT OR REPLACE INTO rp_session VALUES (?, ?, ?)',digest,'0',Date.now()+60000);});}
  sessionCount(){return this.ctx.storage.sql.exec('SELECT COUNT(*) n FROM rp_session').one().n;}
  async productionDisabled(secret,projectId,ticket){const old=this.env.MAPI_LOCAL_TEST;try{this.env.MAPI_LOCAL_TEST='0';try{await this.check(secret,projectId,ticket)}catch{return true}return false}finally{this.env.MAPI_LOCAL_TEST=old}}
}
const reject=async fn=>{try{await fn()}catch{return}throw Error('expected rejection')};
export default {async fetch(_request,env){try{
  const a=env.RP_GATE.getByName('one'),b=env.RP_GATE.getByName('other'),aa=env.AUTHORITY.getByName('proj_one'),bb=env.AUTHORITY.getByName('proj_other');
  await aa.init('0');await bb.init('0');await a.initialize('secret','proj_one','0');await b.initialize('secret','proj_other','0');
  const tickets=[];for(let i=0;i<70;i++)tickets.push(await a.open('secret','proj_one','token_0'));
  const other=await b.open('secret','proj_other','token_0');
  if(!await a.check('secret','proj_one',tickets[0])||!await b.check('secret','proj_other',other))throw Error('initial RP sessions failed');
  if(!await a.productionDisabled('secret','proj_one',tickets[0]))throw Error('production gate enabled');
  await reject(()=>a.begin('wrong','proj_one','recovery_1','epoch_1'));
  await aa.pauseNext();const delayed=a.open('secret','proj_one','token_0').then(()=>false,()=>true);
  let waiting=false;for(let i=0;i<100;i++){if(await aa.waiting()){waiting=true;break;}}
  if(!waiting)throw Error('token authority did not pause');
  if(await a.begin('secret','proj_one','recovery_1','epoch_1')!=='draining')throw Error('RP barrier did not start');
  await aa.releasePause();if(!await delayed)throw Error('in-flight RP login escaped recovery barrier');
  if(await a.check('secret','proj_one',tickets[0]))throw Error('RP ticket survived fence');
  await reject(()=>a.open('secret','proj_one','token_0'));
  let step=await a.advance('secret','proj_one','recovery_1','epoch_1');if(step.done||step.count!==64)throw Error('RP drain did not bound page');
  step=await a.advance('secret','proj_one','recovery_1','epoch_1');if(!step.done||step.count!==6)throw Error('RP drain did not finish');
  await reject(()=>a.barrierEvidence('secret','proj_one','recovery_1','epoch_1'));
  await aa.rotate('epoch_1');const proof=await a.barrierEvidence('secret','proj_one','recovery_1','epoch_1');if(!Object.values(proof).every(Boolean))throw Error('RP barrier evidence failed');
  await reject(()=>a.release('secret','proj_one','recovery_1','epoch_1'));
  await aa.setRelease(true);await a.release('secret','proj_one','recovery_1','epoch_1');
  await reject(()=>a.open('secret','proj_one','token_0'));const current=await a.open('secret','proj_one','token_epoch_1');
  if(!await a.check('secret','proj_one',current)||await a.check('secret','proj_one',tickets[0])||!await b.check('secret','proj_other',other))throw Error('RP release or project isolation failed');
  await reject(()=>a.begin('secret','proj_one','recovery_2','epoch_1'));
  await reject(()=>a.evict());const restarted=env.RP_GATE.getByName('one');
  if(!await restarted.check('secret','proj_one',current))throw Error('current RP session lost after restart');
  await restarted.resurrectForTest('proj_one',tickets[0]);
  if(await restarted.check('secret','proj_one',tickets[0]))throw Error('independent epoch allowed restored RP session');
  await reject(()=>restarted.open('secret','proj_one','token_0'));
  return Response.json({ok:true});
}catch(error){return Response.json({error:String(error),stack:error?.stack},{status:500})}}};
