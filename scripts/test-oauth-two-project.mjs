// Local synthetic two-origin test of the real app's OAuth ingress. No hosted calls.
// Prerequisites: npm ci; npm run build:oidc; npm run baseline; npm run build:login-assets.
// This checks authorization routing, not a token exchange or a client_credentials grant.
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, randomBytes } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import https from 'node:https';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout } from 'node:timers/promises';
const dir=await mkdtemp(resolve(tmpdir(),'mapi-oauth-two-project-'));
let worker;
async function freePort(){const s=createServer().listen(0,'127.0.0.1');await once(s,'listening');const p=s.address().port;await new Promise(r=>s.close(r));return p;}
try {
 const port=await freePort(), inspector=await freePort();
 const origins=[`https://alpha.example:${port}`,`https://beta.example:${port}`];
 const key=resolve(dir,'key.pem'), cert=resolve(dir,'cert.pem'), vars=resolve(dir,'test.env');
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1'],{stdio:'ignore'});
 const operator=randomBytes(32).toString('base64url');
 const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048,privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
 await writeFile(vars,`MAPI_APP_ORIGIN=${origins[0]}\nMAPI_OPERATOR_TOKEN=${operator}\nMAPI_MASTER_KEY=${Buffer.from(JSON.stringify({id:'master-test',pem:privateKey})).toString('base64')}\nMAPI_LOCAL_TEST=1\n`,{mode:0o600});
 worker=spawn(process.execPath,[resolve('node_modules/wrangler/bin/wrangler.js'),'dev','--local','--config',process.env.MAPI_OAUTH_TEST_CONFIG || 'wrangler.oidc.jsonc','--env','','--env-file',vars,'--ip','127.0.0.1','--port',String(port),'--inspector-port',String(inspector),'--local-protocol','https','--https-key-path',key,'--https-cert-path',cert,'--persist-to',resolve(dir,'storage')],{stdio:['ignore','ignore','inherit'],env:{...process.env,WRANGLER_LOG_PATH:resolve(dir,'wrangler.log'),WRANGLER_SEND_METRICS:'false'}});
 function request(origin,path,{method='GET',headers={},body=''}={}) {return new Promise((done,fail)=>{const req=https.request({hostname:'127.0.0.1',port,path,method,headers:{host:new URL(origin).host,...headers},rejectUnauthorized:false},res=>{const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>done({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks).toString()}));});req.on('error',fail);req.end(body);});}
 let ready=false;for(let i=0;i<100;i++){if(worker.exitCode!==null)throw Error('workerd exited');try{await request(origins[0],'/health');ready=true;break;}catch{await setTimeout(200);}}if(!ready)throw Error('workerd not ready');
 const admin=(origin,path,body)=>request(origin,path,{method:'POST',headers:{authorization:`Bearer ${operator}`,'content-type':'application/json'},body:JSON.stringify(body)});
 const projects=[];
 for(const [i,origin] of origins.entries()){
  const provision=await admin(origins[0],'/_mapi/admin/projects',{name:`Synthetic ${i}`,origin});assert.equal(provision.status,200,`provision ${i}: ${provision.status}`);
  const projectId=JSON.parse(provision.body).projectId;
  const email=`synthetic-${i}@example.test`,password='Synthetic-Passphrase-849!';
  assert.equal((await admin(origin,'/_mapi/admin/users',{email,password})).status,200);
  assert.equal((await admin(origin,'/_mapi/admin/oidc/init',{})).status,200);
  const registration=await admin(origin,'/_mapi/admin/oidc/clients',{document:{slug:`fixture-${i}`,name:'Synthetic client',clients:[{slug:'web',type:'confidential',grant_types:['authorization_code','refresh_token'],redirect_uris:[`https://rp${i}.example/callback`]}]}});
  assert.equal(registration.status,200,`register ${i}: ${registration.status}`);const secret=JSON.parse(registration.body).Secrets[0];assert.ok(secret.ClientID&&secret.Secret);projects.push({origin,projectId,clientId:secret.ClientID,secret:secret.Secret,email,password,redirect:`https://rp${i}.example/callback`});
 }
 assert.notEqual(projects[0].projectId,projects[1].projectId);assert.notEqual(projects[0].clientId,projects[1].clientId);assert.notEqual(projects[0].secret,projects[1].secret);
 const verifier='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-._~';
 const challenge=createHash('sha256').update(verifier).digest('base64url');
 const authorize=(owner,client)=>request(owner.origin,`/oauth/${owner.projectId}/authorize?${new URLSearchParams({client_id:client.clientId,redirect_uri:client.redirect,response_type:'code',scope:'openid offline_access',state:'state',nonce:'nonce',code_challenge:challenge,code_challenge_method:'S256'})}`);
 const basic=c=>`Basic ${Buffer.from(`${encodeURIComponent(c.clientId)}:${encodeURIComponent(c.secret)}`).toString('base64')}`;
 for(const [i,p] of projects.entries()){
  const own=await authorize(p,p);assert.equal(own.status,302,`own authorize ${i}: ${own.status}`);
  const foreign=await authorize(p,projects[1-i]);assert.notEqual(foreign.status,302,`foreign client accepted ${i}`);
  assert.equal((await request(p.origin,`/oauth/${projects[1-i].projectId}/jwks`)).status,404);
  assert.equal((await request(p.origin,`/oauth/${p.projectId}/jwks`)).status,200);
  const handle=new URL(own.headers.location).searchParams.get('mapi_oauth');
  const binding=own.headers['set-cookie'][0].split(';')[0];assert.ok(handle && binding);
  let flowCookie='';
  async function flow(method,path,body){
   const headers={accept:'application/json',origin:p.origin};if(flowCookie)headers.cookie=flowCookie;if(body!==undefined)headers['content-type']='application/json';
   const result=await request(p.origin,`/__nextgen${path}`,{method,headers,body:body===undefined?'':JSON.stringify(body)});
   assert.ok(result.status>=200&&result.status<300,`flow ${method} ${path.split('?')[0]}: ${result.status}`);
   const cookie=(result.headers['set-cookie']??[]).find(v=>v.startsWith('_zflow='));if(cookie)flowCookie=cookie.split(';')[0];
   return {...result,data:result.body?JSON.parse(result.body):null};
  }
  let current=(await flow('POST','/flows',{project_id:p.projectId,purpose:'login'})).data;
  for(let hop=0;hop<6&&!current.handoff_token;hop++){
   const fields={};for(const field of current.step.fields??[]){const name=field.name.split(/[#/.]/).at(-1).toLowerCase();if(name==='email')fields[field.name]=p.email;else if(name==='password')fields[field.name]=p.password;else throw Error(`unexpected flow field ${name}`);}
   current=(await flow('POST',`/flows/${encodeURIComponent(current.id)}/submit`,{action:'submit',fields,...(current.session_token?{session_token:current.session_token}:{})})).data;
  }
  assert.ok(current.handoff_token);const session=await flow('POST',`/sessions/exchange?project_id=${encodeURIComponent(p.projectId)}`,{handoff_token:current.handoff_token});
  const sessionCookie=session.headers['set-cookie'][0].split(';')[0],cookie=`${sessionCookie}; ${binding}`;
  const page=await request(p.origin,`/oauth/continue?request=${encodeURIComponent(handle)}`,{headers:{cookie}});
  const csrf=page.body.match(/name="csrf" value="([^"]+)"/)?.[1];assert.equal(page.status,200);assert.ok(csrf);
  const completed=await request(p.origin,'/oauth/continue',{method:'POST',headers:{cookie,origin:p.origin,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({request:handle,csrf}).toString()});
  assert.equal(completed.status,303);const redirect=new URL(completed.headers.location),code=redirect.searchParams.get('code');assert.ok(code);assert.equal(redirect.searchParams.get('state'),'state');
  const tokenBody=new URLSearchParams({grant_type:'authorization_code',code,redirect_uri:p.redirect,code_verifier:verifier}).toString();
  const exchange=(owner,client)=>request(owner.origin,`/oauth/${owner.projectId}/token`,{method:'POST',headers:{authorization:basic(client),'content-type':'application/x-www-form-urlencoded'},body:tokenBody});
  const cross=await exchange(projects[1-i],p);assert.equal(cross.status,400,`foreign project exchange: ${cross.status}`);
  const wrong=await exchange(p,projects[1-i]);assert.equal(wrong.status,400,`foreign client exchange: ${wrong.status}`);
  const badSecret=await exchange(p,{...p,secret:'wrong-synthetic-secret'});assert.equal(badSecret.status,400,'wrong secret');
  const good=await exchange(p,p);assert.equal(good.status,200,`own exchange: ${good.status}`);const tokens=JSON.parse(good.body);assert.ok(tokens.access_token&&tokens.id_token&&tokens.refresh_token);
  assert.equal((await exchange(p,p)).status,400,'code replay');
  assert.equal((await request(p.origin,`/oauth/${p.projectId}/userinfo`,{headers:{authorization:`Bearer ${tokens.access_token}`}})).status,200);
  assert.equal((await request(projects[1-i].origin,`/oauth/${projects[1-i].projectId}/userinfo`,{headers:{authorization:`Bearer ${tokens.access_token}`}})).status,401);
 }
 console.log('Local real app OAuth: two project authorization codes exchanged, wrong client/project denied, replay denied, and access tokens isolated.');
} finally {if(worker && worker.exitCode===null && worker.signalCode===null){const stopped=once(worker,'exit');worker.kill('SIGTERM');await stopped;}await rm(dir,{recursive:true,force:true});}
