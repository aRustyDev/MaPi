// Disposable stock Kratos/PostgreSQL, local workerd and Chromium. No hosted state.
// Set MAPI_KRATOS_SOURCE and MAPI_KRATOS_BINARY for the pinned source and binary;
// optionally set MAPI_COOKIE_BUILD to an already built, matching cookie Worker.
import assert from 'node:assert/strict';
import {createHash, randomBytes} from 'node:crypto';
import {execFileSync, spawn} from 'node:child_process';
import {createServer, request as httpsRequest} from 'node:https';
import {createServer as createSocketServer} from 'node:net';
import {createRequire} from 'node:module';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {build} from 'esbuild';
import {Miniflare, convertV4MiniflareOptions} from 'miniflare';
import {chromium} from 'playwright';
import {liveSessionDigestSQL, liveSessionPrebindingSQL} from './live-session-digest-sql.mjs';

const require = createRequire(import.meta.url);
const pkg = require.resolve('@zitadel/components/package.json');
assert.equal(JSON.parse(await readFile(pkg,'utf8')).version,'0.7.0');
const asset = await readFile(join(dirname(pkg),'dist/standalone.mjs'));
assert.equal(createHash('sha256').update(asset).digest('hex'),'4cd4ca98f561ef8d3d9fbc0aea0a8c617ba549291caadcabbd7f9cbfd5271a36');
const binary = process.env.MAPI_KRATOS_BINARY || '/private/tmp/mapi-kratos-release/kratos';
const options = process.argv.slice(2);
const isolated = options.includes('--isolated-postgres-18');
const rollback = options.includes('--rollback');
const validSingleOption = ['--highest-available','--managed-postgres-18','--isolated-postgres-18','--rollback'].includes(options[0]);
assert.ok(options.length === 0 || (options.length === 1 && validSingleOption) ||
  (options.length === 2 && isolated && rollback));
const managed = isolated || options.includes('--managed-postgres-18');
const highestAvailable = options.length > 0;
const requiredAal = highestAvailable ? 'highest_available' : 'aal1';
const profile = highestAvailable
  ? 'kratos-v26.2.0-password-highest-available-v1'
  : 'kratos-v26.2.0-password-aal1-v1';
