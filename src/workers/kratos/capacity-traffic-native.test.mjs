// Disposable native Kratos, local workerd and real pinned ZITADEL component.
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {createHash,randomBytes} from 'node:crypto';
import {execFileSync,spawn} from 'node:child_process';
import {createServer} from 'node:https';
import {createServer as createHTTPServer} from 'node:http';
import {createServer as socketServer} from 'node:net';
import {createRequire} from 'node:module';
import {mkdtemp,readFile,writeFile,rm,chmod} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {build} from 'esbuild';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {createCapacityTraffic} from './capacity-traffic.mjs';
import {createQualificationFixture} from './qualification-fixture.mjs';
import {item} from './capacity-seed-core.mjs';
import operatorProxy from './capacity-operator-local-proxy.mjs';
import {chromium} from 'playwright';
import {stageASession} from './stage-a-synthetic.mjs';
const require=createRequire(import.meta.url),pkg=require.resolve('@zitadel/components/package.json');
assert.equal(JSON.parse(await readFile(pkg,'utf8')).version,'0.7.0');
const asset=await readFile(join(dirname(pkg),'dist/standalone.mjs'));
assert.equal(createHash('sha256').update(asset).digest('hex'),'4cd4ca98f561ef8d3d9fbc0aea0a8c617ba549291caadcabbd7f9cbfd5271a36');
const binary=process.env.MAPI_KRATOS_BINARY || '/private/tmp/mapi-kratos-stock-v26/kratos';
const expected=process.env.MAPI_KRATOS_BINARY_SHA256 || 'd925cc8ecc2237d79c11c37d755ef7861748c6aceff697f6b16e0a00c3b369d4';
assert.match(expected,/^[a-f0-9]{64}$/);assert.equal(createHash('sha256').update(await readFile(binary)).digest('hex'),expected);
const minimal={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR};const version=execFileSync(binary,['version'],{env:minimal,encoding:'utf8'});assert.match(version,/v26\.2\.0/);assert.match(version,/9d7085948039ffb8960160d4979f71527b5cf4d5/);
const temp=await mkdtemp(join(tmpdir(),'mapi-traffic-native-'));let runtime,traffic;const children=[],servers=[];
async function port(){const s=socketServer();await new Promise((r,j)=>s.once('error',j).listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
async function stop(child){if(child.exitCode!==null||child.signalCode!==null)return;const done=new Promise(r=>child.once('exit',r));child.kill('SIGTERM');await done;}
try {
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',join(temp,'key.pem'),'-out',join(temp,'cert.pem'),'-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,DNS:kratos-secondary.localhost'],{stdio:'ignore'});
  const origins=['https://localhost:18476','https://kratos-secondary.localhost:18477'];
  const manifests=origins.map((_,i)=>({version:1,run:(i?'b':'a').repeat(24),lane:i?'secondary':'primary',project:'proj_'+i,organization:'org_'+i,generation:1,schemaId:'default',schemaVersion:1,network:(i?'2':'1').repeat(8)+'-1111-1111-1111-111111111111',sentinelId:'33333333-3333-3333-3333-333333333333',sentinelMarker:'a'.repeat(32),dbName:'stage_'+i,dbOrigin:'local',admin:'http://127.0.0.1:8790',count:4,passwords:[randomBytes(32).toString('base64url')],pending:false}));
  const paths=[];for(let i=0;i<2;i++){paths.push(join(temp,`manifest-${i}.json`));await writeFile(paths[i],JSON.stringify(manifests[i]),{mode:0o600});}
  async function stock(i){
    const pub=await port();let admin;do{admin=await port();}while(admin===pub);const publicURL=`http://127.0.0.1:${pub}`,adminURL=`http://127.0.0.1:${admin}`,base='http://127.0.0.1:8788';
    const schema=new URL('../../experiments/kratos-workers-poc/identity.schema.json',import.meta.url).pathname;
    const config={version:'v1.3.0',serve:{public:{host:'127.0.0.1',port:pub,base_url:base+'/'},admin:{host:'127.0.0.1',port:admin,base_url:adminURL+'/'}},selfservice:{default_browser_return_url:base+'/welcome',allowed_return_urls:[base],methods:{password:{enabled:true}},flows:{error:{ui_url:base+'/error'},login:{ui_url:base+'/login'},registration:{ui_url:base+'/registration'},settings:{ui_url:base+'/settings'},recovery:{ui_url:base+'/recovery'},verification:{ui_url:base+'/verification'},logout:{after:{default_browser_return_url:base+'/login'}}}},identity:{default_schema_id:'default',schemas:[{id:'default',url:'file://'+schema}]},hashers:{algorithm:'argon2'},log:{level:'error',leak_sensitive_values:false}};
    const file=join(temp,`kratos-${i}.json`);await writeFile(file,JSON.stringify(config));const env={...minimal,DSN:`sqlite://${join(temp,`kratos-${i}.sqlite`)}?_fk=true`,SECRETS_COOKIE:randomBytes(32).toString('hex'),SECRETS_CIPHER:randomBytes(16).toString('hex')};
    execFileSync(binary,['migrate','sql','-c',file,'-e','--yes'],{env,stdio:'ignore',timeout:30000});const process=spawn(binary,['serve','-c',file,'--dev'],{env,stdio:'ignore'});children.push(process);
    let ready=false;for(let j=0;j<100;j++){if(process.exitCode!==null)throw Error('stock stopped');try{if((await fetch(publicURL+'/health/ready')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}assert.ok(ready);
    const email=item(manifests[i],0).email;const created=await fetch(adminURL+'/identities',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({schema_id:'default',traits:{email},credentials:{password:{config:{password:manifests[i].passwords[0]}}}})});assert.equal(created.status,201);return {publicURL,adminURL,identity:await created.json(),email};
  }
  const backends=[await stock(0),await stock(1)],bundle=await build({entryPoints:['src/workers/kratos/capacity-traffic-native-fixture.mjs'],bundle:true,write:false,format:'esm',platform:'browser',external:['cloudflare:workers']});
  const engine = await build({
    entryPoints: ['src/workers/kratos/native-engine.mjs'], bundle: true, write: false,
    format: 'esm', platform: 'browser', external: ['cloudflare:workers'],
  });
  let hold = null;
  const workers = backends.flatMap((backend, i) => [
    {name:'traffic-'+i,compatibilityDate:'2026-11-25',...(i===1?{routes:['kratos-secondary.localhost/*']}:{}),modules:[{type:'ESModule',path:'fixture.mjs',contents:bundle.outputFiles[0].text}],bindings:{KRATOS_DATABASE:'db-'+i},durableObjects:{REGISTRY:{className:'FixtureRegistry',useSQLite:true},BINDINGS:{className:'FixtureBindings',useSQLite:true},NEXTGEN_APPLICATION:{className:'FixtureOwner',useSQLite:true},OWNERS:{className:'CapacityOwners',useSQLite:true},SESSIONS:{className:'SessionStore',useSQLite:true},BROWSER:{className:'PrivateBrowser',useSQLite:true}},serviceBindings:{IDENTITY_OWNERS:{name:'traffic-'+i,entrypoint:'CapacityOwnerService'},ASSETS:async()=>new Response(asset,{headers:{'content-type':'text/javascript'}}),KRATOS:{name:'native-engine-'+i,entrypoint:'KratosPublic'}}},
    {
      name: 'native-engine-' + i, compatibilityDate: '2026-11-25',
      modules: [{type:'ESModule',path:'engine.mjs',contents:engine.outputFiles[0].text}],
      serviceBindings: {
        async KRATOS_NATIVE_PUBLIC(request) {
          const url = new URL(request.url);
          assert.equal(url.origin, 'http://127.0.0.1:8788');
          if (hold && hold.i === i && hold.path === url.pathname) {
            const current = hold;
            hold = null;
            current.entered.resolve();
            await current.resume.promise;
          }
          return fetch(new URL(url.pathname + url.search, backend.publicURL), {
            method: request.method, headers: request.headers, redirect: 'manual',
            ...(request.body ? {body:await request.arrayBuffer()} : {}),
          });
        },
      },
    },
  ]);
  runtime=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,durableObjectsPersist:join(temp,'workerd'),telemetry:{enabled:false},workers}));await runtime.ready;
  const key=await readFile(join(temp,'key.pem')),cert=await readFile(join(temp,'cert.pem'));
  for(let i=0;i<2;i++){
    const worker=await runtime.getWorker('traffic-'+i);
    const seeded=await worker.fetch('http://capacity-fixture.test/seed',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({origin:origins[i],project:manifests[i].project,org:manifests[i].organization,database:'db-'+i,email:backends[i].email,id:backends[i].identity.id})});assert.equal(seeded.status,204);
    const server=createServer({key,cert},async(req,res)=>{try{
      if(req.headers.host!==new URL(origins[i]).host || !/^\/(?!\/)[^\x00-\x20#\\]*$/.test(req.url)){res.writeHead(400).end();return;}
      const chunks=[];for await(const chunk of req)chunks.push(chunk);const body=Buffer.concat(chunks),headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(v!==undefined)headers.set(k,Array.isArray(v)?v.join(', '):v);
      const response=await worker.fetch(new URL(req.url,origins[i]).href,{method:req.method,headers,redirect:'manual',...(body.length?{body}: {})});const out=Object.fromEntries(response.headers),cookies=response.headers.getSetCookie();if(cookies.length)out['set-cookie']=cookies;res.writeHead(response.status,out);res.end(Buffer.from(await response.arrayBuffer()));
    }catch{if(!res.headersSent)res.writeHead(500);res.end();}});
    await new Promise((resolve,reject)=>server.once('error',reject).listen(18476+i,'127.0.0.1',resolve));servers.push(server);
  }
  // Real browser sessions against the private entry and stock SQLite. The
  // PostgreSQL test separately executes the exact staged migration SQL.
  const browser=await chromium.launch({headless:true,env:minimal});
  try {
    const contexts=[],sessionIds=[];
    for(let i=0;i<2;i++) {
      const context=await browser.newContext({ignoreHTTPSErrors:true});contexts.push(context);
      const page=await context.newPage();await page.goto(origins[0]+'/login');
      await page.getByLabel('Email').fill(backends[0].email);
      await page.getByTestId('zitadel-input-password').fill(manifests[0].passwords[0]);
      await page.getByRole('button',{name:'Sign in',exact:true}).click();await page.waitForURL(origins[0]+'/app');
      assert.equal(await stageASession(context,'primary'),200);
      const current=await (await fetch(backends[0].adminURL+'/identities/'+backends[0].identity.id+'/sessions')).json();
      const added=current.filter(session=>!sessionIds.includes(session.id));assert.equal(added.length,1);sessionIds.push(added[0].id);
    }
    const code="import sqlite3,sys; c=sqlite3.connect(sys.argv[1]); r=c.execute(\"UPDATE sessions SET expires_at='2000-01-01T00:00:00Z' WHERE id=? AND nid=? AND identity_id=? AND active=1\",sys.argv[2:]); c.commit(); print(r.rowcount)";
    const nid=execFileSync('python3',['-c',"import sqlite3,sys; c=sqlite3.connect(sys.argv[1]); print(c.execute('SELECT nid FROM identities WHERE id=?',(sys.argv[2],)).fetchone()[0])",join(temp,'kratos-0.sqlite'),backends[0].identity.id],{encoding:'utf8'}).trim();
    assert.equal(execFileSync('python3',['-c',code,join(temp,'kratos-0.sqlite'),sessionIds[0],nid,backends[0].identity.id],{encoding:'utf8'}).trim(),'1');
    assert.equal(await stageASession(contexts[0],'primary'),401);assert.equal(await stageASession(contexts[1],'primary'),200);
    assert.equal(execFileSync('python3',['-c',"import sqlite3,sys; c=sqlite3.connect(sys.argv[1]); print(c.execute('SELECT active FROM sessions WHERE id=?',(sys.argv[2],)).fetchone()[0])",join(temp,'kratos-0.sqlite'),sessionIds[0]],{encoding:'utf8'}).trim(),'1');
    for(const id of sessionIds)assert.equal((await fetch(backends[0].adminURL+'/sessions/'+id,{method:'DELETE'})).status,204);
  } finally {await browser.close();}
  const operatorPaths=[],operatorTokens=[],operatorEnvs=[];
  for(let i=0;i<2;i++) {
    const token=randomBytes(32).toString('base64url');operatorTokens.push(token);operatorPaths.push(join(temp,`operator-${i}`));await writeFile(operatorPaths[i],token,{mode:0o600});
    const operatorEnv={LOCAL_PORT:String(18880+i),PROJECT_ID:manifests[i].project,OPERATOR:{async read(value){assert.equal(value.operator,operatorTokens[i]);assert.equal(value.action,'list');return {status:'ok',identities:[]};}}};operatorEnvs.push(operatorEnv);
    const local=createHTTPServer(async(req,res)=>{try{const headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(v!==undefined)headers.set(k,Array.isArray(v)?v.join(', '):v);const response=await operatorProxy.fetch(new Request(`http://127.0.0.1:${18880+i}${req.url}`,{method:req.method,headers}),operatorEnv);res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text());}catch{res.writeHead(500).end();}});
    await new Promise((resolve,reject)=>local.once('error',reject).listen(18880+i,'127.0.0.1',resolve));servers.push(local);
  }
  const projects=origins.map((origin,i)=>({origin,manifestPath:paths[i]}));
  await assert.rejects(createCapacityTraffic({projects:[projects[0],{...projects[1],origin:'https://localhost:18477'}]}));
  await chmod(paths[0],0o644);await assert.rejects(createCapacityTraffic({projects}));await chmod(paths[0],0o600);
  await writeFile(paths[0],'{\"password\":\"SECRET_SENTINEL\"', {mode:0o600});
  await assert.rejects(createCapacityTraffic({projects}),error=>error.message==='Private capacity traffic failed' && !error.message.includes('SECRET_SENTINEL'));
  await writeFile(paths[0],JSON.stringify(manifests[0]),{mode:0o600});
  await chmod(operatorPaths[0],0o644);await assert.rejects(createCapacityTraffic({projects,operatorCredentialPaths:operatorPaths}));await chmod(operatorPaths[0],0o600);
  // Synthetic adapters here exercise composition; stock seeding and independent
  // inventory/Argon2 readback have their own PostgreSQL fixture.
  const lanes=[0,1].map(()=>({seed:async()=>({count:4}),cleanup:async()=>({count:0})}));
  const diagnostics=[];
  const composed=createQualificationFixture({lanes,trafficOptions:{projects,operatorCredentialPaths:operatorPaths,warmSessionsPerProject:1,maxContexts:10,onDiagnostic:value=>diagnostics.push(value)},inspect:async({phase})=>phase==='prepared'?{counts:[4,4],isolationVerified:true,stockArgon2:{algorithm:'argon2id'},observedArgon2:{algorithm:'argon2id'}}:{verified:true},observe:async()=>({}),metrics:async()=>({}),originUnavailable:async()=>({}),characterize:async()=>({}),trafficFactory:async options=>(traffic=await createCapacityTraffic(options))});
  await composed.prepare({identitiesPerProject:4});
  assert.deepEqual(await composed.warm(),{bothReady:true});
  const preaborted=new AbortController();preaborted.abort();await assert.rejects(traffic.password({project:0,identity:0},preaborted.signal));
  assert.deepEqual(await traffic.management({project:0}),{status:'ok'});assert.deepEqual(await traffic.management({project:1}),{status:'ok'});
  operatorEnvs[0].PROJECT_ID='proj_wrong';await assert.rejects(traffic.management({project:0}));operatorEnvs[0].PROJECT_ID=manifests[0].project;
  assert.deepEqual(await composed.session({project:0,sequence:0}),{status:'active'});assert.deepEqual(await composed.session({project:1,sequence:0}),{status:'active'});
  const callbackStart=performance.now();const operations=await Promise.all([traffic.password({project:0,identity:123}),traffic.browser({project:1,identity:456})]);const callbackEnd=performance.now();for(const result of operations){assert.equal(result.status,'authenticated');assert.equal(result.warm,true);assert.equal(result.cleanupComplete,true);assert.ok(Number.isFinite(result.signInMs) && result.signInMs>=0);assert.ok(result.signInStartedAtMs>=callbackStart);assert.ok(result.signInStartedAtMs+result.signInMs<=callbackEnd);}
  // Abort a held live read without affecting the neighboring lane.
  const held={i:0,path:'/sessions/whoami',entered:Promise.withResolvers(),resume:Promise.withResolvers()};hold=held;const controller=new AbortController();const pending=traffic.session({project:0,sequence:1},controller.signal);await held.entered.promise;controller.abort();held.resume.resolve();await assert.rejects(pending);
  assert(diagnostics.some(row=>row.phase==='session' && row.status==='aborted'));
  for(const row of diagnostics) assert.deepEqual(Object.keys(row).sort(),['phase','status']);
  assert(!JSON.stringify(diagnostics).includes('SECRET_SENTINEL'));
  assert.deepEqual(await traffic.session({project:1,sequence:1}),{status:'active'});
  assert.deepEqual(await composed.cleanup(),{verified:true});traffic=null;
  for(const backend of backends){const response=await fetch(backend.adminURL+'/identities/'+backend.identity.id+'/sessions');assert.equal(response.status,200);const sessions=await response.json();assert.ok(Array.isArray(sessions));assert.equal(sessions.filter(s=>s.active).length,0);}
  // A submit aborted after dispatch is uncertain even if Chromium exits.
  traffic=await createCapacityTraffic({projects,operatorCredentialPaths:operatorPaths,warmSessionsPerProject:1,maxContexts:10});assert.deepEqual(await traffic.warm(),{bothReady:true});
  const submitHeld={i:0,path:'/self-service/login',entered:Promise.withResolvers(),resume:Promise.withResolvers()};hold=submitHeld;const stopSubmit=new AbortController();
  const uncertain=traffic.browser({project:0,identity:0},stopSubmit.signal);await submitHeld.entered.promise;stopSubmit.abort();submitHeld.resume.resolve();await assert.rejects(uncertain);
  assert.deepEqual(await traffic.close(),{contextsClosed:true,cleanupComplete:false});traffic=null;
  console.log('PASS two-project capacity traffic: real component, stock Kratos, expiry, live reads, logout and abort');
} finally {
  await traffic?.close();await runtime?.dispose();for(const server of servers)await new Promise(r=>server.close(r));await Promise.all(children.map(stop));await rm(temp,{recursive:true,force:true});
}
