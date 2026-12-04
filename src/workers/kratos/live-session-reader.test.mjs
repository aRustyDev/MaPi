// Disposable local PostgreSQL and workerd; no hosted bindings or credentials.
import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import pg from 'pg';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {liveSessionDigestSQL} from './live-session-digest-sql.mjs';
const name='mapi-live-reader-'+randomBytes(8).toString('hex'),temp=await mkdtemp(join(tmpdir(),'mapi-live-reader-'));
const password=randomBytes(24).toString('hex'),env={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR,POSTGRES_PASSWORD:password};
const scope={projectId:'proj_test',orgId:'org-test',database:'db-test',origin:'https://example.invalid',objectName:'obj-test',generation:1,schemaId:'default',schemaVersion:1};
const network='11111111-1111-1111-1111-111111111111',identity='22222222-2222-2222-2222-222222222222',session='33333333-3333-3333-3333-333333333333',type='44444444-4444-4444-4444-444444444444',token='synthetic-token-'+randomBytes(16).toString('hex');
let started=false,db,runtime;
try {
  execFileSync('docker',['run','-d','--rm','--name',name,'-e','POSTGRES_PASSWORD','-e','POSTGRES_DB=kratos','-p','127.0.0.1::5432','postgres:17-alpine'],{env,stdio:'ignore',timeout:60000});started=true;
  let ready=false;for(let i=0;i<100;i++){try{execFileSync('docker',['exec',name,'pg_isready','-U','postgres','-d','kratos'],{stdio:'ignore'});ready=true;break;}catch{}await new Promise(r=>setTimeout(r,100));}assert.ok(ready);
  const port=execFileSync('docker',['port',name,'5432'],{encoding:'utf8'}).trim().split(':').at(-1);
  for(let i=0;i<40;i++){db=new pg.Client({connectionString:`postgres://postgres:${password}@127.0.0.1:${port}/kratos?sslmode=disable`});db.on('error',()=>{});try{await db.connect();break;}catch(error){await db.end().catch(()=>{});db=undefined;if(i===39)throw error;await new Promise(r=>setTimeout(r,150));}}
  await db.query(`CREATE TABLE identities (id uuid PRIMARY KEY,nid uuid NOT NULL,state text NOT NULL,schema_id text NOT NULL,available_aal text);
    CREATE TABLE sessions (id uuid PRIMARY KEY,nid uuid NOT NULL,identity_id uuid NOT NULL,token text NOT NULL,active boolean NOT NULL,expires_at timestamptz NOT NULL,authentication_methods jsonb NOT NULL);
    CREATE TABLE mapi_identity_database (singleton boolean PRIMARY KEY,organization text NOT NULL UNIQUE);
    CREATE TABLE mapi_identity_binding (project text PRIMARY KEY,organization text NOT NULL,generation bigint NOT NULL,schema_id text NOT NULL,schema_version bigint NOT NULL);
    CREATE TABLE mapi_identity_owner (external_id text PRIMARY KEY,identity_id uuid NOT NULL UNIQUE);
    CREATE TABLE identity_credentials (identity_id uuid,nid uuid,identity_credential_type_id uuid,config jsonb);
    CREATE TABLE identity_credential_types (id uuid PRIMARY KEY,name text);
    CREATE ROLE mapi_reader_owner NOLOGIN; CREATE ROLE mapi_reader LOGIN PASSWORD 'synthetic-reader';`);
  await db.query('INSERT INTO identities VALUES ($1,$2,$3,$4,NULL)',[identity,network,'active','default']);
  await db.query('INSERT INTO sessions VALUES ($1,$2,$3,$4,true,clock_timestamp()+interval \'1 hour\',$5::jsonb)',[session,network,identity,token,JSON.stringify([{method:'password',aal:'aal1',completed_at:new Date().toISOString()}])]);
  await db.query("INSERT INTO mapi_identity_database VALUES(true,'org-test'); INSERT INTO mapi_identity_binding VALUES('proj_test','org-test',1,'default',1)");
  await db.query('INSERT INTO mapi_identity_owner VALUES($1,$2)', ['synthetic',identity]);
  await db.query('INSERT INTO identity_credential_types VALUES($1,$2)',[type,'password']);
  await db.query('INSERT INTO identity_credentials VALUES($1,$2,$3,NULL)',[identity,network,type]);
  await db.query(liveSessionDigestSQL({database:'kratos',ownerRole:'mapi_reader_owner',readerRole:'mapi_reader',network,project:scope.projectId,organization:scope.orgId,schemaId:scope.schemaId,generation:scope.generation,schemaVersion:scope.schemaVersion,requiredAal:'aal1'}));
  assert.equal((await db.query("SELECT has_column_privilege('mapi_reader','sessions','token','SELECT') AS allowed")).rows[0].allowed,false);
  const readerDsn=`postgres://mapi_reader:synthetic-reader@127.0.0.1:${port}/kratos?sslmode=disable`;
  execFileSync('node_modules/.bin/wrangler',['deploy','--config','src/workers/kratos/live-session-reader.wrangler.jsonc','--dry-run','--outdir',join(temp,'bundle')],{env:{PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR,XDG_CONFIG_HOME:join(temp,'wrangler')},stdio:'ignore',timeout:60000});
  const bundle=await readFile(join(temp,'bundle','live-session-reader.js'),'utf8');
  const caller=`export default {async fetch(req,env){const {scope,tuple,other}=await req.json();return Response.json(await (other?env.OTHER:env.READER).read(scope,tuple));}}`;
  const worker=(workerName,aal)=>({name:workerName,compatibilityDate:'2026-11-25',compatibilityFlags:['nodejs_compat'],modules:[{type:'ESModule',path:'reader.mjs',contents:bundle}],hyperdrives:{KRATOS_SESSION_POSTGRES:readerDsn},bindings:{KRATOS_SESSION_SCOPE:scope,KRATOS_SESSION_REQUIRED_AAL:aal}});
  runtime=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,telemetry:{enabled:false},workers:[{name:'caller',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'caller.mjs',contents:caller}],serviceBindings:{READER:{name:'reader',entrypoint:'KratosLiveSessionReader'},OTHER:{name:'other',entrypoint:'KratosLiveSessionReader'}}},worker('reader','aal1'),worker('other','highest_available')]}));await runtime.ready;
  const tuple={sessionId:session,identityId:identity,digest:createHash('sha256').update(token).digest('hex')};
  const call=async(s=scope,t=tuple,other=false)=>{const response=await runtime.dispatchFetch('http://caller.test/',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({scope:s,tuple:t,other})});assert.equal(response.status,200);return response.json();};
  const active=await call();assert.deepEqual(Object.keys(active).sort(),['expiresAtMs','status']);assert.equal(active.status,'active');assert.ok(Number.isSafeInteger(active.expiresAtMs)&&active.expiresAtMs>Date.now());
  assert.deepEqual(await call(scope,{...tuple,digest:'0'.repeat(64)}),{status:'unauthenticated'});
  for(const change of [{projectId:'foreign'},{orgId:'foreign'},{database:'foreign'},{origin:'https://foreign.invalid'},{objectName:'foreign'},{generation:2},{schemaId:'foreign'},{schemaVersion:2},{extra:'x'}])assert.deepEqual(await call({...scope,...change}),{status:'unavailable'});
  for(const change of [{digest:'bad'},{digest:[tuple.digest]},{sessionId:'bad'},{sessionId:[session]},{identityId:'bad'},{extra:'x'}])assert.deepEqual(await call(scope,{...tuple,...change}),{status:'unavailable'});
  assert.deepEqual(await call(scope,tuple,true),{status:'unavailable'});
  await db.query('UPDATE sessions SET token=$1 WHERE id=$2',['synthetic-replaced',session]);assert.deepEqual(await call(),{status:'unauthenticated'});await db.query('UPDATE sessions SET token=$1 WHERE id=$2',[token,session]);
  await db.query('UPDATE sessions SET active=false WHERE id=$1',[session]);assert.deepEqual(await call(),{status:'unauthenticated'});await db.query('UPDATE sessions SET active=true WHERE id=$1',[session]);
  await db.query("UPDATE sessions SET expires_at=clock_timestamp()-interval '1 minute' WHERE id=$1",[session]);assert.deepEqual(await call(),{status:'unauthenticated'});await db.query("UPDATE sessions SET expires_at=clock_timestamp()+interval '1 hour' WHERE id=$1",[session]);
  await db.query("UPDATE identities SET available_aal='aal2' WHERE id=$1",[identity]);assert.deepEqual(await call(),{status:'fallback'});await db.query('UPDATE identities SET available_aal=NULL WHERE id=$1',[identity]);
  await db.query("UPDATE identities SET state='inactive' WHERE id=$1",[identity]);assert.deepEqual(await call(),{status:'unauthenticated'});await db.query("UPDATE identities SET state='active' WHERE id=$1",[identity]);
  const artificialResults = [
    ["SELECT 'active'::text,clock_timestamp()-interval '1 minute'", 'unauthenticated'],
    ["SELECT 'unexpected'::text,NULL::timestamptz", 'unavailable'],
    ["SELECT 'active'::text,NULL::timestamptz", 'unavailable'],
    ["SELECT 'fallback'::text,NULL::timestamptz UNION ALL SELECT 'fallback'::text,NULL::timestamptz", 'unavailable'],
  ];
  for(const [output,status] of artificialResults) {
    await db.query(`CREATE OR REPLACE FUNCTION mapi_live_session.read_session(p_session uuid,p_identity uuid,p_digest bytea) RETURNS TABLE(status text,expires_at timestamptz) LANGUAGE SQL SECURITY DEFINER SET search_path=pg_catalog AS $body$ ${output} $body$`);
    assert.deepEqual(await call(),{status});
  }
  await db.query('REVOKE EXECUTE ON FUNCTION mapi_live_session.read_session(uuid,uuid,bytea) FROM mapi_reader');assert.deepEqual(await call(),{status:'unavailable'});
  assert.equal((await (await runtime.getWorker('reader')).fetch('https://private.invalid/')).status,404);
  console.log('PASS private session reader: workerd, PostgreSQL digest routine, scope, typed state and privileges');
} finally {await runtime?.dispose();await db?.end().catch(()=>{});if(started)try{execFileSync('docker',['rm','-f',name],{stdio:'ignore'});}catch{}await rm(temp,{recursive:true,force:true});}
