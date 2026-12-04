// One dedicated synthetic staging project at a time. No hosted execution occurs
// until the operator explicitly invokes seed or cleanup with the guarded env.
import { randomBytes } from 'node:crypto';
import { open,readFile,lstat,rename,unlink } from 'node:fs/promises';
import { dirname,isAbsolute,resolve } from 'node:path';
import pg from 'pg';
import { validateDsn } from './stage-db-dsn.mjs';
import { validateManifest,runCapacity,stockAdmin } from './capacity-seed-core.mjs';

const [action,path]=process.argv.slice(2), env=process.env;
const role=/^[a-z_][a-z0-9_]{0,62}$/;
function inputs() {
  if(env.CAPACITY_SYNTHETIC_CONFIRM!=='dedicated-kratos-capacity-227' || !env.CAPACITY_DB_NAME || env.CAPACITY_DB_NAME!==env.CAPACITY_SYNTHETIC_DB_NAME || !role.test(env.CAPACITY_DB_ROLE||'') || !role.test(env.CAPACITY_RUNTIME_ROLE||'') || env.CAPACITY_DB_ROLE===env.CAPACITY_RUNTIME_ROLE) throw Error('capacity guard');
  const dsn=validateDsn(env.CAPACITY_DB_DSN,{origin:env.CAPACITY_DB_ORIGIN,database:env.CAPACITY_DB_NAME,role:env.CAPACITY_DB_ROLE});
  return {dsn,lane:env.CAPACITY_LANE,project:env.CAPACITY_PROJECT,organization:env.CAPACITY_ORGANIZATION,network:env.CAPACITY_NETWORK_ID,sentinelId:env.CAPACITY_SENTINEL_ID,sentinelMarker:env.CAPACITY_SENTINEL_MARKER,dbOrigin:env.CAPACITY_DB_ORIGIN,dbName:env.CAPACITY_DB_NAME,dbRole:env.CAPACITY_DB_ROLE,admin:env.CAPACITY_ADMIN_URL,generation:Number(env.CAPACITY_GENERATION),schemaId:'default',schemaVersion:Number(env.CAPACITY_SCHEMA_VERSION)};
}
async function create(path,record) {
  const file=await open(path,'wx',0o600);try {await file.writeFile(JSON.stringify(record)+'\n');await file.sync();}finally{await file.close();}
}
async function save(path,record) {
  const temp=path+'.'+randomBytes(12).toString('hex')+'.tmp';
  try {await create(temp,record);await rename(temp,path);const dir=await open(dirname(path),'r');try{await dir.sync();}finally{await dir.close();}} finally {await unlink(temp).catch(()=>{});}
}
async function load(path) {
  const info=await lstat(path);
  if(!info.isFile() || info.isSymbolicLink() || (info.mode&0o077)!==0 || (process.getuid && info.uid!==process.getuid()) || info.size>131072) throw Error('manifest permissions');
  return validateManifest(JSON.parse(await readFile(path,'utf8')));
}
let client;
try {
  if(process.argv.length!==4 || !['new','seed','cleanup'].includes(action) || !isAbsolute(path||'')) throw Error('usage');
  const cfg=inputs(), manifestPath=resolve(path);
  if(action==='new') {
    const count=Number(env.CAPACITY_COUNT||10000), eligible=Number(env.CAPACITY_PASSWORD_COUNT||40);
    if(!Number.isSafeInteger(eligible) || eligible<1 || eligible>200 || eligible>count) throw Error('invalid password cohort');
    const {dsn,...target}=cfg;
    const m={version:1,run:randomBytes(12).toString('hex'),...target,count,passwords:Array.from({length:eligible},()=>randomBytes(32).toString('base64url')),pending:false};
    validateManifest(m);await create(manifestPath,m);
    console.log('Private capacity manifest created.');
  } else {
    const m=await load(manifestPath);
    for(const field of ['lane','project','organization','network','sentinelId','sentinelMarker','dbOrigin','dbName','dbRole','admin','generation','schemaId','schemaVersion']) if(m[field]!==cfg[field])throw Error('capacity target changed');
    if(typeof m.pending!=='boolean')throw Error('manifest state');
    if(m.pending && env.CAPACITY_QUIESCENCE_CONFIRMED!=='stock-admin-stopped-and-restarted')throw Error('pending operation requires quiescence');
    client=new pg.Client({connectionString:env.CAPACITY_DB_DSN,connectionTimeoutMillis:3000,query_timeout:15000,application_name:'mapi_kratos_capacity_seed'});
    let disconnected=false;client.on('error',()=>{disconnected=true;});client.on('end',()=>{disconnected=true;});await client.connect();
    const result=await runCapacity(client,stockAdmin(m.admin),m,action,{afterLock:async()=>{const latest=await load(manifestPath);if(JSON.stringify({...latest,pending:false})!==JSON.stringify({...m,pending:false}))throw Error('manifest changed');if(latest.pending && env.CAPACITY_QUIESCENCE_CONFIRMED!=='stock-admin-stopped-and-restarted')throw Error('pending operation requires quiescence');m.pending=false;if(latest.pending)await save(manifestPath,m);},beforeDispatch:async()=>{if(disconnected)throw Error('database unavailable');m.pending=true;await save(manifestPath,m);},afterDispatch:async()=>{m.pending=false;await save(manifestPath,m);}});
    if(disconnected)throw Error('database unavailable');
    console.log(JSON.stringify({action,...result}));
  }
} catch {console.error('Capacity operation failed; inspect the private manifest and reconcile the synthetic scope.');process.exitCode=1;}
finally {await client?.end().catch(()=>{});}
