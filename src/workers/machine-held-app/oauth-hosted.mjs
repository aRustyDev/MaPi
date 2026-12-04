// Explicit, bounded hosted fixture driver. The only network destination is the
// gated numeric-loopback relay. This creates persistent synthetic users and clients.
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { request as httpRequest } from 'node:http';
import { resolve } from 'node:path';
import { lstat } from 'node:fs/promises';
import { readProtectedJson } from './protected-json.mjs';
import { evidenceScope } from './evidence.js';

if (process.argv.length > 3) throw Error('Optional argument: protected machine credential JSON path');
const dir=resolve('.mapi/machine-held-private');
async function protectedFile(path){const info=await lstat(path);if (!info.isFile() || (info.mode & 0o077)!==0) throw Error('Protected file must be a private regular file');return readProtectedJson(path);}
function parseBody(body){try{return JSON.parse(body);}catch{throw Error('Invalid fixture response');}}
const [fixtures,owner,relay]=await Promise.all(['fixtures.json','app-scoped.json','relay-token.json'].map(name=>protectedFile(resolve(dir,name))));
const scope=evidenceScope(owner.MAPI_MACHINE_EVIDENCE_SCOPE);
if (!scope || !Array.isArray(fixtures) || fixtures.length!==2 || scope.some((row,i)=>row.projectId!==fixtures[i]?.projectId) || typeof owner.MAPI_OPERATOR_TOKEN!=='string' || !owner.MAPI_OPERATOR_TOKEN || !/^[a-f0-9]{64}$/.test(relay.token)) throw Error('Invalid protected fixture configuration');
const machine=process.argv[2] ? await protectedFile(resolve(process.argv[2])) : null;
if (machine && (!Array.isArray(machine.credentials) || machine.credentials.length!==2 || !machine.credentials.every(c=>typeof c==='string' && /^[^\s,]{1,4096}$/.test(c)))) throw Error('Invalid protected machine credentials');
function call(index,path,{method='GET',headers={},body=''}={}) {
 if (!Number.isInteger(index) || index<0 || index>1 || typeof path!=='string' || !path.startsWith('/') || Buffer.byteLength(body)>65536) throw Error('Invalid request');
 return new Promise((done,fail)=>{
  const req=httpRequest({hostname:'127.0.0.1',port:8788,path:`/${index?'b':'a'}${path}`,method,headers:{...headers,'x-fixture-gate':relay.token},agent:false,timeout:30000},res=>{
   const chunks=[];let size=0;res.on('data',chunk=>{size+=chunk.length;if(size>131072)res.destroy(Error('Response limit'));else chunks.push(chunk);});res.on('error',()=>fail(Error('Relay response failed')));res.on('end',()=>done({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks).toString('utf8')}));
  });req.on('timeout',()=>req.destroy(Error('Relay timeout')));req.on('error',()=>fail(Error('Relay request failed')));req.end(body);
 });
}
async function identity(){return new Promise((done,fail)=>{const req=httpRequest({hostname:'127.0.0.1',port:8788,path:'/identity',headers:{'x-fixture-gate':relay.token},agent:false,timeout:30000},res=>{let data='';res.on('data',c=>{data+=c;if(data.length>4096)res.destroy();});res.on('end',()=>{try{done(res.statusCode===200&&JSON.parse(data).service==='mapi-machine-held-private-staging');}catch{done(false);}});res.on('error',fail);});req.on('timeout',()=>req.destroy());req.on('error',()=>fail(Error('Relay identity unavailable')));req.end();});}
if (!await identity()) throw Error('Held relay identity mismatch');
const admin=(i,path,body)=>call(i,path,{method:'POST',headers:{authorization:`Bearer ${owner.MAPI_OPERATOR_TOKEN}`,'content-type':'application/json'},body:JSON.stringify(body)});
const projects=[];
for(const [i,row] of scope.entries()){
 const suffix=randomBytes(12).toString('hex'),email=`oauth-${suffix}@example.test`,password=`Fixture-${randomBytes(24).toString('base64url')}!`,redirect=`https://rp-${suffix}.example.invalid/callback`;
 assert.equal((await admin(i,'/_mapi/admin/users',{email,password})).status,200,'user provisioning');
 assert.equal((await admin(i,'/_mapi/admin/oidc/init',{})).status,200,'issuer initialization');
 const registered=await admin(i,'/_mapi/admin/oidc/clients',{document:{slug:`oauth-${suffix}`,name:'Synthetic OAuth fixture',clients:[{slug:'web',type:'confidential',grant_types:['authorization_code','refresh_token'],redirect_uris:[redirect]}]}});
 assert.equal(registered.status,200,'client registration');const secret=parseBody(registered.body).Secrets?.[0];if (!secret?.ClientID || !secret?.Secret) throw Error('Missing client credential');
 projects.push({...row,index:i,email,password,redirect,clientId:secret.ClientID,secret:secret.Secret});
}
assert.notEqual(projects[0].clientId,projects[1].clientId,'distinct clients');
async function ownerEvidence(){
 const observed=await Promise.all([call(0,'/evidence'),call(1,'/evidence')]);
 for(const row of observed)assert.equal(row.status,200,'owner evidence');
 return observed.map(row=>parseBody(row.body));
}
const verifier=randomBytes(48).toString('base64url'), challenge=createHash('sha256').update(verifier).digest('base64url');
const basic=c=>`Basic ${Buffer.from(`${encodeURIComponent(c.clientId)}:${encodeURIComponent(c.secret)}`).toString('base64')}`;
for(const [i,p] of projects.entries()){
 const params=new URLSearchParams({client_id:p.clientId,redirect_uri:p.redirect,response_type:'code',scope:'openid offline_access',state:'synthetic-state',nonce:'synthetic-nonce',code_challenge:challenge,code_challenge_method:'S256'});
 const auth=await call(i,`/oauth/${p.projectId}/authorize?${params}`);assert.equal(auth.status,302,'authorize');
 const handle=new URL(auth.headers.location).searchParams.get('mapi_oauth'),binding=auth.headers['set-cookie']?.[0]?.split(';')[0];if(!handle||!binding)throw Error('Invalid authorization redirect');
 let flowCookie='';
 async function flow(method,path,body){const headers={accept:'application/json',origin:p.origin};if(flowCookie)headers.cookie=flowCookie;if(body!==undefined)headers['content-type']='application/json';const result=await call(i,`/__nextgen${path}`,{method,headers,body:body===undefined?'':JSON.stringify(body)});if(result.status<200||result.status>=300)throw Error('Login flow failed');const c=(result.headers['set-cookie']??[]).find(v=>v.startsWith('_zflow='));if(c)flowCookie=c.split(';')[0];return {...result,data:result.body?parseBody(result.body):null};}
 let current=(await flow('POST','/flows',{project_id:p.projectId,purpose:'login'})).data;
 for(let hop=0;hop<6&&!current.handoff_token;hop++){const fields={};for(const field of current.step.fields??[]){const name=field.name.split(/[#/.]/).at(-1).toLowerCase();if(name==='email')fields[field.name]=p.email;else if(name==='password')fields[field.name]=p.password;else throw Error('Unsupported login field');}current=(await flow('POST',`/flows/${encodeURIComponent(current.id)}/submit`,{action:'submit',fields,...(current.session_token?{session_token:current.session_token}:{})})).data;}
 if(!current.handoff_token)throw Error('Login handoff missing');
 const session=await flow('POST',`/sessions/exchange?project_id=${encodeURIComponent(p.projectId)}`,{handoff_token:current.handoff_token});const sessionCookie=session.headers['set-cookie']?.[0]?.split(';')[0];if(!sessionCookie)throw Error('Session cookie missing');const cookie=`${sessionCookie}; ${binding}`;
 const operator={authorization:`Bearer ${owner.MAPI_OPERATOR_TOKEN}`};
 const statusPath='/_mapi/admin/status';
 assert.equal((await call(i,statusPath,{headers:operator})).status,200,'operator Admin path');
 assert.equal((await call(i,'/app',{headers:{cookie:sessionCookie}})).status,200,'browser Admin path');
 const adminBefore=await ownerEvidence();
 assert.equal((await call(i,statusPath)).status,404,'missing operator credential');
 assert.equal((await call(i,statusPath,{headers:{cookie:sessionCookie}})).status,404,'browser session on operator path');
 assert.equal((await call(i,statusPath,{headers:{...operator,cookie:sessionCookie}})).status,400,'mixed operator and session');
 if(machine) assert.equal((await call(i,statusPath,{headers:{authorization:`Bearer ${machine.credentials[i]}`}})).status,404,'machine bearer on operator path');
 assert.deepEqual(await ownerEvidence(),adminBefore,'Admin rejection effects');
 const page=await call(i,`/oauth/continue?request=${encodeURIComponent(handle)}`,{headers:{cookie}});const csrf=page.body.match(/name="csrf" value="([^"]+)"/)?.[1];if(page.status!==200||!csrf)throw Error('Continuation unavailable');
 const completed=await call(i,'/oauth/continue',{method:'POST',headers:{cookie,origin:p.origin,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({request:handle,csrf}).toString()});assert.equal(completed.status,303,'continuation');const location=new URL(completed.headers.location),code=location.searchParams.get('code');if(!code||location.searchParams.get('state')!=='synthetic-state')throw Error('Invalid authorization response');
 const body=new URLSearchParams({grant_type:'authorization_code',code,redirect_uri:p.redirect,code_verifier:verifier}).toString();
 const exchange=(target,client)=>call(target.index,`/oauth/${target.projectId}/token`,{method:'POST',headers:{authorization:basic(client),'content-type':'application/x-www-form-urlencoded'},body});
 assert.equal((await exchange(projects[1-i],p)).status,400,'cross-project exchange');assert.equal((await exchange(p,projects[1-i])).status,400,'wrong client exchange');assert.equal((await exchange(p,{...p,secret:'wrong-secret'})).status,400,'wrong secret exchange');
 const mixedBefore=await ownerEvidence();
 assert.equal((await call(i,`/oauth/${p.projectId}/token`,{method:'POST',headers:{authorization:basic(p),cookie:sessionCookie,'content-type':'application/x-www-form-urlencoded'},body})).status,400,'mixed OAuth client and session');
 assert.deepEqual(await ownerEvidence(),mixedBefore,'mixed OAuth rejection effects');
 const good=await exchange(p,p);assert.equal(good.status,200,'valid exchange');const tokens=parseBody(good.body);if(!tokens.access_token||!tokens.id_token||!tokens.refresh_token)throw Error('Incomplete token response');assert.equal((await exchange(p,p)).status,400,'code replay');
 assert.equal((await call(i,`/oauth/${p.projectId}/userinfo`,{headers:{authorization:`Bearer ${tokens.access_token}`}})).status,200,'userinfo');assert.equal((await call(1-i,`/oauth/${projects[1-i].projectId}/userinfo`,{headers:{authorization:`Bearer ${tokens.access_token}`}})).status,401,'cross-project userinfo');
 if(machine){const path='/_mapi/machine/project/status';assert.equal((await call(i,path,{headers:{authorization:`Bearer ${machine.credentials[i]}`}})).status,200,'machine bearer');assert.equal((await call(1-i,path,{headers:{authorization:`Bearer ${machine.credentials[i]}`}})).status,401,'foreign machine bearer');assert.equal((await call(i,path,{headers:{authorization:`Bearer ${machine.credentials[i]}`,cookie:sessionCookie}})).status,400,'mixed machine credentials');assert.equal((await call(i,path,{headers:{authorization:`Bearer ${tokens.access_token}`}})).status,401,'OAuth bearer on machine route');assert.equal((await call(i,path,{headers:{authorization:`Bearer ${tokens.access_token}`,cookie:sessionCookie}})).status,400,'mixed OAuth credentials');}
}
console.log(JSON.stringify({oauthProjects:2,authorizationCodeExchanges:2,adminOperatorAllows:2,adminBrowserAllows:2,adminRejectedWithoutEffects:machine?8:6,mixedOAuthRejectedWithoutEffects:2,machineCredentialCrossChecks:Boolean(machine)}));
