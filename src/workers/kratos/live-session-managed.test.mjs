// Disposable local PG18 role fixture. Does not access Cloudflare or hosted data.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { liveSessionDigestSQL, liveSessionPrebindingSQL } from './live-session-digest-sql.mjs';
const image = process.env.MAPI_PG18_IMAGE || 'sha256:32ca0af8e77bfb8c6610c488e4691f83f972a3e9e64d3b02facf3ab111ad5500';
if (!/^sha256:[0-9a-f]{64}$/.test(image)) throw Error('a pinned local image ID is required');
const container = 'mapi-managed-sql-' + randomBytes(6).toString('hex');
const parallelEdge = process.env.MAPI_TEST_PARALLEL_EDGE === '1';
const trustedControl = parallelEdge || process.env.MAPI_TEST_TRUSTED_CONTROL === '1';
let started=false;
const exec = (role, database, input) => execFileSync('docker',['exec','-i',container,'psql','-X','-qAt','-v','ON_ERROR_STOP=1','-U',role,'-d',database],{input,encoding:'utf8',stdio:['pipe','pipe','pipe'],timeout:20000}).trim();
const sql = input => exec('postgres','fixture',input);
const migrate = input => exec('migration','fixture',input);
const provision = input => exec('provisioner','fixture',input);
const reader = input => exec('reader','fixture',input);
const net='11111111-1111-1111-1111-111111111111', sid='22222222-2222-2222-2222-222222222222', iid='33333333-3333-3333-3333-333333333333';
const request = `SELECT status FROM mapi_live_session.read_session('${sid}','${iid}',pg_catalog.sha256(pg_catalog.convert_to('synthetic-token','UTF8')))`;
const input={database:'fixture',ownerRole:'definer',readerRole:'reader',network:net,project:'project-a',organization:'org-a',schemaId:'default',generation:1,schemaVersion:1,requiredAal:'aal1',managed:{databaseOwner:'migration',migrationRole:'migration',provisionerRole:'provisioner',grantorRole:'postgres',...(trustedControl ? {trustedControl:{acknowledgeUnrelatedMemberships:true,adminGrantor:'postgres',...(parallelEdge ? {inheritGrantor:'provisioner'} : {}),migrationInherit:false,provisionerFlags:{inherit:true,createdb:true,replication:true,bypassrls:true}}} : {})}};
try {
  execFileSync('docker',['run','-d','--rm','--pull=never','--name',container,'--tmpfs','/var/lib/postgresql:rw,size=512m','-e','POSTGRES_PASSWORD=synthetic',image],{stdio:'ignore',timeout:60000});started=true;
  let ready=false; for(let i=0;i<100;i++){try{ if(exec('postgres','postgres','SELECT 1')==='1') { await new Promise(r=>setTimeout(r,500)); if(exec('postgres','postgres','SELECT 1')==='1') { ready=true; break; } } }catch{} await new Promise(r=>setTimeout(r,100));} assert(ready);
  exec('postgres','postgres',trustedControl ? "CREATE ROLE provisioner LOGIN INHERIT CREATEROLE CREATEDB REPLICATION BYPASSRLS; CREATE ROLE migration LOGIN NOINHERIT; CREATE ROLE rogue NOLOGIN; CREATE ROLE provider NOLOGIN; CREATE ROLE prior_app NOLOGIN; GRANT migration TO provisioner WITH ADMIN TRUE, INHERIT FALSE, SET FALSE; GRANT provider TO provisioner WITH ADMIN FALSE, INHERIT FALSE, SET FALSE; GRANT prior_app TO provisioner WITH ADMIN TRUE, INHERIT FALSE, SET FALSE" : "CREATE ROLE provisioner LOGIN CREATEROLE; CREATE ROLE migration LOGIN; CREATE ROLE rogue NOLOGIN;");
  if (parallelEdge) exec('postgres','postgres',`GRANT migration TO provisioner WITH ADMIN FALSE, INHERIT TRUE, SET FALSE GRANTED BY provisioner`);
  exec('postgres','postgres','CREATE DATABASE fixture OWNER migration');
  provision('CREATE ROLE definer NOLOGIN; CREATE ROLE reader LOGIN; GRANT definer TO migration WITH ADMIN FALSE, INHERIT FALSE, SET TRUE');
  assert.equal(sql("SELECT current_setting('server_version_num')::int / 10000"),'18');
  assert.equal(migrate("SELECT rolsuper OR rolcreaterole FROM pg_roles WHERE rolname=current_user"),'f');
  assert.equal(sql("SELECT count(*) FROM pg_auth_members a JOIN pg_roles r ON r.oid=a.roleid JOIN pg_roles m ON m.oid=a.member WHERE r.rolname IN ('definer','reader') AND m.rolname='provisioner' AND a.admin_option AND NOT a.set_option AND NOT a.inherit_option"),'2');
  migrate(`CREATE TABLE sessions (id uuid,nid uuid,identity_id uuid,token text,active boolean,expires_at timestamp,authentication_methods jsonb);
    CREATE TABLE identities (id uuid,nid uuid,state text,schema_id text,available_aal text);
    CREATE TABLE mapi_identity_owner (identity_id uuid);
    CREATE TABLE mapi_identity_binding (project text,organization text,generation bigint,schema_id text,schema_version bigint);
    CREATE TABLE mapi_identity_database (singleton boolean,organization text);
    CREATE TABLE identity_credentials (id uuid,identity_id uuid,nid uuid,identity_credential_type_id uuid,config jsonb);
    CREATE TABLE identity_credential_types (id uuid,name text);
    CREATE TABLE identity_credential_identifiers (identity_credential_id uuid,nid uuid,identifier text);
    INSERT INTO identities VALUES ('${iid}','${net}','active','default',NULL);
    INSERT INTO sessions VALUES ('${sid}','${net}','${iid}','synthetic-token',true,timezone('UTC',clock_timestamp())+interval '1 hour','[{"method":"password","aal":"aal1","completed_at":"2026-01-01T00:00:00Z"}]');
    INSERT INTO mapi_identity_owner VALUES ('${iid}'); INSERT INTO mapi_identity_binding VALUES ('project-a','org-a',1,'default',1); INSERT INTO mapi_identity_database VALUES (true,'org-a');`);
  migrate('GRANT SELECT (token) ON sessions TO definer');
  assert.throws(()=>migrate(liveSessionDigestSQL(input)), 'pre-existing owner privileges');
  migrate('REVOKE SELECT (token) ON sessions FROM definer');
  assert.throws(()=>migrate(liveSessionDigestSQL({...input,managed:undefined})), 'default mode rejects admin edges');
  assert.throws(()=>provision(liveSessionDigestSQL(input)), 'only pinned database owner installs');
  assert.throws(()=>migrate(liveSessionDigestSQL({...input,managed:{...input.managed,grantorRole:'rogue'}})), 'wrong bootstrap grantor');
  if (parallelEdge) {
    assert.equal(sql("SELECT pg_has_role('provisioner','migration','USAGE') AND NOT pg_has_role('provisioner','migration','SET')"),'t');
    sql('REVOKE migration FROM provisioner GRANTED BY provisioner');
    assert.throws(()=>migrate(liveSessionDigestSQL(input)), 'missing pinned inherited edge');
    sql('GRANT migration TO provisioner WITH ADMIN FALSE, INHERIT TRUE, SET FALSE GRANTED BY provisioner');
    sql('GRANT migration TO provisioner WITH ADMIN FALSE, INHERIT FALSE, SET FALSE GRANTED BY provisioner');
    assert.throws(()=>migrate(liveSessionDigestSQL(input)), 'changed inherited edge option');
    sql('GRANT migration TO provisioner WITH ADMIN FALSE, INHERIT TRUE, SET FALSE GRANTED BY provisioner');
    assert.throws(()=>migrate(liveSessionDigestSQL({...input,managed:{...input.managed,trustedControl:{...input.managed.trustedControl,inheritGrantor:'rogue'}}})), 'wrong inherited grantor');
  }
  if (trustedControl) {
    assert.throws(()=>migrate(liveSessionDigestSQL({...input,managed:{...input.managed,trustedControl:{...input.managed.trustedControl,provisionerFlags:{...input.managed.trustedControl.provisionerFlags,createdb:false}}}})), 'wrong pinned provisioner flag');
    sql(`REVOKE ADMIN OPTION FOR migration FROM provisioner${parallelEdge ? ' CASCADE' : ''}`);
    assert.throws(()=>migrate(liveSessionDigestSQL(input)), 'required migration admin missing');
    sql('GRANT migration TO provisioner WITH ADMIN TRUE, INHERIT FALSE, SET FALSE');
    if (parallelEdge) sql('GRANT migration TO provisioner WITH ADMIN FALSE, INHERIT TRUE, SET FALSE GRANTED BY provisioner');
  }
  provision('ALTER ROLE reader CREATEROLE');
  assert.throws(()=>migrate(liveSessionDigestSQL(input)), 'unsafe reader attributes');
  provision('ALTER ROLE reader NOCREATEROLE');
  for (const unsafe of [
    ['GRANT definer TO migration WITH INHERIT TRUE','GRANT definer TO migration WITH INHERIT FALSE'],
    ['GRANT definer TO migration WITH ADMIN TRUE','GRANT definer TO migration WITH ADMIN FALSE'],
    ['GRANT definer TO rogue WITH SET TRUE','REVOKE definer FROM rogue'],
    ['GRANT reader TO migration WITH SET TRUE','REVOKE reader FROM migration'],
  ]) { provision(unsafe[0]); assert.throws(()=>migrate(liveSessionDigestSQL(input)), unsafe[0]); provision(unsafe[1]); }
  migrate(liveSessionDigestSQL(input));
  assert.equal(reader(request),'fallback', 'migration SET membership blocks use');
  assert.equal(sql("SELECT pg_has_role('reader','definer','SET') OR pg_has_role('reader','definer','USAGE')"),'f');
  assert.throws(()=>reader('SET ROLE definer'));
  assert.throws(()=>reader('SELECT token FROM sessions'));
  provision('REVOKE definer FROM migration');
  assert.equal(sql("SELECT pg_has_role('migration','definer','SET') OR pg_has_role('migration','definer','USAGE')"),'f');
  assert.equal(reader(request),'active');
  if (trustedControl) {
    sql(`REVOKE ADMIN OPTION FOR migration FROM provisioner${parallelEdge ? ' CASCADE' : ''}`);
    assert.equal(reader(request),'fallback','required control authority changed');
    sql('GRANT migration TO provisioner WITH ADMIN TRUE, INHERIT FALSE, SET FALSE');
    if (parallelEdge) sql('GRANT migration TO provisioner WITH ADMIN FALSE, INHERIT TRUE, SET FALSE GRANTED BY provisioner');
    assert.equal(reader(request),'active');
    sql('GRANT migration TO provisioner WITH ADMIN TRUE, INHERIT FALSE, SET TRUE');
    assert.equal(reader(request),'fallback','required control SET option changed');
    sql('GRANT migration TO provisioner WITH ADMIN TRUE, INHERIT FALSE, SET FALSE');
    if (parallelEdge) sql('GRANT migration TO provisioner WITH ADMIN FALSE, INHERIT TRUE, SET FALSE GRANTED BY provisioner');
    assert.equal(reader(request),'active');
    if (parallelEdge) {
      sql('GRANT migration TO provisioner WITH ADMIN FALSE, INHERIT FALSE, SET FALSE GRANTED BY provisioner');
      assert.equal(reader(request),'fallback','inherited edge option changed');
      sql('GRANT migration TO provisioner WITH ADMIN FALSE, INHERIT TRUE, SET FALSE GRANTED BY provisioner');
      assert.equal(reader(request),'active');
      sql('CREATE ROLE third_grantor NOLOGIN; GRANT migration TO third_grantor WITH ADMIN TRUE, INHERIT FALSE, SET FALSE; GRANT migration TO provisioner WITH ADMIN FALSE, INHERIT TRUE, SET FALSE GRANTED BY third_grantor');
      assert.equal(reader(request),'fallback','unpinned parallel grantor');
      sql('REVOKE migration FROM provisioner GRANTED BY third_grantor; REVOKE migration FROM third_grantor; DROP ROLE third_grantor');
      assert.equal(reader(request),'active');
    }
    sql('ALTER ROLE provisioner NOCREATEDB');
    assert.equal(reader(request),'fallback','pinned control flag changed');
    sql('ALTER ROLE provisioner CREATEDB');
    provision('CREATE ROLE later_app NOLOGIN');
    assert.equal(reader(request),'active','unrelated provisioner admin edge is outside trusted control pin');
    provision('DROP ROLE later_app');
  }
  assert.equal(sql("SELECT count(*) FROM pg_auth_members a JOIN pg_roles m ON m.oid=a.member WHERE m.rolname IN ('reader','definer') AND (a.set_option OR a.inherit_option)"),'0');
  provision('ALTER ROLE reader CREATEROLE');
  assert.equal(reader(request),'fallback','unsafe role change disables active');
  provision('ALTER ROLE reader NOCREATEROLE');
  assert.equal(reader(request),'active');
  provision('GRANT definer TO rogue WITH SET TRUE');
  assert.equal(reader(request),'fallback', 'unexpected new edge disables active');
  provision('REVOKE definer FROM rogue');
  assert.equal(reader(request),'active');
  // Preserve provisioner ADMIN until it has temporarily regranted the cleanup
  // SET edge and the database owner has removed objects and column grants.
  provision('GRANT definer TO migration WITH ADMIN FALSE, INHERIT FALSE, SET TRUE');
  assert.equal(reader(request),'fallback');
  migrate(`SET ROLE definer; DROP SCHEMA mapi_live_session CASCADE; RESET ROLE;
    REVOKE USAGE ON SCHEMA public FROM definer;
    REVOKE SELECT (id,nid,identity_id,token,active,expires_at,authentication_methods) ON sessions FROM definer;
    REVOKE SELECT (id,nid,state,schema_id,available_aal) ON identities FROM definer;
    REVOKE SELECT (identity_id) ON mapi_identity_owner FROM definer;
    REVOKE SELECT (project,organization,generation,schema_id,schema_version) ON mapi_identity_binding FROM definer;
    REVOKE SELECT (organization,singleton) ON mapi_identity_database FROM definer;
    REVOKE SELECT (identity_id,nid,identity_credential_type_id) ON identity_credentials FROM definer;
    REVOKE SELECT (id,name) ON identity_credential_types FROM definer;`);
  provision('REVOKE definer FROM migration');
  // Repeat the complete non-superuser install for the #227 password profile.
  migrate(`INSERT INTO identity_credential_types VALUES ('44444444-4444-4444-4444-444444444444','password');
    INSERT INTO identity_credentials VALUES ('55555555-5555-5555-5555-555555555555','${iid}','${net}','44444444-4444-4444-4444-444444444444','{"hashed_password":"synthetic-hash"}');
    INSERT INTO identity_credential_identifiers VALUES ('55555555-5555-5555-5555-555555555555','${net}','synthetic');`);
  provision('GRANT definer TO migration WITH ADMIN FALSE, INHERIT FALSE, SET TRUE');
  migrate(liveSessionDigestSQL({...input,requiredAal:'highest_available'}));
  const highRequest=request.replace('read_session(', 'read_session_highest_available(');
  assert.equal(reader(highRequest),'fallback');
  provision('REVOKE definer FROM migration');
  assert.equal(reader(highRequest),'active');
  const prebinding=liveSessionPrebindingSQL({...input,requiredAal:'highest_available'});
  // Default PUBLIC CONNECT on another database defeats a role-specific revoke.
  sql('REVOKE CONNECT ON DATABASE postgres FROM reader');
  assert.throws(()=>sql(prebinding), 'PUBLIC CONNECT to another database blocks binding');
  // Only this disposable cluster changes PUBLIC, to model a dedicated origin.
  sql('REVOKE CONNECT ON DATABASE postgres FROM PUBLIC; REVOKE CONNECT ON DATABASE template1 FROM PUBLIC');
  sql(prebinding);
  provision('ALTER ROLE reader CREATEROLE');
  assert.throws(()=>sql(prebinding), 'unsafe reader flags block binding');
  provision('ALTER ROLE reader NOCREATEROLE');
  sql('GRANT rogue TO reader WITH ADMIN FALSE, INHERIT FALSE, SET TRUE');
  assert.throws(()=>sql(prebinding), 'SET-only role membership blocks binding');
  sql('REVOKE rogue FROM reader');
  provision('GRANT definer TO migration WITH ADMIN FALSE, INHERIT FALSE, SET TRUE');
  assert.throws(()=>sql(prebinding), 'temporary installation edge blocks binding');
  provision('REVOKE definer FROM migration');
  sql(prebinding);
  sql('GRANT EXECUTE ON FUNCTION mapi_live_session.read_session_highest_available(uuid,uuid,bytea) TO PUBLIC');
  assert.throws(()=>sql(prebinding), 'unexpected function ACL blocks binding');
  sql('REVOKE EXECUTE ON FUNCTION mapi_live_session.read_session_highest_available(uuid,uuid,bytea) FROM PUBLIC');
  sql(prebinding);
  assert.throws(()=>exec('reader','postgres','SELECT 1'), 'reader cannot connect to foreign database');
  assert.equal(exec('reader','fixture','SELECT 1'),'1');
  assert.equal(reader(highRequest.replace('synthetic-token','wrong-token')),'unauthenticated');
  assert.throws(()=>reader(request), 'wrong assurance routine is unavailable');
  for (const table of ['sessions','identities','mapi_identity_owner','mapi_identity_binding','mapi_identity_database','identity_credentials','identity_credential_types','identity_credential_identifiers']) assert.throws(()=>reader(`SELECT * FROM public.${table} LIMIT 0`), `direct access to ${table}`);
  sql('GRANT CONNECT ON DATABASE postgres TO reader');
  assert.throws(()=>sql(prebinding), 'explicit foreign database CONNECT blocks binding');
  sql('REVOKE CONNECT ON DATABASE postgres FROM reader');
  migrate('GRANT SELECT (token) ON sessions TO reader');
  assert.throws(()=>sql(prebinding), 'direct column access blocks binding');
  migrate('REVOKE SELECT (token) ON sessions FROM reader');
  sql(prebinding);
  assert.throws(()=>reader('SELECT config FROM identity_credentials'));
  assert.throws(()=>reader('SELECT identifier FROM identity_credential_identifiers'));
  provision('GRANT definer TO migration WITH ADMIN FALSE, INHERIT FALSE, SET TRUE');
  migrate(`SET ROLE definer; DROP SCHEMA mapi_live_session CASCADE; RESET ROLE;
    REVOKE USAGE ON SCHEMA public FROM definer;
    REVOKE SELECT (id,nid,identity_id,token,active,expires_at,authentication_methods) ON sessions FROM definer;
    REVOKE SELECT (id,nid,state,schema_id,available_aal) ON identities FROM definer;
    REVOKE SELECT (identity_id) ON mapi_identity_owner FROM definer;
    REVOKE SELECT (project,organization,generation,schema_id,schema_version) ON mapi_identity_binding FROM definer;
    REVOKE SELECT (organization,singleton) ON mapi_identity_database FROM definer;
    REVOKE SELECT (identity_id,nid,identity_credential_type_id,id,config) ON identity_credentials FROM definer;
    REVOKE SELECT (identity_credential_id,nid,identifier) ON identity_credential_identifiers FROM definer;
    REVOKE SELECT (id,name) ON identity_credential_types FROM definer;`);
  provision('REVOKE definer FROM migration; DROP ROLE definer; DROP ROLE reader');
  assert.equal(sql("SELECT count(*) FROM pg_roles WHERE rolname IN ('definer','reader')"),'0');
  assert.equal(sql("SELECT count(*) FROM pg_namespace WHERE nspname='mapi_live_session'"),'0');
  console.log(`PASS PostgreSQL 18 ${parallelEdge ? 'parallel-edge' : trustedControl ? 'trusted-control' : 'strict'} non-superuser install, runtime gate and provisioner cleanup`);
} finally { if(started) { execFileSync('docker',['rm','-f',container],{stdio:'ignore',timeout:20000}); const remaining=execFileSync('docker',['ps','-a','--filter',`name=^/${container}$`,'--format','{{.Names}}'],{encoding:'utf8',timeout:20000}).trim(); assert.equal(remaining,'', 'fixture container removed'); } }
