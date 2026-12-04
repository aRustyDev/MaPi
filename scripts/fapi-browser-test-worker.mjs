// Local-only browser harness. Never deployed or mounted in the application.
import { DurableObject } from 'cloudflare:workers';
import wasm from '../worker/generated/fapi-browser-test.wasm';
import baseline from '../worker/generated/baseline.json';
import { instantiateReactor } from '../worker/wasi.js';
import { execute, sqliteError } from '../worker/sql.js';
import { renderLogin } from '../worker/login-ui.js';
import { handleFlowProxy } from '../worker/flow-proxy.js';
import { RecoveryCredentialInventory } from '../worker/recovery-credential-inventory.js';
import { installFapiReplayOutbox, executeStagingFapiRequest, resolveFapiReplayOutbox } from '../worker/fapi-replay-outbox.js';
const enc=new TextEncoder(),dec=new TextDecoder(),rejected=Symbol('rollback');
export class FAPIReplayInventory extends RecoveryCredentialInventory {
 constructor(ctx,env){super(ctx,{...env,RECOVERY_INVENTORY_AUTHORITY:{async verifyBootstrap(request){return {...request,clientsComplete:true,replayHistoryComplete:true,writersDrained:true,heldUntilRelease:true,expiresAt:Date.now()+30000};},async verifyReplayOutcome(request){return {...request,writerDrained:true,responsesDrained:true,outcomeSettled:true,heldUntilRelease:true,expiresAt:Date.now()+30000};}}});}
 counts(){const s=this.ctx.storage.sql;return {assertions:s.exec("SELECT COUNT(*) n FROM inventory_replay WHERE kind='assertion' AND settled=1").one().n,dpop:s.exec("SELECT COUNT(*) n FROM inventory_replay WHERE kind='dpop' AND settled=1").one().n,pending:s.exec('SELECT COUNT(*) n FROM inventory_replay WHERE settled=0').one().n};}
 failClaims(mode){this.fail=mode;}
 claimReplay(...args){if(this.fail==='before')throw Error('synthetic replay journal unavailable');const result=super.claimReplay(...args);if(this.fail==='after'&&result.claimed){this.fail='';throw Error('synthetic lost journal acknowledgment');}return result;}
}
export class FAPIBrowserTest extends DurableObject {
 reactor;memory;project;origin;token;
 call(name,data){const bytes=enc.encode(JSON.stringify(data)),ptr=this.reactor.mapi_alloc(bytes.length);new Uint8Array(this.memory(),ptr,bytes.length).set(bytes);bytes.fill(0);const packed=this.reactor[name](),p=Number(packed>>32n),n=Number(packed&0xffffffffn),out=JSON.parse(dec.decode(new Uint8Array(this.memory(),p,n)));this.reactor.mapi_release();if(out?.error)throw Error(`${name}: ${out.error}`);return out;}
 async setup(args){
  this.ctx.storage.transactionSync(()=>{for(const statement of baseline.statements)this.ctx.storage.sql.exec(statement);this.ctx.storage.sql.exec('CREATE TABLE mapi_project(project_id TEXT PRIMARY KEY,schema_url TEXT NOT NULL)');this.ctx.storage.sql.exec('CREATE TABLE mapi_project_origin(origin TEXT NOT NULL)');this.ctx.storage.sql.exec('INSERT INTO mapi_project_origin VALUES (?)',args.origin);});
  this.origin=args.origin;this.boot();
  this.call('mapi_init',{id:'master-test',pem:atob(this.env.TEST_MASTER_KEY),projectId:''});this.project=this.call('mapi_provision',{name:'FAPI browser project',origin:args.origin}).projectId;
  this.call('mapi_init',{id:'master-test',pem:atob(this.env.TEST_MASTER_KEY),projectId:this.project});this.call('mapi_add_user',{projectId:this.project,email:args.email,password:args.password});this.token=this.call('mapi_project_token',{projectId:this.project}).token;
  const setup=this.call('mapi_fapi_browser_setup',{projectId:this.project,origin:this.origin,redirectURI:args.redirectURI,publicKey:args.publicKey,publicKey2:args.publicKey2});
  const source=this.env.RECOVERY_CREDENTIAL_INVENTORY.getByName(this.project);await source.initialize(this.env.MAPI_INVENTORY_CONTROL_TOKEN,this.project);
  const clients=[setup.clientId,setup.clientId2].filter(Boolean).sort().map(clientId=>({clientId,version:'bootstrap_v1',state:'active'}));
  await source.bootstrap(this.env.MAPI_INVENTORY_CONTROL_TOKEN,this.project,clients,[],Date.now());installFapiReplayOutbox(this.ctx.storage,this.env,this.project);return {...setup,projectId:this.project};
 }
 boot(){
  let output,reactor;reactor=instantiateReactor(wasm,get=>{this.memory=get;return{sql:(p,n)=>{const q=JSON.parse(dec.decode(new Uint8Array(this.memory(),p,n)));let out;try{out=execute(this.ctx.storage,q);}catch(e){out={error:sqliteError(e)};}output=enc.encode(JSON.stringify(out));return output.length;},result:(p,n)=>{new Uint8Array(this.memory(),p,n).set(output);output.fill(0);output=undefined;},transaction:()=>{try{this.ctx.storage.transactionSync(()=>{if(reactor.mapi_transaction_body()!==0)throw rejected;});return 0;}catch(e){return e===rejected?1:2;}}};});this.reactor=reactor;
 }
 ensure(){if(this.reactor)return;let row;try{row=this.ctx.storage.sql.exec('SELECT project_id FROM mapi_project').toArray()[0];}catch{return;}if(!row)return;this.project=row.project_id;this.origin=this.ctx.storage.sql.exec('SELECT origin FROM mapi_project_origin').one().origin;this.boot();this.call('mapi_init',{id:'master-test',pem:atob(this.env.TEST_MASTER_KEY),projectId:this.project});this.token=this.call('mapi_project_token',{projectId:this.project}).token;}
 identity(){this.ensure();return this.project;}
 outboxCount(){this.ensure();return this.ctx.storage.sql.exec('SELECT COUNT(*) n FROM mapi_fapi_replay_outbox').one().n;}
 dropReplayTrigger(){this.ensure();this.ctx.storage.sql.exec('DROP TRIGGER mapi_fapi_dpop_outbox');}
 resolveOutbox(){this.ensure();return resolveFapiReplayOutbox(this.ctx.storage,{...this.env,FAPI_OUTBOX_RESOLUTION_AUTHORITY:{async verify(r){return {...r,writersDrained:true,responsesDrained:true,effectsAccountedFor:true,heldUntilRelease:true,resumeAuthorized:true,expiresAt:Date.now()+30000}}}},this.project);}
 evict(){this.ctx.abort("synthetic FAPI eviction");}
 flowRequest(request){this.ensure();if(new URL(request.url).pathname==='/api/v1/sessions/exchange')request.headers.authorization=[`Bearer ${this.token}`];return this.call('mapi_request',request);}
 async fapi(request){this.ensure();return executeStagingFapiRequest(this.ctx.storage,this.env,this.project,()=>this.call('mapi_fapi_browser_request',{projectId:this.project,origin:this.origin,request}));}
}
export default {async fetch(request,env){
 const u=new URL(request.url),object=env.FAPI_TEST.getByName('one');
 if(u.pathname==='/__setup'&&request.method==='POST'&&request.headers.get('authorization')===`Bearer ${env.TEST_AUTH}`){const args=await request.json();return Response.json(await object.setup(args));}
 if(u.pathname==='/__evict'&&request.method==='POST'&&request.headers.get('authorization')===`Bearer ${env.TEST_AUTH}`){try{await object.evict();}catch{}return new Response(null,{status:204});}
 if(u.pathname==='/__replay'&&request.method==='GET'&&request.headers.get('authorization')===`Bearer ${env.TEST_AUTH}`){const p=await object.identity();return Response.json(await env.RECOVERY_CREDENTIAL_INVENTORY.getByName(p).counts());}
 if(u.pathname==='/__outbox'&&request.method==='GET'&&request.headers.get('authorization')===`Bearer ${env.TEST_AUTH}`)return Response.json({count:await object.outboxCount()});
 if(u.pathname==='/__drop-replay-trigger'&&request.method==='POST'&&request.headers.get('authorization')===`Bearer ${env.TEST_AUTH}`){await object.dropReplayTrigger();return new Response(null,{status:204});}
 if(u.pathname==='/__resolve-outbox'&&request.method==='POST'&&request.headers.get('authorization')===`Bearer ${env.TEST_AUTH}`)return Response.json(await object.resolveOutbox());
 if(u.pathname==='/__fail-replay'&&request.method==='POST'&&request.headers.get('authorization')===`Bearer ${env.TEST_AUTH}`){const p=await object.identity(),args=await request.json();await env.RECOVERY_CREDENTIAL_INVENTORY.getByName(p).failClaims(['before','after'].includes(args.mode)?args.mode:'');return new Response(null,{status:204});}
 const p=await object.identity();if(!p)return new Response(null,{status:503});
 if(u.pathname==='/zitadel-login.mjs')return env.ASSETS.fetch(request);
 if(u.pathname==='/login'){const handle=u.searchParams.get('mapi_oauth');return renderLogin(p,handle||'');}
 if(u.pathname.startsWith('/__nextgen/'))return handleFlowProxy(request,object,p,u.origin);
 if(u.pathname.startsWith('/oauth/')){
  if(![ `/oauth/${p}/par`, `/oauth/${p}/authorize`, `/oauth/${p}/token`, `/oauth/${p}/jwks`, `/oauth/${p}/resource`, `/oauth/${p}/revoke`, `/oauth/${p}/.well-known/openid-configuration`, '/oauth/continue' ].includes(u.pathname))return new Response(null,{status:404});
  const body=new Uint8Array(await request.arrayBuffer());if(body.length>65536)return new Response(null,{status:413});
  const headers={};for(const [k,v] of request.headers)headers[k]=[v];
  let result;try{result=await object.fapi({method:request.method,url:request.url,headers,body:body.toBase64()});}catch{return new Response(null,{status:503});}const out=new Headers();for(const [k,values] of Object.entries(result.headers))for(const v of values)out.append(k,v);
  return new Response(result.body?Uint8Array.fromBase64(result.body):null,{status:result.status,headers:out});
 }
 return new Response(null,{status:404});
}};
