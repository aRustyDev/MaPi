// Disposable native stock Kratos browser flow and local workerd; synthetic data only.
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtemp,readFile,rm,writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';
import { request as playwright } from 'playwright';
import { Miniflare,convertV4MiniflareOptions } from 'miniflare';
const [dirArg,binary]=process.argv.slice(2); if(!dirArg || !binary) throw Error('usage: stock-browser.test.mjs <worker-build> <stock-kratos>');
const dir=resolve(dirArg), temp=await mkdtemp(join(tmpdir(),'mapi-cookie-stock-')); let kratos,mf;
async function port(){const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
try {
 assert.equal(createHash('sha256').update(await readFile(binary)).digest('hex'),'d925cc8ecc2237d79c11c37d755ef7861748c6aceff697f6b16e0a00c3b369d4');
 const version=execFileSync(binary,['version'],{encoding:'utf8'});assert.match(version,/v26\.2\.0/);assert.match(version,/9d7085948039ffb8960160d4979f71527b5cf4d5/);
 const pub=await port(),admin=await port(), publicURL=`http://127.0.0.1:${pub}`,adminURL=`http://127.0.0.1:${admin}`;
 const schema=new URL('../../kratos-workers-poc/identity.schema.json',import.meta.url).pathname;
 const config={version:'v1.3.0',serve:{public:{host:'127.0.0.1',port:pub,base_url:publicURL+'/'},admin:{host:'127.0.0.1',port:admin,base_url:adminURL+'/'}},selfservice:{default_browser_return_url:publicURL+'/welcome',allowed_return_urls:[publicURL],methods:{password:{enabled:true}},flows:{error:{ui_url:publicURL+'/error'},login:{ui_url:publicURL+'/login',lifespan:'5m'},registration:{ui_url:publicURL+'/registration'},settings:{ui_url:publicURL+'/settings'},recovery:{ui_url:publicURL+'/recovery'},verification:{ui_url:publicURL+'/verification'},logout:{after:{default_browser_return_url:publicURL+'/login'}}}},identity:{default_schema_id:'default',schemas:[{id:'default',url:'file://'+schema}]},hashers:{algorithm:'argon2'},log:{level:'error',leak_sensitive_values:false}};
 const configFile=join(temp,'config.json');await writeFile(configFile,JSON.stringify(config));
 const secret=randomBytes(32).toString('hex'), db=join(temp,'stock.sqlite');
 const env={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR,DSN:`sqlite://${db}?_fk=true`,SECRETS_COOKIE:secret,SECRETS_CIPHER:randomBytes(16).toString('hex')};
 execFileSync(binary,['migrate','sql','-c',configFile,'-e','--yes'],{env,stdio:'ignore',timeout:30000});
 kratos=spawn(binary,['serve','-c',configFile,'--dev'],{env,stdio:'ignore'});
 let ready=false;for(let i=0;i<100;i++){try{if((await fetch(publicURL+'/health/ready')).ok){ready=true;break;}}catch{} if(kratos.exitCode!==null)break;await new Promise(r=>setTimeout(r,100));}assert(ready);
 const password='synthetic-password-123!';const created=await fetch(adminURL+'/identities',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({schema_id:'default',traits:{email:'synthetic@example.invalid'},credentials:{password:{config:{password}}}})});assert.equal(created.status,201);
 async function signIn(){
  const client=await playwright.newContext({baseURL:publicURL});try{
   const init=await client.get('/self-service/login/browser',{maxRedirects:0});assert.equal(init.status(),303);
   const flowId=new URL(init.headers().location,publicURL).searchParams.get('flow');assert(flowId);
   const flowResponse=await client.get('/self-service/login/flows?id='+encodeURIComponent(flowId));assert.equal(flowResponse.status(),200);const flow=await flowResponse.json();
   const csrf=flow.ui.nodes.find(n=>n.attributes?.name==='csrf_token')?.attributes?.value;assert(csrf);
   const login=await client.post('/self-service/login?flow='+encodeURIComponent(flowId),{form:{method:'password',identifier:'synthetic@example.invalid',password,csrf_token:csrf},maxRedirects:0});assert([200,302,303].includes(login.status()));
   const who=await client.get('/sessions/whoami');assert.equal(who.status(),200);const session=await who.json();
   const cookies=(await client.storageState()).cookies.filter(c=>c.name==='ory_kratos_session');assert.equal(cookies.length,1);
   const digest=execFileSync('python3',['-c',"import sqlite3,sys,hashlib; c=sqlite3.connect(sys.argv[1]); r=c.execute('select token from sessions where id=?', (sys.argv[2],)).fetchone(); print(hashlib.sha256(r[0].encode()).hexdigest())",db,session.id],{encoding:'utf8'}).trim();
   return {cookie:'ory_kratos_session='+cookies[0].value,digest};
  }finally{await client.dispose();}
 }
 const first=await signIn(),second=await signIn();assert.notEqual(first.digest,second.digest);
 const modules=await Promise.all(['worker.mjs','wasm_exec.js'].map(async path=>({type:'ESModule',path,contents:await readFile(join(dir,path),'utf8')})));modules.push({type:'CompiledWasm',path:'cookie.wasm',contents:await readFile(join(dir,'cookie.wasm'))});
 const scope={projectId:'project-a',orgId:'org-a',database:'db-a',origin:'https://a.example.invalid',objectName:'owner',generation:1,schemaId:'default',schemaVersion:1};
 const newer=randomBytes(32).toString('hex');const common={KRATOS_COOKIE_NAME:'ory_kratos_session',COOKIE_SCOPE:scope,KRATOS_COOKIE_PROFILE:'stage-nonpersistent-v1'};
 const engine=(name,keys)=>({name,compatibilityDate:'2026-11-25',modules,bindings:{...common,KRATOS_COOKIE_KEYS:JSON.stringify(keys)}});
 mf=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,telemetry:{enabled:false},workers:[{name:'caller',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'caller.mjs',contents:`export default {async fetch(r,e){const b=await r.json();return Response.json(await e[b.target].verify(b.scope,b.cookie));}};`}],serviceBindings:{MATCH:{name:'match',entrypoint:'KratosCookieDigest'},FOREIGN:{name:'foreign',entrypoint:'KratosCookieDigest'}}},engine('match',[newer,secret]),engine('foreign',[newer])]}));
 const verify=async(target,cookie)=>(await mf.dispatchFetch('http://fixture/',{method:'POST',body:JSON.stringify({target,scope,cookie})})).json();
 assert.deepEqual(await verify('MATCH',first.cookie),{status:'verified',digest:first.digest});
 assert.deepEqual(await verify('MATCH',second.cookie),{status:'verified',digest:second.digest});
 assert.notEqual((await verify('MATCH',second.cookie)).digest,first.digest);
 assert.deepEqual(await verify('FOREIGN',first.cookie),{status:'invalid'});
 assert.deepEqual(await verify('MATCH',first.cookie.slice(0,-2)+'xx'),{status:'invalid'});
 console.log('PASS stock browser-issued cookies and independent session token digests');
} finally {await mf?.dispose();if(kratos && kratos.exitCode===null && kratos.signalCode===null){const done=new Promise(r=>kratos.once('exit',r));kratos.kill('SIGTERM');await done;}await rm(temp,{recursive:true,force:true});}
