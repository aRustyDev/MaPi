// Disposable stock Kratos PostgreSQL and local workerd; no hosted resources.
import assert from 'node:assert/strict';
import {prepareSQL,cleanupSQL,expireSessionSQL} from './stage-a-synthetic.mjs';
import {liveSessionDigestSQL} from './live-session-digest-sql.mjs';
import pg from 'pg';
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
const source=process.env.MAPI_KRATOS_SOURCE || '/private/tmp/mapi-kratos-upstream';
assert.equal(execFileSync('git',['-C',source,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),'9d7085948039ffb8960160d4979f71527b5cf4d5');
const stockSchema=JSON.parse(await readFile(join(source,'embedx/config.schema.json'),'utf8'));
assert.equal(stockSchema.properties.session.properties.whoami.properties.required_aal.$ref,'#/definitions/featureRequiredAal');
assert.equal(stockSchema.definitions.featureRequiredAal.default,'highest_available');
const temp=await mkdtemp(join(tmpdir(),'mapi-owner-')), container='mapi-owner-'+randomBytes(8).toString('hex');
let child,aalChild,runtime,started=false;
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
  const config={version:'v1.3.0',session:{whoami:{required_aal:'aal1'}},serve:{public:{host:'127.0.0.1',port:pub,base_url:publicURL+'/'},admin:{host:'127.0.0.1',port:admin,base_url:adminURL+'/'}},selfservice:{default_browser_return_url:publicURL+'/welcome',allowed_return_urls:[publicURL],methods:{password:{enabled:true}},flows:{error:{ui_url:publicURL+'/error'},login:{ui_url:publicURL+'/login'},registration:{ui_url:publicURL+'/registration'},settings:{ui_url:publicURL+'/settings'},recovery:{ui_url:publicURL+'/recovery'},verification:{ui_url:publicURL+'/verification'}}},identity:{default_schema_id:'default',schemas:[{id:'default',url:'file://'+schema}]},hashers:{algorithm:'argon2'},log:{level:'error',leak_sensitive_values:false}};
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
  sql("CREATE ROLE mapi_digest_owner NOLOGIN; CREATE ROLE mapi_digest_reader LOGIN PASSWORD 'synthetic-digest-reader'; CREATE ROLE mapi_digest_unrelated NOLOGIN");
  const setupDigest={database,ownerRole:'mapi_digest_owner',readerRole:'mapi_digest_reader',network:nid,project:lane.scope.projectId,organization:lane.scope.orgId,schemaId:lane.scope.schemaId,generation:lane.scope.generation,schemaVersion:lane.scope.schemaVersion,requiredAal:'aal1'};
  assert.throws(()=>liveSessionDigestSQL({...setupDigest,network:'00000000-0000-0000-0000-000000000000'}));
  const rejectedInstall=input=>execFileSync('docker',['exec','-i',container,'psql','-X','-qAt','-v','ON_ERROR_STOP=1','-U','postgres','-d',database],{input,encoding:'utf8',stdio:['pipe','pipe','pipe']});
  sql('GRANT mapi_digest_owner TO mapi_digest_unrelated');assert.throws(()=>rejectedInstall(liveSessionDigestSQL(setupDigest)));sql('REVOKE mapi_digest_owner FROM mapi_digest_unrelated');
  sql('GRANT SELECT (token) ON sessions TO mapi_digest_reader');assert.throws(()=>rejectedInstall(liveSessionDigestSQL(setupDigest)));sql('REVOKE SELECT (token) ON sessions FROM mapi_digest_reader');
  sql('GRANT UPDATE (active) ON sessions TO mapi_digest_reader');assert.throws(()=>rejectedInstall(liveSessionDigestSQL(setupDigest)));sql('REVOKE UPDATE (active) ON sessions FROM mapi_digest_reader');
  sql('GRANT DELETE ON identities TO mapi_digest_reader');assert.throws(()=>rejectedInstall(liveSessionDigestSQL(setupDigest)));sql('REVOKE DELETE ON identities FROM mapi_digest_reader');
  sql('GRANT MAINTAIN ON sessions TO mapi_digest_reader');assert.throws(()=>rejectedInstall(liveSessionDigestSQL(setupDigest)));sql('REVOKE MAINTAIN ON sessions FROM mapi_digest_reader');
  sql('ALTER DEFAULT PRIVILEGES FOR ROLE postgres GRANT EXECUTE ON FUNCTIONS TO mapi_digest_unrelated');assert.throws(()=>rejectedInstall(liveSessionDigestSQL(setupDigest)));sql('ALTER DEFAULT PRIVILEGES FOR ROLE postgres REVOKE EXECUTE ON FUNCTIONS FROM mapi_digest_unrelated');
  sql('ALTER DEFAULT PRIVILEGES FOR ROLE postgres GRANT EXECUTE ON FUNCTIONS TO mapi_digest_reader WITH GRANT OPTION');assert.throws(()=>rejectedInstall(liveSessionDigestSQL(setupDigest)));sql('ALTER DEFAULT PRIVILEGES FOR ROLE postgres REVOKE EXECUTE ON FUNCTIONS FROM mapi_digest_reader');
  sql('ALTER DEFAULT PRIVILEGES FOR ROLE mapi_digest_owner GRANT USAGE ON SCHEMAS TO mapi_digest_unrelated');assert.throws(()=>rejectedInstall(liveSessionDigestSQL(setupDigest)));sql('ALTER DEFAULT PRIVILEGES FOR ROLE mapi_digest_owner REVOKE USAGE ON SCHEMAS FROM mapi_digest_unrelated');
  sql(liveSessionDigestSQL(setupDigest));
  const digestClient=new pg.Client({connectionString:`postgres://mapi_digest_reader:synthetic-digest-reader@127.0.0.1:${dbPort}/${database}?sslmode=disable`});await digestClient.connect();
  const tokenHash=value=>createHash('sha256').update(value).digest();
  let routine='read_session';
  const inspect=async(session=first.session.id,identityId=stageIdentity.id,digest=tokenHash(first.session_token))=>(await digestClient.query(`SELECT * FROM mapi_live_session.${routine}($1,$2,$3)`,[session,identityId,digest])).rows[0];
  await assert.rejects(digestClient.query('SELECT * FROM mapi_live_session.read_session_highest_available($1,$2,$3)',[first.session.id,stageIdentity.id,tokenHash(first.session_token)]));
  assert.equal((await inspect()).status,'active');
  await assert.rejects(digestClient.query('SELECT token FROM public.sessions LIMIT 1'));
  await assert.rejects(digestClient.query('SELECT config FROM public.identity_credentials LIMIT 1'));
  assert.equal(sql("SELECT has_table_privilege('mapi_digest_reader','public.sessions','SELECT')"),'f');
  assert.equal(sql("SELECT has_column_privilege('mapi_digest_owner','public.sessions','token','SELECT') AND NOT pg_has_role('mapi_digest_reader','mapi_digest_owner','MEMBER')"),'t');
  assert.equal(sql("SELECT has_function_privilege('mapi_digest_unrelated','mapi_live_session.read_session(uuid,uuid,bytea)','EXECUTE')"),'f');
  assert.equal((await inspect(first.session.id,identity.id)).status,'unauthenticated');
  assert.equal((await inspect(first.session.id,stageIdentity.id,tokenHash('wrong'))).status,'unauthenticated');
  assert.equal((await inspect(first.session.id,stageIdentity.id,Buffer.from('short'))).status,'unauthenticated');
  sql(`UPDATE mapi_identity_binding SET generation=generation+1 WHERE project='${lane.scope.projectId}'`);assert.equal((await inspect()).status,'unauthenticated');sql(`UPDATE mapi_identity_binding SET generation=generation-1 WHERE project='${lane.scope.projectId}'`);
  sql(`DELETE FROM mapi_identity_owner WHERE identity_id='${stageIdentity.id}'`);assert.equal((await inspect()).status,'unauthenticated');sql(`INSERT INTO mapi_identity_owner VALUES ('${stageEmail}','${stageIdentity.id}')`);
  sql(`UPDATE identities SET state='inactive' WHERE id='${stageIdentity.id}'`);assert.equal((await whoami(first.session_token)).status,401);assert.equal((await inspect()).status,'unauthenticated');sql(`UPDATE identities SET state='active' WHERE id='${stageIdentity.id}'`);
  sql(`UPDATE identities SET available_aal='aal2' WHERE id='${stageIdentity.id}'`);
  const aalPub=await port();let aalAdmin;do{aalAdmin=await port();}while(aalAdmin===aalPub);const aalURL=`http://127.0.0.1:${aalPub}`;
  const aalConfig={...config,session:undefined,serve:{public:{host:'127.0.0.1',port:aalPub,base_url:aalURL+'/'},admin:{host:'127.0.0.1',port:aalAdmin,base_url:`http://127.0.0.1:${aalAdmin}/`}}};
  const aalFile=join(temp,'aal-config.json');await writeFile(aalFile,JSON.stringify(aalConfig));aalChild=spawn(binary,['serve','-c',aalFile,'--dev'],{env,stdio:'ignore'});
  let aalReady=false;for(let i=0;i<100;i++){if(aalChild.exitCode!==null)throw Error('AAL stock server exited');try{if((await fetch(aalURL+'/health/ready')).ok){aalReady=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}assert.ok(aalReady);
  assert.equal((await fetch(aalURL+'/sessions/whoami',{headers:{'X-Session-Token':first.session_token}})).status,403);assert.equal((await inspect()).status,'fallback');sql(`UPDATE identities SET available_aal=NULL WHERE id='${stageIdentity.id}'`);
  const savedMethods=sql(`SELECT authentication_methods::text FROM sessions WHERE id='${first.session.id}'`);
  sql(`UPDATE sessions SET authentication_methods='[{}]'::jsonb WHERE id='${first.session.id}'`);assert.equal((await inspect()).status,'fallback');
  const restoreMethods=new pg.Client({connectionString:dsn});await restoreMethods.connect();try{await restoreMethods.query('UPDATE sessions SET authentication_methods=$1::jsonb WHERE id=$2',[savedMethods,first.session.id]);}finally{await restoreMethods.end();}
  // Fresh, default-config stock WhoAmI and the narrow highest-available path.
  sql('DROP SCHEMA mapi_live_session CASCADE');
  sql('GRANT SELECT (identifier) ON identity_credential_identifiers TO mapi_digest_reader');
  assert.throws(()=>rejectedInstall(liveSessionDigestSQL({...setupDigest,requiredAal:'highest_available'})));
  sql('REVOKE SELECT (identifier) ON identity_credential_identifiers FROM mapi_digest_reader');
  sql(liveSessionDigestSQL({...setupDigest,requiredAal:'highest_available'}));
  routine='read_session_highest_available';
  await assert.rejects(digestClient.query('SELECT * FROM mapi_live_session.read_session($1,$2,$3)',[first.session.id,stageIdentity.id,tokenHash(first.session_token)]));
  const stockWhoami=token=>fetch(aalURL+'/sessions/whoami',{headers:{'X-Session-Token':token}});
  assert.equal((await stockWhoami(first.session_token)).status,200);
  assert.equal((await inspect()).status,'active');
  // Stock rejects an empty session credential; its digest must never authenticate.
  const tokenWriter=new pg.Client({connectionString:dsn});await tokenWriter.connect();
  try {
    await tokenWriter.query('UPDATE sessions SET token=$1 WHERE id=$2',['',first.session.id]);
    assert.equal((await stockWhoami('')).status,401);
    assert.equal((await inspect(first.session.id,stageIdentity.id,tokenHash(''))).status,'unauthenticated');
    await tokenWriter.query('UPDATE sessions SET token=$1 WHERE id=$2',[first.session_token,first.session.id]);
  } finally { await tokenWriter.end(); }
  assert.deepEqual(Object.keys(await inspect()).sort(),['expires_at','status']);
  // Kratos stores UTC in PostgreSQL timestamp without time zone. Reader session
  // settings must not reinterpret an expired timestamp as a future instant.
  sql(`CREATE TABLE fixture_expiry_backup AS SELECT id,expires_at FROM sessions WHERE id='${first.session.id}'`);
  await digestClient.query("SET TIME ZONE 'America/Los_Angeles'");
  sql(`UPDATE sessions SET expires_at=timezone('UTC',clock_timestamp())-interval '1 minute' WHERE id='${first.session.id}'`);
  assert.equal((await stockWhoami(first.session_token)).status,401);
  assert.equal((await inspect()).status,'unauthenticated');
  sql('UPDATE sessions s SET expires_at=b.expires_at FROM fixture_expiry_backup b WHERE s.id=b.id; DROP TABLE fixture_expiry_backup');
  await digestClient.query("SET TIME ZONE 'UTC'");
  sql(`UPDATE identities SET available_aal='aal2' WHERE id='${stageIdentity.id}'`);
  assert.equal((await stockWhoami(first.session_token)).status,403);
  assert.equal((await inspect()).status,'fallback');
  sql(`UPDATE identities SET available_aal=NULL WHERE id='${stageIdentity.id}'`);
  sql(`UPDATE identity_credential_identifiers SET identifier='' WHERE identity_id='${stageIdentity.id}' AND nid='${nid}'`);
  assert.equal((await inspect()).status,'fallback');
  sql(`UPDATE identity_credential_identifiers SET identifier='${stageEmail}' WHERE identity_id='${stageIdentity.id}' AND nid='${nid}'`);
  assert.equal((await inspect(first.session.id,stageIdentity.id,tokenHash('wrong'))).status,'unauthenticated');
  await assert.rejects(digestClient.query('SELECT config FROM public.identity_credentials LIMIT 1'));
  await assert.rejects(digestClient.query('SELECT identifier FROM public.identity_credential_identifiers LIMIT 1'));
  // Save secrets only inside the disposable database, never in output.
  sql(`CREATE TABLE fixture_password_backup AS SELECT id,config FROM identity_credentials WHERE identity_id='${stageIdentity.id}' AND nid='${nid}'`);
  const updateConfig=async configValue=>{ const c=new pg.Client({connectionString:dsn});await c.connect();try{await c.query('UPDATE identity_credentials SET config=$1::jsonb WHERE identity_id=$2 AND nid=$3',[JSON.stringify(configValue),stageIdentity.id,nid]);}finally{await c.end();} };
  for(const configValue of [null, [], 'bad', {hashed_password:7}, {hashed_password:'synthetic',HASHED_PASSWORD:false}, {hashed_password:'synthetic',use_password_migration_hook:'yes'}, {hashed_password:'synthetic',extra:true}]) {
    await updateConfig(configValue);
    assert.equal((await inspect()).status,'fallback','unproven password config');
  }
  sql('UPDATE identity_credentials c SET config=b.config FROM fixture_password_backup b WHERE c.id=b.id');
  const writer=new pg.Client({connectionString:dsn});await writer.connect();
  try {
    for(const amr of [null,{},[],[{}],[{method:'password',aal:'aal1',completed_at:'not-a-time'}],[{method:'password',aal:'aal1',completed_at:'2026-02-30T00:00:00Z'}],[{method:'password',aal:'aal1',completed_at:'2026-01-01T24:00:00Z'}],[{method:'password',aal:'aal1',completed_at:'2026-01-01T00:00:00Z',provider:3}],[{method:'password',aal:'aal1',completed_at:'2026-01-01T00:00:00Z',Completed_At:3}],[{method:'v0.6_legacy_session'}],[{method:'password',aal:'aal1',completed_at:'2026-01-01T00:00:00Z'},{method:'totp',aal:'aal2'}]]) {
      await writer.query('UPDATE sessions SET authentication_methods=$1::jsonb WHERE id=$2',[JSON.stringify(amr),first.session.id]);
      assert.equal((await inspect()).status,'fallback','unproven AMR');
      if (amr?.[0]?.completed_at === 'not-a-time') assert.equal((await stockWhoami(first.session_token)).status,401);
    }
    await writer.query('UPDATE sessions SET authentication_methods=$1::jsonb WHERE id=$2',[savedMethods,first.session.id]);
  } finally { await writer.end(); }
  assert.equal((await inspect()).status,'active');
  // A real TOTP credential makes default highest_available reject the session.
  sql(`INSERT INTO identity_credentials(id,nid,identity_id,identity_credential_type_id,config,created_at,updated_at) SELECT '30000000-0000-0000-0000-000000000001','${nid}','${stageIdentity.id}',id,'{"totp_url":"otpauth://totp/example?secret=JBSWY3DPEHPK3PXP"}'::jsonb,now(),now() FROM identity_credential_types WHERE name='totp'`);
  assert.equal((await stockWhoami(first.session_token)).status,403);
  assert.equal((await inspect()).status,'fallback');
  sql("DELETE FROM identity_credentials WHERE id='30000000-0000-0000-0000-000000000001'");
  sql(`UPDATE identities SET available_aal=NULL WHERE id='${stageIdentity.id}'`);
  sql(`INSERT INTO identity_credential_types(id,name) VALUES ('30000000-0000-0000-0000-000000000002','synthetic_unknown'); INSERT INTO identity_credentials(id,nid,identity_id,identity_credential_type_id,config,created_at,updated_at) VALUES ('30000000-0000-0000-0000-000000000003','${nid}','${stageIdentity.id}','30000000-0000-0000-0000-000000000002','{}',now(),now())`);
  assert.equal((await inspect()).status,'fallback');
  sql("DELETE FROM identity_credentials WHERE id='30000000-0000-0000-0000-000000000003'; DELETE FROM identity_credential_types WHERE id='30000000-0000-0000-0000-000000000002'; DROP TABLE fixture_password_backup");
  sql('DROP SCHEMA mapi_live_session CASCADE');sql(liveSessionDigestSQL(setupDigest));routine='read_session';
  sql(`UPDATE sessions SET token='synthetic-rotated-token' WHERE id='${first.session.id}'`);
  assert.equal((await whoami(first.session_token)).status,401);assert.equal((await inspect()).status,'unauthenticated');
  const repair=new pg.Client({connectionString:dsn});await repair.connect();try{await repair.query('UPDATE sessions SET token=$1 WHERE id=$2',[first.session_token,first.session.id]);}finally{await repair.end();}
  assert.equal((await whoami(first.session_token)).status,200);assert.equal((await inspect()).status,'active');
  const revoked=await login();assert.equal((await fetch(adminURL+'/sessions/'+revoked.session.id,{method:'DELETE'})).status,204);assert.equal((await whoami(revoked.session_token)).status,401);assert.equal((await inspect(revoked.session.id,stageIdentity.id,tokenHash(revoked.session_token))).status,'unauthenticated');
  assert.equal(sql(expireSessionSQL(stageIdentity.id,stageEmail,'00000000-0000-0000-0000-000000000000',first.session.id)),'0');
  assert.equal(sql(expireSessionSQL(identity.id,stageEmail,nid,first.session.id)),'0');
  assert.equal(sql(expireSessionSQL(stageIdentity.id,'stage-a-ffffffffffffffffffffffffffffffff@example.invalid',nid,first.session.id)),'0');
  assert.equal(sql(expireSessionSQL(stageIdentity.id,stageEmail,nid,neighbor.session.id.replace(/^./,neighbor.session.id[0]==='0'?'1':'0'))),'0');
  assert.equal(sql(expireSessionSQL(stageIdentity.id,stageEmail,nid,first.session.id)),'1');
  assert.equal(sql(`SELECT active AND expires_at<clock_timestamp() FROM sessions WHERE id='${first.session.id}'`),'t');
  assert.equal((await whoami(first.session_token)).status,401);assert.equal((await whoami(neighbor.session_token)).status,200);
  assert.equal((await inspect()).status,'unauthenticated');assert.equal((await inspect(neighbor.session.id,stageIdentity.id,tokenHash(neighbor.session_token))).status,'active');
  for(const requiredAal of ['aal2','unknown']) {sql('DROP SCHEMA mapi_live_session CASCADE');sql(liveSessionDigestSQL({...setupDigest,requiredAal}));assert.equal((await inspect(neighbor.session.id,stageIdentity.id,tokenHash(neighbor.session_token))).status,'fallback');}
  sql('DROP SCHEMA mapi_live_session CASCADE');sql(liveSessionDigestSQL({...setupDigest,network:'ffffffff-ffff-ffff-ffff-ffffffffffff'}));
  assert.equal((await inspect(neighbor.session.id,stageIdentity.id,tokenHash(neighbor.session_token))).status,'unauthenticated');
  await digestClient.end();sql('DROP SCHEMA mapi_live_session CASCADE; DROP OWNED BY mapi_digest_owner; DROP OWNED BY mapi_digest_reader; DROP ROLE mapi_digest_owner,mapi_digest_reader,mapi_digest_unrelated');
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
} finally {await runtime?.dispose();for(const process of [aalChild,child])if(process&&process.exitCode===null&&process.signalCode===null){const exited=new Promise(r=>process.once('exit',r));process.kill('SIGTERM');await exited;}if(started)try{execFileSync('docker',['rm','-f',container],{stdio:'ignore'});}catch{}await rm(temp,{recursive:true,force:true});}