assert.equal(createHash('sha256').update(await readFile(binary)).digest('hex'),'0ce54284aed73ba6eae49eeedd6af6e7ca5b77f2da8a398245c8dfa6226c1800');
const minimalEnv = {PATH:process.env.PATH, HOME:process.env.HOME, TMPDIR:process.env.TMPDIR};
const version = execFileSync(binary,['version'],{encoding:'utf8',env:minimalEnv});
assert.match(version,/v26\.2\.0/); assert.match(version,/9d7085948039ffb8960160d4979f71527b5cf4d5/);
const temp = await mkdtemp(join(tmpdir(),'mapi-private-native-'));
let kratos, runtime, browser, server, container;
async function port() { const s=createSocketServer(); await new Promise(r=>s.listen(0,'127.0.0.1',r)); const p=s.address().port; await new Promise(r=>s.close(r)); return p; }
try {
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',join(temp,'key.pem'),'-out',join(temp,'cert.pem'),'-days','1','-subj','/CN=localhost'],{stdio:'ignore'});
  const publicPort=await port(); let adminPort; do { adminPort=await port(); } while (adminPort===publicPort);
  const publicURL=`http://127.0.0.1:${publicPort}`, adminURL=`http://127.0.0.1:${adminPort}`, serviceURL='http://127.0.0.1:8788';
  const schema=new URL('../../experiments/kratos-workers-poc/identity.schema.json',import.meta.url).pathname;
  const config = {
    version:'v1.3.0',
    session:{whoami:{required_aal:requiredAal}},
    serve:{
      public:{host:'127.0.0.1', port:publicPort, base_url:serviceURL+'/'},
      admin:{host:'127.0.0.1', port:adminPort, base_url:adminURL+'/'},
    },
    selfservice:{
      default_browser_return_url:serviceURL+'/welcome',
      allowed_return_urls:[serviceURL],
      methods:{password:{enabled:true}},
      flows:{
        error:{ui_url:serviceURL+'/error'},
        login:{ui_url:serviceURL+'/login', lifespan:'5m'},
        registration:{ui_url:serviceURL+'/registration'},
        settings:{ui_url:serviceURL+'/settings'},
        recovery:{ui_url:serviceURL+'/recovery'},
        verification:{ui_url:serviceURL+'/verification'},
        logout:{after:{default_browser_return_url:serviceURL+'/login'}},
      },
    },
    identity:{default_schema_id:'default', schemas:[{id:'default',url:'file://'+schema}]},
    hashers:{algorithm:'argon2'},
    log:{level:'error', leak_sensitive_values:false},
  };
  const configFile=join(temp,'kratos.json'); await writeFile(configFile,JSON.stringify(config));
  assert.equal(config.serve.public.host,'127.0.0.1'); assert.equal(config.serve.admin.host,'127.0.0.1');
  assert.equal(new URL(config.serve.public.base_url).origin,serviceURL);
  const image=managed ? (process.env.MAPI_PG18_IMAGE || 'sha256:32ca0af8e77bfb8c6610c488e4691f83f972a3e9e64d3b02facf3ab111ad5500') : 'postgres:17-alpine';
  if(managed) assert.match(image,/^sha256:[0-9a-f]{64}$/);
  container=execFileSync('docker',['run','-d','--rm',...(managed?['--pull=never']:[]),'--tmpfs',managed?'/var/lib/postgresql:rw,size=512m':'/var/lib/postgresql/data:rw,size=512m','-e','POSTGRES_PASSWORD=synthetic','-p','127.0.0.1::5432',image],{encoding:'utf8'}).trim();
  for(let i=0;i<60;i++){try{execFileSync('docker',['exec',container,'pg_isready','-U','postgres'],{stdio:'ignore'});break;}catch{await new Promise(r=>setTimeout(r,1000));}}
  const pgPort=Number(execFileSync('docker',['port',container,'5432/tcp'],{encoding:'utf8'}).trim().split(':').at(-1));
  const db=managed?'fixture':'postgres';
  const adminSql=query=>execFileSync('docker',['exec','-i',container,'psql','-X','-qAt','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1'],{input:query,encoding:'utf8'}).trim();
  if(managed){adminSql("CREATE ROLE provisioner LOGIN CREATEROLE; CREATE ROLE migration LOGIN PASSWORD 'synthetic-migration';");adminSql('CREATE DATABASE fixture OWNER migration');}
  const env={...minimalEnv,DSN:`postgres://${managed?'migration:synthetic-migration':'postgres:synthetic'}@127.0.0.1:${pgPort}/${db}?sslmode=disable`,SECRETS_COOKIE:randomBytes(32).toString('hex'),SECRETS_CIPHER:randomBytes(16).toString('hex')};
  const sql=(query)=>execFileSync('docker',['exec','-i',container,'psql','-qAt','-U','postgres','-d',db,'-v','ON_ERROR_STOP=1'],{input:query,encoding:'utf8'}).trim();
  const asRole=(role,query,database=db)=>execFileSync('docker',['exec','-i',container,'psql','-X','-qAt','-U',role,'-d',database,'-v','ON_ERROR_STOP=1'],{input:query,encoding:'utf8',stdio:['pipe','pipe','pipe']}).trim();
  if(managed){assert.equal(sql("SELECT current_setting('server_version_num')::int / 10000"),'18');assert.equal(asRole('migration',"SELECT rolsuper OR rolcreaterole FROM pg_roles WHERE rolname=current_user"),'f');}
  execFileSync(binary,['migrate','sql','-c',configFile,'-e','--yes'],{env,stdio:'ignore',timeout:30000});
  let ledger, initialLedger;
  if(rollback) {
    const ledgerTable=sql("SELECT table_name FROM information_schema.columns WHERE table_schema='public' AND column_name='version_self'");
    assert.match(ledgerTable,/^[a-z_]+$/);
    ledger=()=>sql(`SELECT count(*) || ':' || max(version) || ':' || md5(string_agg(version, ',' ORDER BY version)) FROM ${ledgerTable}`);
    initialLedger=ledger(); assert.match(initialLedger,/^338:20260114175904000000:[0-9a-f]{32}$/);
    assert.equal(sql("SELECT (SELECT count(*) FROM identities) || ':' || (SELECT count(*) FROM sessions)"), '0:0');
  }
  kratos=spawn(binary,['serve','-c',configFile,'--dev'],{env,stdio:'ignore'});
  let ready=false; for(let i=0;i<100;i++){ if(kratos.exitCode!==null) throw Error('Kratos exited'); try {if((await fetch(publicURL+'/health/ready')).ok){ready=true;break;}}catch{} await new Promise(r=>setTimeout(r,100)); } assert.ok(ready);
  const password='synthetic-password-72!';
  const created=await fetch(adminURL+'/identities',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({schema_id:'default',traits:{email:'member@example.invalid'},credentials:{password:{config:{password}}}})});
  assert.equal(created.status,201); const identity=await created.json();
  const network=sql(`SELECT nid::text FROM identities WHERE id='${identity.id}'`);assert.match(network,/^[0-9a-f-]{36}$/);
  if(managed){asRole('provisioner',"CREATE ROLE mapi_live_owner NOLOGIN; CREATE ROLE mapi_live_reader LOGIN PASSWORD 'synthetic-reader'; GRANT mapi_live_owner TO migration WITH ADMIN FALSE, INHERIT FALSE, SET TRUE");}
  else sql("CREATE ROLE mapi_live_owner NOLOGIN; CREATE ROLE mapi_live_reader LOGIN PASSWORD 'synthetic-reader'");
  asRole(managed?'migration':'postgres',`CREATE TABLE mapi_identity_database (singleton boolean PRIMARY KEY, organization text UNIQUE NOT NULL);
  CREATE TABLE mapi_identity_binding (project text PRIMARY KEY, organization text NOT NULL REFERENCES mapi_identity_database(organization), generation bigint NOT NULL, schema_id text NOT NULL, schema_version bigint NOT NULL);
  CREATE TABLE mapi_identity_owner (identity_id uuid PRIMARY KEY REFERENCES identities(id));
  INSERT INTO mapi_identity_database VALUES (true,'org-fixture'); INSERT INTO mapi_identity_binding VALUES ('proj_fixture','org-fixture',1,'default',1); INSERT INTO mapi_identity_owner VALUES ('${identity.id}');`);
  const installInput={database:db,ownerRole:'mapi_live_owner',readerRole:'mapi_live_reader',network,project:'proj_fixture',organization:'org-fixture',schemaId:'default',generation:1,schemaVersion:1,requiredAal,...(managed?{managed:{databaseOwner:'migration',migrationRole:'migration',provisionerRole:'provisioner',grantorRole:'postgres'}}:{})};
  asRole(managed?'migration':'postgres',liveSessionDigestSQL(installInput));
  if(managed){
    assert.equal(sql("SELECT count(*) FROM pg_auth_members a JOIN pg_roles r ON r.oid=a.roleid JOIN pg_roles m ON m.oid=a.member WHERE r.rolname IN ('mapi_live_owner','mapi_live_reader') AND m.rolname='provisioner' AND a.admin_option AND NOT a.set_option AND NOT a.inherit_option"),'2');
    const request="SELECT status FROM mapi_live_session.read_session_highest_available('22222222-2222-2222-2222-222222222222','33333333-3333-3333-3333-333333333333',pg_catalog.sha256(pg_catalog.convert_to('synthetic','UTF8')))";
    assert.equal(asRole('mapi_live_reader',request),'fallback');
    for(const table of ['sessions','identities','identity_credentials','identity_credential_identifiers','mapi_identity_owner']) assert.throws(()=>asRole('mapi_live_reader',`SELECT * FROM ${table} LIMIT 1`));
    asRole('provisioner','REVOKE mapi_live_owner FROM migration');
    assert.equal(sql("SELECT pg_has_role('migration','mapi_live_owner','SET') OR pg_has_role('migration','mapi_live_owner','USAGE')"),'f');
  }
  if (isolated) {
    adminSql('CREATE DATABASE fixture_neighbor OWNER migration');
    assert.throws(() => asRole('migration', liveSessionPrebindingSQL(installInput)),
      error => String(error.stderr).includes('reader can connect to another database'));

    // The container owns its maintenance and template databases.
    const otherDatabases = ['postgres', 'template1', 'fixture_neighbor'];
    const names = otherDatabases.join(', ');
    adminSql(`BEGIN;
      GRANT CONNECT ON DATABASE ${names} TO migration, provisioner;
      REVOKE CONNECT ON DATABASE ${names} FROM PUBLIC;
      COMMIT;`);
    assert.equal(asRole('migration',"SELECT has_schema_privilege(current_user,'mapi_live_session','USAGE')"), 'f');
    asRole('migration', liveSessionPrebindingSQL(installInput));
    for (const database of otherDatabases) {
      for (const role of ['migration', 'provisioner']) assert.equal(asRole(role, 'SELECT 1', database), '1');
      assert.throws(() => asRole('mapi_live_reader', 'SELECT 1', database),
        error => String(error.stderr).includes(`permission denied for database "${database}"`));
    }
    console.log('PASS isolated PostgreSQL 18 prebinding: reader denied on every foreign database and existing fixture logins retained');
  }
  const observations=[],jars=new Map(); let whoamiCalls=0;
  const nativeBinding=async request=>{
    const original=new URL(request.url); if(original.pathname==='/sessions/whoami') whoamiCalls++; assert.equal(original.origin,serviceURL);
    assert.ok(['/self-service/login/browser','/self-service/login/flows','/self-service/login','/sessions/whoami','/self-service/logout/browser','/self-service/logout'].includes(original.pathname));
    const target=new URL(original.pathname+original.search,publicURL);
    const response=await fetch(target,{method:request.method,headers:request.headers,redirect:'manual',...(request.method==='POST'?{body:await request.arrayBuffer()}: {})});
    if(original.pathname==='/sessions/whoami' && response.ok){const session=await response.clone().json(); observations.push(session.id); jars.set(session.id,request.headers.get('cookie'));}
    return response;
  };
  const bundle=await build({entryPoints:[new URL('./private-browser-native-fixture.mjs',import.meta.url).pathname],bundle:true,write:false,format:'esm',platform:'browser',external:['cloudflare:workers']});
  const browserPort=await port(); const origin=`https://localhost:${browserPort}`;
  const scope={projectId:'proj_fixture',orgId:'org-fixture',database:'db-fixture',origin,objectName:'fixture-owner',generation:1,schemaId:'default',schemaVersion:1};
  const cookieDir=process.env.MAPI_COOKIE_BUILD || join(temp,'cookie-build');
  if (!process.env.MAPI_COOKIE_BUILD) execFileSync('bash',['src/experiments/kratos-cookie-proof/worker/build.sh',process.env.MAPI_KRATOS_SOURCE || '/private/tmp/mapi-kratos-upstream',cookieDir],{env:{...minimalEnv,...(process.env.GOCACHE ? {GOCACHE:process.env.GOCACHE} : {})},stdio:'ignore',timeout:180000});
  assert.equal(await readFile(join(cookieDir,'worker.mjs'),'utf8'),await readFile('src/experiments/kratos-cookie-proof/worker/worker.mjs','utf8'),'cookie Worker build differs from source');
  const cookieModules=await Promise.all(['worker.mjs','wasm_exec.js'].map(async path=>({type:'ESModule',path,contents:await readFile(join(cookieDir,path),'utf8')})));
  cookieModules.push({type:'CompiledWasm',path:'cookie.wasm',contents:await readFile(join(cookieDir,'cookie.wasm'))});
  const readerOut=join(temp,'reader');
  execFileSync(resolve('node_modules/.bin/wrangler'),['deploy','--dry-run','--config','src/workers/kratos/live-session-reader.wrangler.jsonc','--outdir',readerOut],{env:{...minimalEnv,XDG_CONFIG_HOME:join(temp,'config')},stdio:'ignore'});
  const readerModule=await readFile(join(readerOut,'live-session-reader.js'),'utf8');
  const runtimeOptions={host:'127.0.0.1',port:0,durableObjectsPersist:join(temp,'state'),telemetry:{enabled:false},workers:[
  {name:'private-native-fixture',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'fixture.mjs',contents:bundle.outputFiles[0].text}],durableObjects:{REGISTRY:{className:'FixtureRegistry',useSQLite:true},BINDINGS:{className:'FixtureBindings',useSQLite:true},NEXTGEN_APPLICATION:{className:'FixtureOwner',useSQLite:true},OWNERS:{className:'NativeFixtureOwners',useSQLite:true},SESSIONS:{className:'SessionStore',useSQLite:true},BROWSER:{className:'PrivateBrowser',useSQLite:true}},bindings:{KRATOS_DATABASE:'db-fixture',KRATOS_SESSION_READ_PROFILE:profile,KRATOS_SESSION_SCOPE:scope},serviceBindings:{IDENTITY_OWNERS:{name:'private-native-fixture',entrypoint:'NativeFixtureOwnerService'},KRATOS:nativeBinding,ASSETS:async()=>new Response(asset,{headers:{'content-type':'text/javascript'}}),KRATOS_COOKIE_DIGEST:{name:'cookie',entrypoint:'KratosCookieDigest'},KRATOS_LIVE_SESSION_READER:{name:'reader',entrypoint:'KratosLiveSessionReader'}}},
  {name:'cookie',compatibilityDate:'2026-11-25',modules:cookieModules,bindings:{KRATOS_COOKIE_NAME:'ory_kratos_session',KRATOS_COOKIE_PROFILE:'stage-nonpersistent-v1',KRATOS_COOKIE_KEYS:JSON.stringify([env.SECRETS_COOKIE]),COOKIE_SCOPE:scope}},
  {name:'reader',compatibilityDate:'2026-11-25',compatibilityFlags:['nodejs_compat'],modules:[{type:'ESModule',path:'worker.js',contents:readerModule}],bindings:{KRATOS_SESSION_SCOPE:scope,KRATOS_SESSION_REQUIRED_AAL:requiredAal},hyperdrives:{KRATOS_SESSION_POSTGRES:`postgres://mapi_live_reader:synthetic-reader@127.0.0.1:${pgPort}/${db}?sslmode=disable`}}
  ]};
  runtime=new Miniflare(convertV4MiniflareOptions(runtimeOptions));
  await runtime.ready;
  server=createServer({key:await readFile(join(temp,'key.pem')),cert:await readFile(join(temp,'cert.pem'))},async(req,res)=>{try{if (!origin || req.headers.host !== new URL(origin).host || !/^\/(?!\/)[^\x00-\x20#\\]*$/.test(req.url)) {res.writeHead(400);res.end();return;} const url=new URL(req.url,origin); if(url.origin!==origin){res.writeHead(400);res.end();return;} const chunks=[];for await(const chunk of req)chunks.push(chunk);const body=Buffer.concat(chunks);const headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(v!==undefined)headers.set(k,Array.isArray(v)?v.join(', '):v);const response=await runtime.dispatchFetch(url.href,{method:req.method,headers,redirect:'manual',...(body.length?{body}: {})});const out=Object.fromEntries(response.headers);const cookies=response.headers.getSetCookie();if(cookies.length)out['set-cookie']=cookies;res.writeHead(response.status,out);res.end(Buffer.from(await response.arrayBuffer()));}catch{console.error('synthetic private browser fixture failed');res.writeHead(500);res.end();}});
  await new Promise(r=>server.listen(browserPort,'127.0.0.1',r));
  const rejectedTarget = path => new Promise((resolve,reject)=>{const req=httpsRequest(origin,{path,method:'GET',rejectUnauthorized:false},res=>{res.resume();res.on('end',()=>resolve(res.statusCode));});req.on('error',reject);req.end();});
  assert.equal(await rejectedTarget('http://private-browser-fixture.test/seed'),400);
  assert.equal(await rejectedTarget('//private-browser-fixture.test/seed'),400);
  const seed=await runtime.dispatchFetch('http://private-browser-fixture.test/seed',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({origin,identityId:identity.id})});assert.equal(seed.status,204);
  browser=await chromium.launch({headless:true});
  async function signIn(){const context=await browser.newContext({ignoreHTTPSErrors:true}), page=await context.newPage();page.setDefaultTimeout(10000);await page.goto(origin+'/login');await page.getByLabel('Email').fill('member@example.invalid');await page.getByTestId('zitadel-input-password').fill(password);await page.getByRole('button',{name:'Sign in',exact:true}).click();await page.waitForURL('**/app');assert.equal((await page.reload()).status(),200);assert.equal((await context.request.get(origin+'/app/session')).status(),200);const sessionId=observations.at(-1);assert.ok(sessionId);return {context,page,sessionId};}
  const missing=await browser.newContext({ignoreHTTPSErrors:true}); const missingPage=await missing.newPage(); assert.equal((await missingPage.goto(origin+'/app')).status(),401); await missing.close();
  const first=await signIn(), neighbor=await signIn(); assert.notEqual(first.sessionId,neighbor.sessionId);
  const before=whoamiCalls;
  for(const session of [first,neighbor]) { const jar=jars.get(session.sessionId);assert(jar);const actual=await fetch(publicURL+'/sessions/whoami',{headers:{cookie:jar,'cache-control':'no-store'},cache:'no-store'});assert.equal(actual.status,200); }
  assert.equal((await first.context.request.get(origin+'/app/session')).status(),200);
  assert.equal((await neighbor.context.request.get(origin+'/app/session')).status(),200);
  assert.equal(whoamiCalls,before,'successful projection must not call stock WhoAmI');
  if(rollback) {
    // Reconfigure the actual browser worker while keeping its origin and DO storage.
    runtimeOptions.workers[0].bindings.KRATOS_SESSION_READ_PROFILE='off';
    delete runtimeOptions.workers[0].serviceBindings.KRATOS_COOKIE_DIGEST;
    delete runtimeOptions.workers[0].serviceBindings.KRATOS_LIVE_SESSION_READER;
    await runtime.setOptions(convertV4MiniflareOptions(runtimeOptions));
    const stockBefore=whoamiCalls;
    assert.equal((await first.context.request.get(origin+'/app/session')).status(),200);
    assert.equal((await neighbor.context.request.get(origin+'/app/session')).status(),200);
    assert.equal(whoamiCalls,stockBefore+2,'both persisted sessions use stock WhoAmI after switch');
  }
  assert.equal((await fetch(adminURL+'/sessions/'+encodeURIComponent(first.sessionId),{method:'DELETE'})).status,204);
  assert.equal((await first.context.request.get(origin+'/app/session')).status(),401);
  assert.equal((await fetch(publicURL+'/sessions/whoami',{headers:{cookie:jars.get(first.sessionId),'cache-control':'no-store'},cache:'no-store'})).status,401);
  assert.equal((await neighbor.context.request.get(origin+'/app/session')).status(),200);
  if(rollback) assert.equal(whoamiCalls,before+4,'post-switch target and neighbor use stock WhoAmI');
  else assert.equal(whoamiCalls,before,'revocation and neighbor projection must not call stock WhoAmI');
  if (highestAvailable && !rollback) {
    const authorize = () => neighbor.context.request.get(origin+'/app/session');
    const stockNeighbor = () => fetch(publicURL+'/sessions/whoami',{
      headers:{cookie:jars.get(neighbor.sessionId),'cache-control':'no-store'}, cache:'no-store',
    });
    const setAal = value => sql(`UPDATE identities SET available_aal=${value} WHERE id='${identity.id}'`);
    setAal("'aal2'");
    try {
      assert.equal((await stockNeighbor()).status,403);
      assert.equal((await authorize()).status(),401);
      assert.equal(whoamiCalls,before+1,'higher assurance uses the authoritative fallback');
    } finally { setAal('NULL'); }
    sql('ALTER FUNCTION mapi_live_session.read_session_highest_available(uuid,uuid,bytea) RENAME TO read_session');
    try {
      assert.equal((await authorize()).status(),503);
      assert.equal(whoamiCalls,before+1,'wrong named routine does not authorize or fall back');
    } finally {
      sql('ALTER FUNCTION mapi_live_session.read_session(uuid,uuid,bytea) RENAME TO read_session_highest_available');
    }
    assert.equal((await authorize()).status(),200);
  }
  await first.context.close();await neighbor.context.close();
  if(rollback) {
    sql(`DELETE FROM mapi_identity_owner WHERE identity_id='${identity.id}'`);
    assert.equal((await fetch(adminURL+'/identities/'+encodeURIComponent(identity.id),{method:'DELETE'})).status,204);
    assert.equal(sql("SELECT (SELECT count(*) FROM identities) || ':' || (SELECT count(*) FROM sessions) || ':' || (SELECT count(*) FROM mapi_identity_owner)"),'0:0:0');
    assert.equal(ledger(),initialLedger,'complete migration ledger preserved');
    console.log('PASS local rollback: stock lifecycle, 338-entry ledger unchanged, zero identities/sessions/owners');
  }

  console.log(`PASS stock WhoAmI differential with private cookie Wasm and scoped PostgreSQL reader (${requiredAal}${managed?', managed PostgreSQL 18':''})`);

} finally {
  await browser?.close();await runtime?.dispose();
  if(kratos && kratos.exitCode===null && kratos.signalCode===null){const exited=new Promise(r=>kratos.once('exit',r));kratos.kill('SIGTERM');await exited;}
  if(server)await new Promise(r=>server.close(r));
  try {
    if(container){execFileSync('docker',['rm','-f',container],{stdio:'ignore'});assert.throws(()=>execFileSync('docker',['inspect',container],{stdio:'ignore'}),'disposable database removed');}
  } finally { await rm(temp,{recursive:true,force:true}); }
}
