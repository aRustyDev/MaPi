// Two uniquely named disposable Postgres containers; no hosted resources.
import assert from 'node:assert/strict';
import {randomBytes, createHash} from 'node:crypto';
import {execFileSync, spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {build} from 'esbuild';
import {Miniflare, convertV4MiniflareOptions} from 'miniflare';
import pg from 'pg';
import {cleanupAll, waitForVerifier} from './origin-outage-helpers.mjs';
import {createOriginUnavailable,createDisposablePostgresController} from './qualification-origin-outage.mjs';

const workerBuild=process.env.KRATOS_WORKER_BUILD, binary=process.env.MAPI_KRATOS_BINARY;
if (!workerBuild || !binary) throw Error('Set KRATOS_WORKER_BUILD and MAPI_KRATOS_BINARY to local pinned artifacts');
const version=execFileSync(binary,['version'],{encoding:'utf8',env:{PATH:process.env.PATH,HOME:process.env.HOME}});
assert.match(version,/v26\.2\.0/); assert.match(version,/9d7085948039ffb8960160d4979f71527b5cf4d5/);
const root=await mkdtemp(join(tmpdir(),'mapi-outage-')); const suffix=randomBytes(12).toString('hex');
const names=[`mapi-outage-${suffix}`,`mapi-outage-neighbor-${suffix}`];
const password=randomBytes(20).toString('hex'), secret=randomBytes(32).toString('hex'), cipher=randomBytes(16).toString('hex');
const minimal={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR};
const docker=(...args)=>execFileSync('docker',args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],env:minimal}).trim();
const procs=[], createdIds=[]; let runtime, verifier, failure;
const wait=async (f,label)=>{for(let i=0;i<150;i++){try {if(await f())return;}catch{} await new Promise(r=>setTimeout(r,100));} throw Error(label+' did not become ready');};
const {createServer}=await import('node:net');
const port=async()=>{const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;};
const getPort=(name,port)=>Number(docker('port',name,`${port}/tcp`).split(':').at(-1));
const count=name=>Number(docker('exec',name,'psql','-U','kratos','-d','kratos','-At','-c','SELECT count(*) FROM sessions'));
try {
  const fixedPorts=[await port(),await port()]; assert.notEqual(...fixedPorts);
  for (const [i,name] of names.entries()) { const id=docker('run','-d','--name',name,'--label','mapi.fixture=origin-outage-227','--label',`mapi.run=${suffix}`,'-e','POSTGRES_USER=kratos','-e',`POSTGRES_PASSWORD=${password}`,'-e','POSTGRES_DB=kratos','-p',`127.0.0.1:${fixedPorts[i]}:5432`,'postgres:17-alpine'); assert.match(id,/^[a-f0-9]{64}$/);createdIds.push(id); }
  for (const name of createdIds) await wait(()=>{try{return docker('exec',name,'pg_isready','-U','kratos')!=='';}catch{return false;}},name);
  const ports=createdIds.map(n=>getPort(n,5432)); assert.notEqual(ports[0],ports[1]);
  const dsns=ports.map(p=>`postgres://kratos:${password}@127.0.0.1:${p}/kratos?sslmode=disable`);
  const schema=resolve('src/experiments/kratos-workers-poc/identity.schema.json');
  const base='http://127.0.0.1:4456';
  const config={version:'v1.3.0',serve:{public:{host:'127.0.0.1',port:0,base_url:base+'/'},admin:{host:'127.0.0.1',port:0}},selfservice:{default_browser_return_url:base+'/welcome',allowed_return_urls:[base],methods:{password:{enabled:true}},flows:{login:{ui_url:base+'/login',lifespan:'5m'},error:{ui_url:base+'/error'},registration:{ui_url:base+'/registration'},settings:{ui_url:base+'/settings'},recovery:{ui_url:base+'/recovery'},verification:{ui_url:base+'/verification'},logout:{after:{default_browser_return_url:base+'/login'}}}},identity:{default_schema_id:'default',schemas:[{id:'default',url:'file://'+schema}]},hashers:{algorithm:'argon2'},log:{level:'error',leak_sensitive_values:false}};
  const loginPassword='synthetic-password-72!';
  for(let i=0;i<2;i++) {
    const publicPort=await port(), adminPort=await port(); config.serve.public.port=publicPort; config.serve.admin.port=adminPort; config.serve.admin.base_url=`http://127.0.0.1:${adminPort}/`;
    const file=join(root,`kratos-${i}.json`); await writeFile(file,JSON.stringify(config),{mode:0o600});
    const env={...minimal,DSN:dsns[i],SECRETS_COOKIE:secret,SECRETS_CIPHER:cipher};
    execFileSync(binary,['migrate','sql','-c',file,'-e','--yes'],{env,stdio:'ignore',timeout:60000});
    const child=spawn(binary,['serve','-c',file,'--dev'],{env,stdio:'ignore'});procs.push(child);
    await wait(async()=> (await fetch(`http://127.0.0.1:${publicPort}/health/ready`)).ok,'stock Kratos');
    const created=await fetch(`http://127.0.0.1:${adminPort}/identities`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({schema_id:'default',traits:{email:'fixture@example.invalid'},credentials:{password:{config:{password:loginPassword}}}})}); assert.equal(created.status,201);
  }
  const verifierPort=await port();
  verifier=spawn(join(workerBuild,'kratos-verifier'),[],{env:{...minimal,VERIFIER_ADDRESS:`127.0.0.1:${verifierPort}`},stdio:'ignore'});
  await waitForVerifier(verifier,verifierPort);
  const modules=await Promise.all(['worker.mjs','runtime.mjs','runtime-memory.mjs','telemetry.mjs','wasm_exec.js','sql.js'].map(async path=>({type:'ESModule',path,contents:await readFile(join(workerBuild,path),'utf8')})));
  for(const path of ['identity.schema.txt','kratos.memory.txt']) modules.push({type:'Text',path,contents:await readFile(join(workerBuild,path),'utf8')});
  const wasm=await readFile(join(workerBuild,'kratos.wasm'));modules.push({type:'CompiledWasm',path:'kratos.wasm',contents:wasm});
  const fixture=(await build({entryPoints:['src/workers/kratos/origin-outage-fixture.mjs'],bundle:true,write:false,format:'esm',platform:'browser',external:['cloudflare:workers']})).outputFiles[0].text;
  const workers=[{name:'router',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'router.mjs',contents:`export default {fetch(req,env){return (new URL(req.url).hostname==='a.example.invalid'?env.A:env.B).fetch(req);}}`}],serviceBindings:{A:'caller-a',B:'caller-b'}},{name:'verifier',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'verifier.mjs',contents:`export default {fetch(req){return fetch(new Request('http://127.0.0.1:${verifierPort}'+new URL(req.url).pathname,req));}}`}] }];
  for(let i=0;i<2;i++) {
    const lane=i?'b':'a';
    workers.push({name:`engine-${lane}`,compatibilityDate:'2026-11-25',modules,hyperdrives:{KRATOS_POSTGRES:dsns[i]},serviceBindings:{KRATOS_VERIFIER:'verifier'},bindings:{KRATOS_PUBLIC_URL:base,KRATOS_UI_URL:base,KRATOS_SECRET:secret,KRATOS_FIXTURE:'false',KRATOS_ENABLED:'true'}});
    workers.push({name:`caller-${lane}`,compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'fixture.mjs',contents:fixture}],durableObjects:{SESSIONS:{className:'SessionStore',useSQLite:true},BROWSER:{className:'OutageBrowser',useSQLite:true}},serviceBindings:{ENGINE:`engine-${lane}`},bindings:{PROJECT:`project-${lane}`,ORIGIN:`https://${lane}.example.invalid`}});
  }
  const runtimeOptions=convertV4MiniflareOptions({host:'127.0.0.1',port:0,durableObjectsPersist:join(root,'state'),telemetry:{enabled:false},workers});
  runtime=new Miniflare(runtimeOptions); await runtime.ready;
  const call=async(lane,path,body,cookie='')=>{const origin=`https://${lane}.example.invalid`;return runtime.dispatchFetch(origin+path,{method:body?'POST':'GET',headers:{origin,...(body?{'content-type':'application/json'}:{}),...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});};
  async function start(lane){const r=await call(lane,'/__nextgen/flows',{project_id:`project-${lane}`,purpose:'login'});assert.equal(r.status,201);return {id:(await r.json()).id,cookie:r.headers.get('set-cookie').split(';')[0]};}
  const submit=(lane,flow)=>call(lane,`/__nextgen/flows/${flow.id}/submit`,{action:'submit',fields:{identifier:'fixture@example.invalid',password:loginPassword}},flow.cookie);
  async function login(lane){const f=await start(lane), r=await submit(lane,f);assert.equal(r.status,200);const data=await r.json();const exchange=await call(lane,`/__nextgen/sessions/exchange?project_id=project-${lane}`,{handoff_token:data.handoff_token},f.cookie);assert.equal(exchange.status,200);return exchange.headers.get('set-cookie').split(';')[0];}
  const a=await login('a'), b=await login('b'), pending=await start('a');
  const status=async(lane,cookie)=>(await (await call(lane,'/session',null,cookie)).json()).status;
  const run=suffix,uuid='11111111-1111-1111-1111-111111111111';
  // This local test has no hosted tunnel: pin readback is deliberately a stub.
  const dockerHost=docker('context','inspect','--format','{{.Endpoints.docker.Host}}');assert.ok(dockerHost.startsWith('unix://'));
  const pin={confirmation:'disposable-kratos-origin-outage-227',containerId:createdIds[0],run,containerName:`mapi-outage-${run}`,dockerSocket:dockerHost.slice('unix://'.length),port:ports[0],hostname:`db-${run}.outage.invalid`,tunnel:uuid,vpcService:uuid,ca:uuid,hyperdrive:'c'.repeat(32),neighborHyperdrive:'d'.repeat(32),engineVersionDigest:'e'.repeat(64),neighborVersionDigest:'f'.repeat(64)};
  let passwordHttpStatus;
  const outage=createOriginUnavailable({pin,verifyPin:async()=>true,
    controller:createDisposablePostgresController(pin),
    session:async lane=>({status:await status(lane?'b':'a',lane?b:a)}),preparePassword:async()=>pending,
    password:async flow=>{const failed=await submit('a',flow),data=await failed.json();passwordHttpStatus=failed.status;assert.ok([502,503].includes(failed.status));assert.equal(data.code,'flow.unavailable');assert.equal(data.handoff_token,undefined);assert.equal(failed.headers.get('set-cookie'),null);return {status:'unavailable',sessionIssued:false};},
    sessionCount:async()=>count(createdIds[0]),
    waitReady:async()=>{await wait(()=>{try{return docker('exec',createdIds[0],'pg_isready','-U','kratos')!=='';}catch{return false;}},'restored PostgreSQL');assert.equal(getPort(createdIds[0],5432),ports[0]);const direct=new pg.Client({connectionString:dsns[0],connectionTimeoutMillis:5000});try{await direct.connect();await direct.query('SELECT 1');}finally{await direct.end();}},
  });
  const result=await outage();
  console.log(JSON.stringify({...result,passwordHttpStatus,recovery:'same-runtime',wasmSha256:createHash('sha256').update(wasm).digest('hex')}));
} catch(error) { failure=error; } finally {
  try { await cleanupAll([
    () => runtime?.dispose(),
    ...[...procs,...(verifier?[verifier]:[])].map(child => async () => {
      if(child.exitCode===null && child.signalCode===null && child.pid) {const done=once(child,'exit');child.kill('SIGTERM');await done;}
    }),
    ...createdIds.map(id => () => docker('rm','-f','-v',id)),
    () => rm(root,{recursive:true,force:true}),
  ]); } catch(error) {
    if(failure) throw new AggregateError([failure,error],'Outage fixture and cleanup failed');
    throw error;
  }
}
if(failure) throw failure;
