import assert from 'node:assert/strict';
import { randomBytes,generateKeyPairSync,createPublicKey,verify } from 'node:crypto';
import { spawn,execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { copyFile,mkdir,mkdtemp,readFile,rm,writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
const root=process.argv[2]; assert(root,'private staging fixture required');
const exec=promisify(execFile), dir=await mkdtemp(resolve(tmpdir(),'mapi-hydra-isolation-'));
const appOld=JSON.parse(await readFile(resolve(root,'app/wrangler.json'),'utf8'));
const engineOld=JSON.parse(await readFile(resolve(root,'hydra/wrangler.json'),'utf8'));
const engineSecrets=JSON.parse(await readFile(resolve(root,'hydra/secrets.json'),'utf8'));
const random=()=>randomBytes(16).toString('hex'), run=random(), proof=randomBytes(32).toString('hex'), operator=randomBytes(32).toString('hex');
const workerName=`mapi-proof-app-${run.slice(0,12)}`, engineName=`mapi-proof-engine-${run.slice(0,12)}`;
const host=new URL(appOld.vars.MAPI_APP_ORIGIN).hostname.split('.').slice(1).join('.');
const origin=`https://${workerName}.${host}`, appPath=resolve(dir,'app/wrangler.json'), engPath=resolve(dir,'engine.json');
const appSecrets=resolve(dir,'app-secrets.json'), engSecrets=resolve(dir,'engine-secrets.json');
const databaseHelper=resolve(dir,'large-fixture');
const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048,privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
const app={...appOld,name:workerName,main:resolve('scripts/hosted-hydra-isolation-app.mjs'),vars:{MAPI_OFFICIAL_LOGIN:'1',MAPI_APP_ORIGIN:origin},services:undefined};
const engine={...engineOld,name:engineName,main:resolve('scripts/hosted-hydra-isolation-engine.mjs'),vars:{},services:[{binding:'HYDRA_SESSION_AUTHORITY',service:workerName,entrypoint:'HydraSessionAuthority'}]};
await mkdir(resolve(dir,'app/.mapi'),{recursive:true});
await writeFile(appSecrets,JSON.stringify({MAPI_MASTER_KEY:Buffer.from(JSON.stringify({id:'proof',pem:privateKey})).toString('base64'),MAPI_OPERATOR_TOKEN:operator,PROOF_SECRET:proof}),{mode:0o600});
await writeFile(engSecrets,JSON.stringify(engineSecrets),{mode:0o600}); await copyFile(resolve(root,'client-secret'),resolve(dir,'client-secret'));
const count=Number(process.env.MAPI_PROOF_HISTORY_COUNT ?? 128);assert(Number.isInteger(count)&&count>=1&&count<=256,'invalid synthetic session count');
const state={run,count,origin,workerName,engineName};let phase='initialization',appDeployed=false,engineDeployed=false,ready=false,seeded=false,project,user,real,original;
async function save(){await writeFile(resolve(dir,'state.json'),JSON.stringify(state),{mode:0o600});}
await save();
async function deploy(config,path,secrets){await writeFile(path,JSON.stringify(config),{mode:0o600});await exec('npx',['wrangler','deploy','--config',path,'--secrets-file',secrets],{timeout:180000,maxBuffer:2*1024*1024});}
async function call(path,body,auth=operator){return fetch(origin+path,{method:'POST',headers:{authorization:'Bearer '+auth,'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(35000)});}
async function admin(path,body){const r=await call(path,body);if(!r.ok)throw Error(`admin status ${r.status}`);return r.status===204?null:r.json()}
async function control(operation,identity,grant){const r=await call('/_proof/fence',{operation,identity,grant},proof);if(r.status!==200)throw Error(`fence ${operation} status ${r.status}`);return r.json()}
function identity(i){return {projectId:project,userId:user.userId,sessionId:`sess_big_${run}_${String(i).padStart(4,'0')}`,issuer:`${origin}/oauth/${project}`}}
function grant(i){return `grant_big_${run}_${String(i).padStart(4,'0')}`}
async function fixture(action){return new Promise((ok,bad)=>{const p=spawn(databaseHelper,[resolve(root,'credentials.json')],{stdio:['pipe','ignore','ignore']});p.on('error',bad);p.on('close',code=>code===0?ok():bad(Error('database fixture operation failed')));p.stdin.end(JSON.stringify({Action:action,Project:project,User:user.userId,Issuer:`${origin}/oauth/${project}`,Run:run,Count:state.count}));});}
async function inspect(refresh){return new Promise((ok,bad)=>{const p=spawn(resolve(root,'inspect-race'),[resolve(root,'credentials.json')],{stdio:['pipe','pipe','ignore']});let result='';p.stdout.on('data',v=>result+=v);p.on('error',bad);p.on('close',code=>{if(code!==0)return bad(Error('grant observation failed'));try{ok(JSON.parse(result))}catch{bad(Error('grant observation malformed'))}});p.stdin.end(JSON.stringify({Refresh:refresh}));});}
async function journey(base, retainID=false){await exec(process.execPath,['scripts/test-hosted-hydra.mjs',base,'--prepare-race',...(retainID?['--retain-id-token']:[])],{timeout:120000});return JSON.parse(await readFile(resolve(base,'race-fixture.json'),'utf8'));}
async function token(issuer,refresh){const secret=(await readFile(resolve(root,'client-secret'),'utf8')).trim();return fetch(issuer+'/oauth2/token',{method:'POST',headers:{authorization:'Basic '+Buffer.from('mapi-hydra-132-rp:'+secret).toString('base64')},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:refresh}),signal:AbortSignal.timeout(45000)});}
async function logoutA(){if(!original)return;const r=await fetch(new URL(appOld.vars.MAPI_APP_ORIGIN).origin+'/logout',{method:'POST',headers:{cookie:original.cookie,origin:new URL(appOld.vars.MAPI_APP_ORIGIN).origin},body:new URLSearchParams({csrf:original.csrf}),redirect:'manual',signal:AbortSignal.timeout(30000)});if(r.status!==303)throw Error('original synthetic session cleanup failed');}
async function waitReady(){for(let i=0;i<60;i++){try{const r=await fetch(origin+'/_proof/cleanup',{signal:AbortSignal.timeout(5000)});if(r.headers.get('x-proof-ready')==='1')return;}catch{}await new Promise(resolve=>setTimeout(resolve,1000));}throw Error('temporary app not ready');}
try {
 phase='compile scoped fixture';await exec('go',['-C',resolve(root),'build','-o',databaseHelper,resolve('scripts/hydra-large-fixture.go')],{env:{...process.env,GOTOOLCHAIN:'go1.26.9'},timeout:120000});
 phase='deploy temporary app';appDeployed=true;await deploy(app,appPath,appSecrets);await waitReady();
 phase='provision temporary project';project=(await admin('/_mapi/admin/init',{name:'Synthetic isolation project'})).projectId;assert(project);state.project=project;await save();
 await admin('/_mapi/admin/users',{email:`isolation-${random()}@example.test`,password:`Synthetic-${random()}!`});
 phase='provision test user credentials';
 // Save credentials before creating a user so interrupted tests remain recoverable.
 const email=`large-${random()}@example.test`,password=`Synthetic-${random()}!`;
 user=await admin('/_mapi/admin/users',{email,password}); user={...user,email,password,projectId:project};state.userId=user.userId;await save();
 await writeFile(resolve(dir,'app/.mapi/test-user.json'),JSON.stringify(user),{mode:0o600});
 phase='deploy temporary engine';engine.vars.HYDRA_ISSUER=`${origin}/oauth/${project}`;engineDeployed=true;await deploy(engine,engPath,engSecrets);
 app.vars={...app.vars,MAPI_HYDRA_ENABLED:'1',HYDRA_ISSUER:engine.vars.HYDRA_ISSUER};app.services=[{binding:'HYDRA_ISSUER_WORKER',service:engineName,entrypoint:'HydraIssuer'}];await deploy(app,appPath,appSecrets);ready=true;
 phase='prepare original and temporary OAuth journeys';
 const a=resolve(dir,'original');await mkdir(resolve(a,'app/.mapi'),{recursive:true});await copyFile(resolve(root,'app/wrangler.json'),resolve(a,'app/wrangler.json'));await copyFile(resolve(root,'app/.mapi/test-user.json'),resolve(a,'app/.mapi/test-user.json'));await copyFile(resolve(root,'client-secret'),resolve(a,'client-secret'));
 original=await journey(a);state.original=original;await save();
 const second=await journey(dir,true);real=await inspect(second.refresh);assert.equal(real.ProjectID,project);assert.equal(real.UserID,user.userId);state.real=real;await save();
 const parts=second.idToken.split('.'), header=JSON.parse(Buffer.from(parts[0],'base64url')), claims=JSON.parse(Buffer.from(parts[1],'base64url'));
 const keyset=await (await fetch(second.issuer+'/.well-known/jwks.json')).json(), jwk=keyset.keys.find(key=>key.kid===header.kid);
 assert(jwk && header.alg==='RS256','cached Hydra verification key unavailable');
 const verifyCached=()=>verify('RSA-SHA256',Buffer.from(`${parts[0]}.${parts[1]}`),createPublicKey({key:jwk,format:'jwk'}),Buffer.from(parts[2],'base64url'));
 assert(verifyCached(),'initial cached-key verification failed');
 const bIdentity={projectId:project,userId:user.userId,sessionId:real.SessionID,issuer:real.Issuer};
 phase='cross-project OAuth rejection';
 assert((await token(second.issuer,original.refresh)).status>=400,'project B accepted project A refresh');
 assert((await token(original.issuer,second.refresh)).status>=400,'project A accepted project B refresh');
 let aRefresh=await token(original.issuer,original.refresh);assert.equal(aRefresh.status,200,'project A refresh after cross use');original.refresh=(await aRefresh.json()).refresh_token;
 let bRefresh=await token(second.issuer,second.refresh);assert.equal(bRefresh.status,200,'project B refresh after cross use');second.refresh=(await bRefresh.json()).refresh_token;
 phase='seed bounded history';seeded=true;state.seeded=true;await save();await fixture('seed');
 for(let base=0;base<state.count;base+=8) await Promise.all(Array.from({length:Math.min(8,state.count-base)},(_,j)=>control('link',identity(base+j),grant(base+j))));
 phase='full large-user deletion';const started=Date.now();let posts=0,done=false;
 while(!done && posts++<100){const r=await call('/_mapi/admin/hydra/delete',{kind:'user',id:user.userId});if(r.status===204)done=true;else if(![202,503].includes(r.status))throw Error(`deletion status ${r.status}`);}
 if(!done)throw Error('deletion did not complete');const elapsedMs=Date.now()-started;
 const denied=await token(second.issuer,second.refresh);assert(denied.status>=400,'deleted user refresh accepted');
 assert(claims.iss===second.issuer && claims.exp > Date.now()/1000 && verifyCached(),'cached unexpired ID token verification failed after deletion');
 aRefresh=await token(original.issuer,original.refresh);assert.equal(aRefresh.status,200,'other project refresh after deletion');original.refresh=(await aRefresh.json()).refresh_token;
 for(let i=0;i<state.count;i++){const f=await control('state',identity(i));assert.equal(f.closed,1,'history fence remained open');}
 console.log(JSON.stringify({twoProjectJourneys:true,crossIssuerRefreshDenied:true,unrelatedProjectRefresh:true,realGrantDeniedAfterDeletion:true,cachedIdSignatureStillValid:true,syntheticHistoricalSessions:state.count,operatorPosts:posts,elapsedMs}));
} catch(e){console.error(`Hosted isolation/large deletion failed at ${phase}: ${e.message}`);process.exitCode=1;}
finally {
 let cleanup=true;
 try {await logoutA();}catch{cleanup=false;console.error('Original synthetic session cleanup requires retry.');}
 if(ready && user && project){
  const ids=Array.from({length:seeded?state.count:0},(_,i)=>identity(i));if(real)ids.push({projectId:project,userId:user.userId,sessionId:real.SessionID,issuer:real.Issuer});
  try {
   for(let b=0;b<ids.length;b+=8)await Promise.all(ids.slice(b,b+8).map(id=>control('close',id)));
   let pending=ids;for(let retry=0;retry<90 && pending.length;retry++){
    const checks=[];for(let b=0;b<pending.length;b+=8)checks.push(...await Promise.all(pending.slice(b,b+8).map(async id=>({id,state:await control('state',id)}))));
    pending=checks.filter(x=>x.state.cleanup_done!==1).map(x=>x.id);if(pending.length)await new Promise(resolve=>setTimeout(resolve,1000));
   }
   if(pending.length)throw Error('synthetic fence cleanup pending');
   for(let b=0;b<ids.length;b+=8)await Promise.all(ids.slice(b,b+8).map(id=>control('purge',id)));
   await fixture('cleanup');
  } catch {cleanup=false;console.error('Synthetic fence or database cleanup requires retry.');}
 }
 if(appDeployed && cleanup){try{const r=await call('/_proof/cleanup',{},proof);if(!r.ok)throw Error();}catch{cleanup=false;console.error('Synthetic project storage cleanup requires retry.');}}
 if(cleanup){for(const [created,path] of [[engineDeployed,engPath],[appDeployed,appPath]])if(created)try{await exec('npx',['wrangler','delete','--config',path,'--force'],{timeout:120000});}catch{cleanup=false;console.error('Synthetic Worker deletion requires retry.');}}
 if(cleanup)await rm(dir,{recursive:true,force:true});else{console.error(`Private cleanup state retained at ${dir}.`);process.exitCode=1;}
}
