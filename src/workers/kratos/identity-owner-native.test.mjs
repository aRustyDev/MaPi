// Disposable stock Kratos PostgreSQL and local workerd; no hosted resources.
import assert from 'node:assert/strict';
import {prepareSQL,cleanupSQL,expireSessionSQL} from './stage-a-synthetic.mjs';
import { stageALane } from './stage-a-lanes.mjs';
import {createHash,randomBytes} from 'node:crypto';
import {execFileSync,spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
const laneName = process.env.SYNTHETIC_STAGE_LANE;
const lane = stageALane(laneName);
const database = lane.dedicatedDatabase ?? 'kratos';
const binary=process.env.MAPI_KRATOS_BINARY || '/private/tmp/mapi-kratos-stock-v26/kratos';
assert.equal(createHash('sha256').update(await readFile(binary)).digest('hex'),'d925cc8ecc2237d79c11c37d755ef7861748c6aceff697f6b16e0a00c3b369d4');
const temp=await mkdtemp(join(tmpdir(),'mapi-owner-')), container='mapi-owner-'+randomBytes(8).toString('hex');
let child,runtime,started=false;
const sql=input=>execFileSync('docker',['exec','-i',container,'psql','-X','-qAt','-v','ON_ERROR_STOP=1','-U','postgres','-d',database],{input,encoding:'utf8'}).trim();
async function port(){const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
try {
  const password=randomBytes(24).toString('hex');
  execFileSync('docker',['run','-d','--rm','--name',container,'-e','POSTGRES_PASSWORD','-e','POSTGRES_DB='+database,'-p','127.0.0.1::5432','postgres:17-alpine'],{env:{PATH:process.env.PATH,HOME:process.env.HOME,POSTGRES_PASSWORD:password},stdio:'ignore',timeout:60000});started=true;
  let ready=false;for(let i=0;i<100;i++){try{execFileSync('docker',['exec',container,'pg_isready','-U','postgres','-d',database],{stdio:'ignore'});ready=true;break;}catch{}await new Promise(r=>setTimeout(r,100));}assert.ok(ready);
  const dbPort=execFileSync('docker',['port',container,'5432'],{encoding:'utf8'}).trim().split(':').at(-1);
  const dsn=`postgres://postgres:${password}@127.0.0.1:${dbPort}/${database}?sslmode=disable`;
  const pub=await port();let admin;do{admin=await port();}while(admin===pub);
  const publicURL=`http://127.0.0.1:${pub}`,adminURL=`http://127.0.0.1:${admin}`;
  const schema=new URL('../../experiments/kratos-workers-poc/identity.schema.json',import.meta.url).pathname;
  const config={version:'v1.3.0',serve:{public:{host:'127.0.0.1',port:pub,base_url:publicURL+'/'},admin:{host:'127.0.0.1',port:admin,base_url:adminURL+'/'}},selfservice:{default_browser_return_url:publicURL+'/welcome',allowed_return_urls:[publicURL],methods:{password:{enabled:true}},flows:{error:{ui_url:publicURL+'/error'},login:{ui_url:publicURL+'/login'},registration:{ui_url:publicURL+'/registration'},settings:{ui_url:publicURL+'/settings'},recovery:{ui_url:publicURL+'/recovery'},verification:{ui_url:publicURL+'/verification'}}},identity:{default_schema_id:'default',schemas:[{id:'default',url:'file://'+schema}]},hashers:{algorithm:'argon2'},log:{level:'error',leak_sensitive_values:false}};
  const file=join(temp,'config.json');await writeFile(file,JSON.stringify(config));
  const env={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR,DSN:dsn,SECRETS_COOKIE:randomBytes(32).toString('hex'),SECRETS_CIPHER:randomBytes(16).toString('hex')};
  execFileSync(binary,['migrate','sql','-c',file,'-e','--yes'],{env,stdio:'ignore',timeout:60000});child=spawn(binary,['serve','-c',file,'--dev'],{env,stdio:'ignore'});
  ready=false;for(let i=0;i<100;i++){if(child.exitCode!==null)throw Error('Kratos exited');try{if((await fetch(publicURL+'/health/ready')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}assert.ok(ready);
  const created=await fetch(adminURL+'/identities',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({schema_id:'default',traits:{email:'member@example.invalid'},credentials:{password:{config:{password:'synthetic-password-72!'}}}})});assert.equal(created.status,201);const identity=await created.json();
  const nid=sql(`SELECT nid FROM identities WHERE id='${identity.id}'`);assert.match(nid,/^[0-9a-f-]{36}$/);
  // Verify Stage A setup against the real migrated schema, before the owner
  // fixture's independent tables are installed. All state is disposable.
  const stageEmail='stage-a-0123456789abcdef0123456789abcdef@example.invalid';
  const staged=await fetch(adminURL+'/identities',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({schema_id:'default',traits:{email:stageEmail},credentials:{password:{config:{password:'synthetic-stage-a-72!'}}}})});assert.equal(staged.status,201);const stageIdentity=await staged.json();
  sql(`CREATE ROLE ${lane.ownerRole} LOGIN PASSWORD 'synthetic-stage-owner'`);
  sql(prepareSQL(stageIdentity.id,stageEmail,nid,database,laneName));
  assert.equal(sql(`SELECT organization FROM mapi_identity_binding WHERE project='${lane.scope.projectId}'`), lane.scope.orgId);
  assert.equal(sql(`SELECT count(*) FROM mapi_identity_owner WHERE external_id='${stageEmail}' AND identity_id='${stageIdentity.id}'`),'1');
  assert.equal(sql(`SELECT has_column_privilege('${lane.ownerRole}','identity_credentials','config','SELECT')`),'f');
  async function login() {
    const flow=await (await fetch(publicURL+'/self-service/login/api')).json();
    const response=await fetch(publicURL+'/self-service/login?flow='+encodeURIComponent(flow.id),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({method:'password',identifier:stageEmail,password:'synthetic-stage-a-72!'})});
    assert.equal(response.status,200);return response.json();
  }
  const first=await login(),neighbor=await login();
  const whoami=token=>fetch(publicURL+'/sessions/whoami',{headers:{'X-Session-Token':token}});
  assert.equal((await whoami(first.session_token)).status,200);assert.equal((await whoami(neighbor.session_token)).status,200);
  assert.equal(sql(expireSessionSQL(stageIdentity.id,stageEmail,'00000000-0000-0000-0000-000000000000',first.session.id)),'0');
  assert.equal(sql(expireSessionSQL(identity.id,stageEmail,nid,first.session.id)),'0');
  assert.equal(sql(expireSessionSQL(stageIdentity.id,'stage-a-ffffffffffffffffffffffffffffffff@example.invalid',nid,first.session.id)),'0');
  assert.equal(sql(expireSessionSQL(stageIdentity.id,stageEmail,nid,neighbor.session.id.replace(/^./,neighbor.session.id[0]==='0'?'1':'0'))),'0');
  assert.equal(sql(expireSessionSQL(stageIdentity.id,stageEmail,nid,first.session.id)),'1');
  assert.equal(sql(`SELECT active AND expires_at<clock_timestamp() FROM sessions WHERE id='${first.session.id}'`),'t');
  assert.equal((await whoami(first.session_token)).status,401);assert.equal((await whoami(neighbor.session_token)).status,200);
  sql(cleanupSQL(stageIdentity.id,stageEmail,nid));
  assert.equal((await fetch(adminURL+'/identities/'+stageIdentity.id,{method:'DELETE'})).status,204);
  sql(`DROP TABLE mapi_identity_owner,mapi_identity_binding,mapi_identity_database; DROP OWNED BY ${lane.ownerRole}; DROP ROLE ${lane.ownerRole}`);

  sql(`CREATE TABLE mapi_identity_database (singleton BOOLEAN PRIMARY KEY CHECK(singleton), organization TEXT NOT NULL UNIQUE); CREATE TABLE mapi_identity_binding (project TEXT PRIMARY KEY, organization TEXT NOT NULL REFERENCES mapi_identity_database(organization), generation BIGINT NOT NULL, schema_id TEXT NOT NULL, schema_version BIGINT NOT NULL); CREATE TABLE mapi_identity_owner (external_id TEXT PRIMARY KEY, identity_id UUID NOT NULL UNIQUE REFERENCES identities(id)); INSERT INTO mapi_identity_database VALUES(TRUE,'org-a'); INSERT INTO mapi_identity_binding VALUES('proj-a','org-a',1,'default',1); INSERT INTO mapi_identity_owner VALUES('synthetic','${identity.id}');`);
  sql(`CREATE ROLE mapi_owner LOGIN PASSWORD 'synthetic-reader'; GRANT CONNECT ON DATABASE ${database} TO mapi_owner; GRANT USAGE ON SCHEMA public TO mapi_owner; GRANT SELECT (id,nid,state,schema_id) ON identities TO mapi_owner; GRANT SELECT (identity_id) ON mapi_identity_owner TO mapi_owner; GRANT SELECT (project,organization,generation,schema_id,schema_version) ON mapi_identity_binding TO mapi_owner; GRANT SELECT (organization,singleton) ON mapi_identity_database TO mapi_owner; GRANT UPDATE (generation) ON mapi_identity_binding TO mapi_owner; GRANT UPDATE (organization) ON mapi_identity_database TO mapi_owner; GRANT SELECT (id,nid,identity_id,identity_credential_type_id) ON identity_credentials TO mapi_owner; GRANT SELECT (id,name) ON identity_credential_types TO mapi_owner; GRANT SELECT (nid,identity_credential_id,identity_credential_type_id,identifier) ON identity_credential_identifiers TO mapi_owner;`);
  assert.equal(sql(`SELECT has_column_privilege('mapi_owner','identity_credentials','config','SELECT')`),'f');
  const readerDsn=`postgres://mapi_owner:synthetic-reader@127.0.0.1:${dbPort}/${database}?sslmode=disable`;
  const wrangler=join(process.cwd(),'node_modules/.bin/wrangler');
  execFileSync(wrangler,['deploy','--config','src/workers/kratos/wrangler.identity-owner.example.jsonc','--dry-run','--outdir',join(temp,'bundle')],{env:{PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR,XDG_CONFIG_HOME:join(temp,'wrangler')},stdio:'ignore',timeout:30000});
  const bundle=await readFile(join(temp,'bundle','identity-owner-service.js'),'utf8');
  const caller=`export default {async fetch(req,env){try{const {scope,identifier,foreignNetwork}=await req.json();return Response.json({id:await (foreignNetwork?env.OTHER:env.OWNER).lookup(scope,identifier)});}catch{return new Response(null,{status:503});}}}`;
  runtime=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,telemetry:{enabled:false},workers:[{name:'caller',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'caller.mjs',contents:caller}],serviceBindings:{OWNER:{name:'owner',entrypoint:'IdentityOwner'},OTHER:{name:'owner-other',entrypoint:'IdentityOwner'}}},{name:'owner',compatibilityDate:'2026-11-25',compatibilityFlags:['nodejs_compat'],modules:[{type:'ESModule',path:'owner.mjs',contents:bundle}],hyperdrives:{KRATOS_POSTGRES:readerDsn},bindings:{OWNER_ORGANIZATION:'org-a',OWNER_DATABASE:'db-a',OWNER_NETWORK:nid}},{name:'owner-other',compatibilityDate:'2026-11-25',compatibilityFlags:['nodejs_compat'],modules:[{type:'ESModule',path:'owner.mjs',contents:bundle}],hyperdrives:{KRATOS_POSTGRES:readerDsn},bindings:{OWNER_ORGANIZATION:'org-a',OWNER_DATABASE:'db-a',OWNER_NETWORK:'00000000-0000-0000-0000-000000000000'}}]}));await runtime.ready;
  const call=async(scope,identifier='member@example.invalid')=>{const r=await runtime.dispatchFetch('http://caller.test/',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({scope,identifier})});assert.equal(r.status,200);return (await r.json()).id;};
  const scope={projectId:'proj-a',orgId:'org-a',database:'db-a',generation:1,schemaId:'default',schemaVersion:1};
  assert.equal(await call(scope),identity.id);assert.equal(await call(scope,'  MEMBER@EXAMPLE.INVALID  '),identity.id);
  const held=spawn('docker',['exec','-i',container,'psql','-X','-qAt','-v','ON_ERROR_STOP=1','-U','postgres','-d',database],{stdio:['pipe','ignore','pipe']});
  const heldExit=new Promise((resolve,reject)=>{held.once('error',reject);held.once('exit',code=>code===0?resolve():reject(Error('lock holder failed')));});
  held.stdin.end("BEGIN; SELECT project FROM mapi_identity_binding WHERE project='proj-a' FOR UPDATE; SELECT pg_sleep(8); COMMIT;");
  let holding=false;for(let i=0;i<100;i++){if(sql("SELECT count(*) FROM pg_stat_activity WHERE wait_event='PgSleep'")==='1'){holding=true;break;}await new Promise(r=>setTimeout(r,50));}assert.ok(holding,'fixture did not acquire row lock');
  const before=Date.now();const blocked=await runtime.dispatchFetch('http://caller.test/',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({scope,identifier:'member@example.invalid'})});assert.equal(blocked.status,503);assert.ok(Date.now()-before<2000,'row lock was not bounded');
  assert.equal(sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='mapi_kratos_owner' AND wait_event_type='Lock'"),'0','server left an owner lock waiter');
  await heldExit;assert.equal(await call(scope),identity.id);
  const foreign=await runtime.dispatchFetch('http://caller.test/',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({scope,identifier:'member@example.invalid',foreignNetwork:true})});assert.equal(foreign.status,200);assert.equal((await foreign.json()).id,null);
  for(const change of [{orgId:'org-b'},{database:'db-b'},{projectId:'proj-b'},{generation:2},{schemaId:'foreign'},{schemaVersion:2}])assert.equal(await call({...scope,...change}),null);
  assert.equal(await call(scope,'missing@example.invalid'),null);assert.equal(await call(scope,'é@example.invalid'),null);
  sql(`UPDATE identity_credential_identifiers SET identifier='other@example.invalid' WHERE identifier='member@example.invalid'`);assert.equal(await call(scope),null);
  sql(`UPDATE identity_credential_identifiers SET identifier='member@example.invalid' WHERE identifier='other@example.invalid'`);assert.equal(await call(scope),identity.id);
  sql(`UPDATE identities SET state='inactive' WHERE id='${identity.id}'`);assert.equal(await call(scope),null);
  sql(`UPDATE identities SET state='active' WHERE id='${identity.id}'; DELETE FROM mapi_identity_owner WHERE identity_id='${identity.id}'`);assert.equal(await call(scope),null);
  sql('REVOKE SELECT (identifier) ON identity_credential_identifiers FROM mapi_owner');
  const unavailable=await runtime.dispatchFetch('http://caller.test/',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({scope,identifier:'member@example.invalid'})});assert.equal(unavailable.status,503);
  console.log('PASS private owner: stock Kratos PostgreSQL, normalized identifier, scope, schema, inactive and unowned denials');
} finally {await runtime?.dispose();if(child&&child.exitCode===null&&child.signalCode===null){const exited=new Promise(r=>child.once('exit',r));child.kill('SIGTERM');await exited;}if(started)try{execFileSync('docker',['rm','-f',container],{stdio:'ignore'});}catch{}await rm(temp,{recursive:true,force:true});}
