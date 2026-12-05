// Disposable stock Kratos, local workerd and real Chromium. No hosted state.
import assert from 'node:assert/strict';
import {createHash, randomBytes} from 'node:crypto';
import {execFileSync, spawn} from 'node:child_process';
import {createServer, request as httpsRequest} from 'node:https';
import {createServer as createSocketServer} from 'node:net';
import {createRequire} from 'node:module';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {build} from 'esbuild';
import {Miniflare, convertV4MiniflareOptions} from 'miniflare';
import {chromium} from 'playwright';

const require = createRequire(import.meta.url);
const pkg = require.resolve('@zitadel/components/package.json');
assert.equal(JSON.parse(await readFile(pkg,'utf8')).version,'0.7.0');
const asset = await readFile(join(dirname(pkg),'dist/standalone.mjs'));
assert.equal(createHash('sha256').update(asset).digest('hex'),'4cd4ca98f561ef8d3d9fbc0aea0a8c617ba549291caadcabbd7f9cbfd5271a36');
const binary = process.env.MAPI_KRATOS_BINARY || '/private/tmp/mapi-kratos-stock-v26/kratos';
assert.equal(createHash('sha256').update(await readFile(binary)).digest('hex'),'d925cc8ecc2237d79c11c37d755ef7861748c6aceff697f6b16e0a00c3b369d4');
const minimalEnv = {PATH:process.env.PATH, HOME:process.env.HOME, TMPDIR:process.env.TMPDIR};
const version = execFileSync(binary,['version'],{encoding:'utf8',env:minimalEnv});
assert.match(version,/v26\.2\.0/); assert.match(version,/9d7085948039ffb8960160d4979f71527b5cf4d5/);
const temp = await mkdtemp(join(tmpdir(),'mapi-private-native-'));
const parallelFlows = process.argv.includes('--parallel-flows');
let held, swappedCookie, otherIdentityId;
const submissions = new Map();
let kratos, runtime, browser, server;
async function port() { const s=createSocketServer(); await new Promise(r=>s.listen(0,'127.0.0.1',r)); const p=s.address().port; await new Promise(r=>s.close(r)); return p; }
try {
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',join(temp,'key.pem'),'-out',join(temp,'cert.pem'),'-days','1','-subj','/CN=localhost'],{stdio:'ignore'});
  const publicPort=await port(); let adminPort; do { adminPort=await port(); } while (adminPort===publicPort);
  const publicURL=`http://127.0.0.1:${publicPort}`, adminURL=`http://127.0.0.1:${adminPort}`, serviceURL='http://127.0.0.1:8788';
  const schema=new URL('../../experiments/kratos-workers-poc/identity.schema.json',import.meta.url).pathname;
  const config={version:'v1.3.0',serve:{public:{host:'127.0.0.1',port:publicPort,base_url:serviceURL+'/'},admin:{host:'127.0.0.1',port:adminPort,base_url:adminURL+'/'}},selfservice:{default_browser_return_url:serviceURL+'/welcome',allowed_return_urls:[serviceURL],methods:{password:{enabled:true}},flows:{error:{ui_url:serviceURL+'/error'},login:{ui_url:serviceURL+'/login',lifespan:'5m'},registration:{ui_url:serviceURL+'/registration'},settings:{ui_url:serviceURL+'/settings'},recovery:{ui_url:serviceURL+'/recovery'},verification:{ui_url:serviceURL+'/verification'},logout:{after:{default_browser_return_url:serviceURL+'/login'}}}},identity:{default_schema_id:'default',schemas:[{id:'default',url:'file://'+schema}]},hashers:{algorithm:'argon2'},log:{level:'error',leak_sensitive_values:false}};
  const configFile=join(temp,'kratos.json'); await writeFile(configFile,JSON.stringify(config));
  assert.equal(config.serve.public.host,'127.0.0.1'); assert.equal(config.serve.admin.host,'127.0.0.1');
  assert.equal(new URL(config.serve.public.base_url).origin,serviceURL);
  const env={...minimalEnv,DSN:`sqlite://${join(temp,'kratos.sqlite')}?_fk=true`,SECRETS_COOKIE:randomBytes(32).toString('hex'),SECRETS_CIPHER:randomBytes(16).toString('hex')};
  execFileSync(binary,['migrate','sql','-c',configFile,'-e','--yes'],{env,stdio:'ignore',timeout:30000});
  kratos=spawn(binary,['serve','-c',configFile,'--dev'],{env,stdio:'ignore'});
  let ready=false; for(let i=0;i<100;i++){ if(kratos.exitCode!==null) throw Error('Kratos exited'); try {if((await fetch(publicURL+'/health/ready')).ok){ready=true;break;}}catch{} await new Promise(r=>setTimeout(r,100)); } assert.ok(ready);
  const password='synthetic-password-72!';
  const created=await fetch(adminURL+'/identities',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({schema_id:'default',traits:{email:'member@example.invalid'},credentials:{password:{config:{password}}}})});
  assert.equal(created.status,201); const identity=await created.json();
  if (parallelFlows) {
    const other = await fetch(adminURL+'/identities',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({schema_id:'default',traits:{email:'other@example.invalid'},credentials:{password:{config:{password}}}})});
    assert.equal(other.status, 201);
    otherIdentityId = (await other.json()).id;
  }
  const observations=[];
  const nativeBinding=async request=>{
    const original=new URL(request.url); assert.equal(original.origin,serviceURL);
    assert.ok(['/self-service/login/browser','/self-service/login/flows','/self-service/login','/sessions/whoami','/self-service/logout/browser','/self-service/logout'].includes(original.pathname));
    const target=new URL(original.pathname+original.search,publicURL);
    const body = request.method === 'POST' ? await request.arrayBuffer() : undefined;
    const identifier = original.pathname === '/self-service/login' && body ? JSON.parse(Buffer.from(body)).identifier : null;
    if (identifier) {
      submissions.set(identifier, (submissions.get(identifier) ?? 0) + 1);
      if (held?.identifier === identifier) {
        held.entered.resolve();
        await held.release.promise;
      }
    }
    const response=await fetch(target,{method:request.method,headers:request.headers,redirect:'manual',body});
    if(original.pathname==='/sessions/whoami' && response.ok){
      const session=await response.clone().json(); observations.push(session.id);
      if (swappedCookie && request.headers.get('cookie')?.includes(swappedCookie)) {
        return Response.json({...session, identity:{...session.identity, id:otherIdentityId}});
      }
    }
    if (held?.swap && identifier === held.identifier && response.ok) {
      swappedCookie = response.headers.getSetCookie().find(value=>value.startsWith('ory_kratos_session=')).split(';',1)[0];
    }
    return response;
  };
  const bundle=await build({entryPoints:[new URL('./private-browser-native-fixture.mjs',import.meta.url).pathname],bundle:true,write:false,format:'esm',platform:'browser',external:['cloudflare:workers']});
  runtime=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,durableObjectsPersist:join(temp,'state'),telemetry:{enabled:false},workers:[{name:'private-native-fixture',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'fixture.mjs',contents:bundle.outputFiles[0].text}],durableObjects:{REGISTRY:{className:'FixtureRegistry',useSQLite:true},BINDINGS:{className:'FixtureBindings',useSQLite:true},NEXTGEN_APPLICATION:{className:'FixtureOwner',useSQLite:true},OWNERS:{className:'NativeFixtureOwners',useSQLite:true},SESSIONS:{className:'SessionStore',useSQLite:true},BROWSER:{className:'PrivateBrowser',useSQLite:true}},bindings:{KRATOS_DATABASE:'db-fixture',KRATOS_TIMINGS:String(process.env.KRATOS_TIMINGS === 'true'),KRATOS_BROWSER_PARALLEL_FLOWS:String(parallelFlows)},serviceBindings:{IDENTITY_OWNERS:{name:'private-native-fixture',entrypoint:'NativeFixtureOwnerService'},KRATOS:nativeBinding,ASSETS:async()=>new Response(asset,{headers:{'content-type':'text/javascript'}})}}]}));
  await runtime.ready;
  let origin;
  server=createServer({key:await readFile(join(temp,'key.pem')),cert:await readFile(join(temp,'cert.pem'))},async(req,res)=>{try{if (!origin || req.headers.host !== new URL(origin).host || !/^\/(?!\/)[^\x00-\x20#\\]*$/.test(req.url)) {res.writeHead(400);res.end();return;} const url=new URL(req.url,origin); if(url.origin!==origin){res.writeHead(400);res.end();return;} const chunks=[];for await(const chunk of req)chunks.push(chunk);const body=Buffer.concat(chunks);const headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(v!==undefined)headers.set(k,Array.isArray(v)?v.join(', '):v);const response=await runtime.dispatchFetch(url.href,{method:req.method,headers,redirect:'manual',...(body.length?{body}: {})});const out=Object.fromEntries(response.headers);const cookies=response.headers.getSetCookie();if(cookies.length)out['set-cookie']=cookies;res.writeHead(response.status,out);res.end(Buffer.from(await response.arrayBuffer()));}catch(e){console.error(e);res.writeHead(500);res.end();}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));origin=`https://localhost:${server.address().port}`;
  const rejectedTarget = path => new Promise((resolve,reject)=>{const req=httpsRequest(origin,{path,method:'GET',rejectUnauthorized:false},res=>{res.resume();res.on('end',()=>resolve(res.statusCode));});req.on('error',reject);req.end();});
  assert.equal(await rejectedTarget('http://private-browser-fixture.test/seed'),400);
  assert.equal(await rejectedTarget('//private-browser-fixture.test/seed'),400);
  const seed=await runtime.dispatchFetch('http://private-browser-fixture.test/seed',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({origin,identityId:identity.id,otherIdentityId})});assert.equal(seed.status,204);
  if (parallelFlows) {
    const project = 'proj_fixture';
    const post = (path, body, cookie) => runtime.dispatchFetch(origin+path+'?project_id='+project, {
      method:'POST', headers:{origin, 'content-type':'application/json', ...(cookie ? {cookie} : {})},
      body:JSON.stringify(body), signal:AbortSignal.timeout(6000),
    });
    const start = async () => {
      const response = await post('/api/v1/flows', {project_id:project, purpose:'login'});
      assert.equal(response.status, 201);
      return {id:(await response.json()).id, cookie:response.headers.get('set-cookie').split(';',1)[0]};
    };
    const submit = (flow, identifier, prefix = '/api/v1') => post(prefix+'/flows/'+flow.id+'/submit',
      {action:'submit', fields:{identifier,password}}, flow.cookie);
    const member = 'member@example.invalid';
    const other = 'other@example.invalid';
    const first = await start();
    held = {identifier:member, entered:Promise.withResolvers(), release:Promise.withResolvers()};
    const firstResult = submit(first, member);
    try {
      await Promise.race([held.entered.promise, firstResult.then(()=>assert.fail('first flow did not reach stock submit'))]);
      const replay = submit(first, member, '/__nextgen/api/v1');
      const second = await start();
      const secondResult = await submit(second, other);
      assert.equal(secondResult.status, 200);
      const {handoff_token} = await secondResult.json();
      const exchange = path => post(path, {handoff_token}, second.cookie);
      const exchanges = await Promise.all([exchange('/api/v1/sessions/exchange'), exchange('/__nextgen/sessions/exchange')]);
      assert.deepEqual(exchanges.map(response=>response.status).sort(), [200,403]);
      held.release.resolve();
      assert.equal((await firstResult).status, 200);
      assert.equal((await replay).status, 403);
      assert.equal(submissions.get(member), 1);
      assert.equal(submissions.get(other), 1);
    } finally {
      held.release.resolve();
      await firstResult.catch(()=>{});
    }
    const invalid = await start();
    held = {identifier:member, entered:Promise.withResolvers(), release:Promise.withResolvers(), swap:true};
    held.release.resolve();
    const swapped = await submit(invalid, member);
    assert.ok(swappedCookie);
    assert.equal(swapped.status, 503);
    assert.equal((await submit(await start(), other)).status, 200);
    held = null;
    console.log('PASS parallel private browser flows: second identity progresses, submit and exchange are single-use, wrong stock identity is denied, and the lane recovers');
  }
  browser=await chromium.launch({headless:true});
  async function signIn(){const context=await browser.newContext({ignoreHTTPSErrors:true}), page=await context.newPage();page.setDefaultTimeout(10000);await page.goto(origin+'/login');await page.getByLabel('Email').fill('member@example.invalid');await page.getByTestId('zitadel-input-password').fill(password);await page.getByRole('button',{name:'Sign in',exact:true}).click();await page.waitForURL('**/app');assert.equal((await page.reload()).status(),200);assert.equal((await context.request.get(origin+'/app/session')).status(),200);const sessionId=observations.at(-1);assert.ok(sessionId);return {context,page,sessionId};}
  const missing=await browser.newContext({ignoreHTTPSErrors:true}); const missingPage=await missing.newPage(); assert.equal((await missingPage.goto(origin+'/app')).status(),401); await missing.close();
  const first=await signIn(), neighbor=await signIn(); assert.notEqual(first.sessionId,neighbor.sessionId);
  const firstCookie=(await first.context.cookies()).find(cookie=>cookie.name==='__Host-mapi_session'); assert.ok(firstCookie);
  const denied=await first.context.request.post(origin+'/app/logout',{headers:{origin:'https://attacker.invalid'},maxRedirects:0}); assert.equal(denied.status(),403);
  assert.equal((await first.context.request.get(origin+'/app/session')).status(),200);
  const [logoutResponse] = await Promise.all([first.page.waitForResponse(response=>response.url()===origin+'/app/logout'), first.page.getByRole('button',{name:'Sign out'}).click()]); assert.equal(logoutResponse.status(),303);
  await first.page.waitForURL('**/login');
  const savedHandle=`__Host-mapi_session=${firstCookie.value}`;
  // Exercise the retained cookie via the HTTPS fixture without TLS verification.
  const requestStatus=(path,headers={},method='GET')=>new Promise((resolve,reject)=>{const req=httpsRequest(origin,{path,headers,method,rejectUnauthorized:false},res=>{res.resume();res.on('end',()=>resolve(res.statusCode));});req.on('error',reject);req.end();});
  assert.equal(await requestStatus('/app/session',{cookie:savedHandle}),401);
  assert.equal(await requestStatus('/app/logout',{cookie:savedHandle,origin},'POST'),303);
  assert.equal(await requestStatus('/app/session',{cookie:savedHandle}),401);
  const target=await (await fetch(adminURL+'/sessions/'+encodeURIComponent(first.sessionId))).json();
  const adjacent=await (await fetch(adminURL+'/sessions/'+encodeURIComponent(neighbor.sessionId))).json();
  assert.equal(target.id,first.sessionId); assert.equal(target.active,false);
  assert.equal(adjacent.id,neighbor.sessionId); assert.equal(adjacent.active,true);
  assert.equal((await neighbor.context.request.get(origin+'/app/session')).status(),200);
  assert.equal((await neighbor.page.reload()).status(),200);
  await first.context.close();await neighbor.context.close();
  console.log('PASS exact private browser entry: pinned component, two Chromium sign-ins and reloads, same-origin logout, local denial, exact stock revocation and live neighboring session');
} finally {
  held?.release.resolve();
  await browser?.close();await runtime?.dispose();
  if(kratos && kratos.exitCode===null && kratos.signalCode===null){const exited=new Promise(r=>kratos.once('exit',r));kratos.kill('SIGTERM');await exited;}
  if(server)await new Promise(r=>server.close(r));await rm(temp,{recursive:true,force:true});
}
