// Disposable stock Kratos PostgreSQL and local workerd; no hosted resources.
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import pg from 'pg';
import {runCapacity,stockAdmin} from './capacity-seed-core.mjs';
import {createCapacitySeedLane,createQualificationFixture} from './qualification-fixture.mjs';
import {createHash,randomBytes} from 'node:crypto';
import {execFileSync,spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
const binary=process.env.MAPI_KRATOS_BINARY || '/private/tmp/mapi-kratos-stock-v26/kratos';
const expectedHash=process.env.MAPI_KRATOS_BINARY_SHA256 || 'd925cc8ecc2237d79c11c37d755ef7861748c6aceff697f6b16e0a00c3b369d4';
assert.match(expectedHash,/^[a-f0-9]{64}$/);assert.equal(createHash('sha256').update(await readFile(binary)).digest('hex'),expectedHash);
const version=execFileSync(binary,['version'],{encoding:'utf8',env:{PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR}});assert.match(version,/v26\.2\.0/);assert.match(version,/9d7085948039ffb8960160d4979f71527b5cf4d5/);
const temp=await mkdtemp(join(tmpdir(),'mapi-capacity-')), container='mapi-capacity-'+randomBytes(8).toString('hex');
let child,db,started=false;
const sql=input=>execFileSync('docker',['exec','-i',container,'psql','-X','-qAt','-v','ON_ERROR_STOP=1','-U','postgres','-d','kratos'],{input,encoding:'utf8'}).trim();
async function port(){const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
try {
  const password=randomBytes(24).toString('hex');
  execFileSync('docker',['run','-d','--rm','--name',container,'-e','POSTGRES_PASSWORD','-e','POSTGRES_DB=kratos','-p','127.0.0.1::5432','postgres:17-alpine'],{env:{PATH:process.env.PATH,HOME:process.env.HOME,POSTGRES_PASSWORD:password},stdio:'ignore',timeout:60000});started=true;
  let ready=false;for(let i=0;i<100;i++){try{execFileSync('docker',['exec',container,'pg_isready','-U','postgres','-d','kratos'],{stdio:'ignore'});ready=true;break;}catch{}await new Promise(r=>setTimeout(r,100));}assert.ok(ready);
  const dbPort=execFileSync('docker',['port',container,'5432'],{encoding:'utf8'}).trim().split(':').at(-1);
  const dsn=`postgres://postgres:${password}@127.0.0.1:${dbPort}/kratos?sslmode=disable`;
  const pub=await port();let admin;do{admin=await port();}while(admin===pub);
  const publicURL=`http://127.0.0.1:${pub}`,adminURL=`http://127.0.0.1:${admin}`;
  const schema=new URL('../../experiments/kratos-workers-poc/identity.schema.json',import.meta.url).pathname;
  const config={version:'v1.3.0',serve:{public:{host:'127.0.0.1',port:pub,base_url:publicURL+'/'},admin:{host:'127.0.0.1',port:admin,base_url:adminURL+'/'}},selfservice:{default_browser_return_url:publicURL+'/welcome',allowed_return_urls:[publicURL],methods:{password:{enabled:true}},flows:{error:{ui_url:publicURL+'/error'},login:{ui_url:publicURL+'/login'},registration:{ui_url:publicURL+'/registration'},settings:{ui_url:publicURL+'/settings'},recovery:{ui_url:publicURL+'/recovery'},verification:{ui_url:publicURL+'/verification'}}},identity:{default_schema_id:'default',schemas:[{id:'default',url:'file://'+schema}]},hashers:{algorithm:'argon2'},log:{level:'error',leak_sensitive_values:false}};
  const file=join(temp,'config.json');await writeFile(file,JSON.stringify(config));
  const env={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR,DSN:dsn,SECRETS_COOKIE:randomBytes(32).toString('hex'),SECRETS_CIPHER:randomBytes(16).toString('hex')};
  execFileSync(binary,['migrate','sql','-c',file,'-e','--yes'],{env,stdio:'ignore',timeout:60000});child=spawn(binary,['serve','-c',file,'--dev'],{env,stdio:'ignore'});
  ready=false;for(let i=0;i<100;i++){if(child.exitCode!==null)throw Error('Kratos exited');try{if((await fetch(publicURL+'/health/ready')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}assert.ok(ready);
  const marker='1234567890abcdef1234567890abcdef';
  const created=await fetch(adminURL+'/identities',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({schema_id:'default',traits:{email:'sentinel@example.invalid'},metadata_admin:{mapi_capacity_sentinel:marker}})});assert.equal(created.status,201);const sentinel=await created.json();
  const nid=sql(`SELECT nid FROM identities WHERE id='${sentinel.id}'`);assert.match(nid,/^[0-9a-f-]{36}$/);
  sql("CREATE TABLE mapi_identity_database (singleton BOOLEAN PRIMARY KEY CHECK(singleton), organization TEXT NOT NULL UNIQUE); CREATE TABLE mapi_identity_binding (project TEXT PRIMARY KEY, organization TEXT NOT NULL REFERENCES mapi_identity_database(organization), generation BIGINT NOT NULL, schema_id TEXT NOT NULL, schema_version BIGINT NOT NULL); CREATE TABLE mapi_identity_owner (external_id TEXT PRIMARY KEY, identity_id UUID NOT NULL UNIQUE REFERENCES identities(id)); INSERT INTO mapi_identity_database VALUES(TRUE,'org-a'); INSERT INTO mapi_identity_binding VALUES('proj-a','org-a',1,'default',1)");
  db=new pg.Client({connectionString:dsn});await db.connect();
  const m={version:1,run:'1234567890abcdef12345678',lane:'primary',project:'proj-a',organization:'org-a',generation:1,schemaId:'default',schemaVersion:1,network:nid,sentinelId:sentinel.id,sentinelMarker:marker,dbName:'kratos',dbOrigin:'127.0.0.1',admin:'http://127.0.0.1:8790',count:6,passwords:[randomBytes(32).toString('base64url'),randomBytes(32).toString('base64url')],pending:false};
  const baseAdmin=stockAdmin(adminURL),costs=[];const actual={...baseAdmin,async create(records){const start=performance.now();await baseAdmin.create(records);costs.push({passwords:records.filter(r=>r.credentials).length,background:records.filter(r=>!r.credentials).length,ms:Math.round(performance.now()-start)});}};let pending=false,allow=false;
  const fence={async afterLock(){if(pending&&!allow)throw Error('quiescence required');pending=false;},async beforeDispatch(){pending=true;},async afterDispatch(){pending=false;}};
  await assert.rejects(runCapacity(db,actual,{...m,sentinelMarker:'0'.repeat(32)},'seed',{...fence,batchSize:3}));
  await assert.rejects(runCapacity(db,actual,{...m,generation:2},'seed',{...fence,batchSize:3}));
  assert.equal(sql('SELECT count(*) FROM mapi_identity_owner'),'0');
  let failOnce=true;const uncertain={...actual,async create(records){await actual.create(records);if(failOnce){failOnce=false;throw Error('lost reply');}}};
  await assert.rejects(runCapacity(db,uncertain,m,'seed',{...fence,batchSize:3}));assert.equal(pending,true);
  await assert.rejects(runCapacity(db,actual,m,'seed',{...fence,batchSize:3}));
  allow=true;assert.deepEqual(await runCapacity(db,actual,m,'seed',{...fence,batchSize:3}),{count:6,passwordEligible:2,background:4});
  assert.deepEqual(await runCapacity(db,actual,m,'seed',{...fence,batchSize:3}),{count:6,passwordEligible:2,background:4});
  assert.equal(sql("SELECT count(*) FROM mapi_identity_owner"),'6');
  const flow=await fetch(publicURL+'/self-service/login/api');assert.equal(flow.status,200);const login=await flow.json();
  const logged=await fetch(publicURL+'/self-service/login?flow='+encodeURIComponent(login.id),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({method:'password',identifier:'capacity-'+m.run+'-00000@example.invalid',password:m.passwords[0]})});assert.equal(logged.status,200);assert.equal((await logged.json()).session.active,true);
  const wrongFlow=await (await fetch(publicURL+'/self-service/login/api')).json();
  const background=await fetch(publicURL+'/self-service/login?flow='+encodeURIComponent(wrongFlow.id),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({method:'password',identifier:'capacity-'+m.run+'-00005@example.invalid',password:m.passwords[0]})});assert.ok([400,401].includes(background.status));
  const inactive=sql("SELECT id FROM identities WHERE external_id LIKE 'capacity-1234567890abcdef12345678-%' ORDER BY external_id LIMIT 1");sql(`UPDATE identities SET state='inactive' WHERE id='${inactive}'`);
  // A changed external ID must not make cleanup falsely claim success.
  sql(`UPDATE identities SET external_id='moved-synthetic' WHERE id='${inactive}'`);
  await assert.rejects(runCapacity(db,actual,m,'cleanup',{...fence,batchSize:3}));
  sql(`UPDATE identities SET external_id='capacity-${m.run}-00000' WHERE id='${inactive}'`);
  let loseDelete=true;allow=false;
  const uncertainDelete={...actual,async remove(id){await actual.remove(id);if(loseDelete){loseDelete=false;throw Error('lost delete reply');}}};
  await assert.rejects(runCapacity(db,uncertainDelete,m,'cleanup',{...fence,batchSize:3}));assert.equal(pending,true);
  await assert.rejects(runCapacity(db,actual,m,'cleanup',{...fence,batchSize:3}));allow=true;
  assert.deepEqual(await runCapacity(db,actual,m,'cleanup',{...fence,batchSize:3}),{count:0,passwordEligible:0,background:0});
  assert.deepEqual(await runCapacity(db,actual,m,'cleanup',{...fence,batchSize:3}),{count:0,passwordEligible:0,background:0});
  assert.equal(sql("SELECT count(*) FROM mapi_identity_owner"),'0');assert.equal(sql("SELECT count(*) FROM identities WHERE external_id LIKE 'capacity-1234567890abcdef12345678-%'"),'0');
  // Aborting while the durable predispatch marker is being persisted must not
  // issue an Admin mutation or silently clear that conservative marker.
  let entered,release,dispatched=0;const held=new Promise(resolve=>entered=resolve),controller=new AbortController();
  const delayed={...fence,async beforeDispatch(){pending=true;entered();await new Promise(resolve=>release=resolve);}};
  const guarded=createCapacitySeedLane({db,admin:{...actual,async create(records){dispatched++;return actual.create(records);}},manifest:m,journal:delayed,batchSize:3});
  const interrupted=guarded.seed({identitiesPerProject:6},controller.signal);await held;controller.abort();release();await assert.rejects(interrupted);
  assert.equal(dispatched,0);assert.equal(pending,true);assert.equal(sql('SELECT count(*) FROM mapi_identity_owner'),'0');
  allow=false;await assert.rejects(guarded.cleanup());allow=true;
  // Exercise the composition with one real stock lane and one synthetic stub;
  // this is not two-project isolation or Argon2-cost evidence.
  const lane=createCapacitySeedLane({db,admin:actual,manifest:m,journal:fence,batchSize:3});
  const stub={seed:async()=>({count:6}),cleanup:async()=>({count:0})};
  const client={close:async()=>({contextsClosed:true,cleanupComplete:true})};
  for(const name of ['warm','session','password','browser','management'])client[name]=async()=>({});
  const composed=createQualificationFixture({lanes:[lane,stub],inspect:async({phase})=>phase==='prepared'?{counts:[Number(sql('SELECT count(*) FROM mapi_identity_owner')),6],isolationVerified:true,stockArgon2:{synthetic:true},observedArgon2:{synthetic:true}}:{verified:sql('SELECT count(*) FROM mapi_identity_owner')==='0'},observe:async()=>({}),metrics:async()=>({}),originUnavailable:async()=>({}),characterize:async()=>({}),trafficFactory:async()=>client});
  await composed.prepare({identitiesPerProject:6});assert.equal(sql('SELECT count(*) FROM mapi_identity_owner'),'6');
  assert.deepEqual(await composed.cleanup(),{verified:true});assert.deepEqual(await composed.cleanup(),{verified:true});
  console.log('PASS stock Kratos capacity seed, uncertain reply resume, scoped ownership and repeatable cleanup');
  console.log('Synthetic stock creation samples (ms): '+JSON.stringify(costs));
} finally {await db?.end().catch(()=>{});if(child&&child.exitCode===null&&child.signalCode===null){const exited=new Promise(r=>child.once('exit',r));child.kill('SIGTERM');await exited;}if(started)try{execFileSync('docker',['rm','-f',container],{stdio:'ignore'});}catch{}await rm(temp,{recursive:true,force:true});}
