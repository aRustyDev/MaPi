import assert from 'node:assert/strict';
import { randomBytes, generateKeyPairSync } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
const root=process.argv[2]; assert(root, 'private staging fixture required');
const exec=promisify(execFile), dir=await mkdtemp(resolve(tmpdir(),'mapi-hosted-pitr-'));
const app=JSON.parse(await readFile(resolve(root,'app/wrangler.json'),'utf8'));
const name='mapi-recovery-proof-'+randomBytes(8).toString('hex'), token=randomBytes(32).toString('hex');
const suffix=new URL(app.vars.MAPI_APP_ORIGIN).hostname.split('.').slice(1).join('.');
const base=`https://${name}.${suffix}`, path=resolve(dir,'wrangler.json'), secrets=resolve(dir,'secrets.json');
const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048,privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
const config={name,account_id:app.account_id,main:resolve('scripts/hosted-recovery-proof-worker.mjs'),alias:{'./wasm-module.js':resolve('worker/oidc-wasm-module.js')},compatibility_date:'2026-11-25',workers_dev:true,preview_urls:false,observability:{enabled:true,redact_query_string:true,logs:{enabled:true,invocation_logs:false},traces:{enabled:false}},durable_objects:{bindings:[{name:'NEXTGEN_APPLICATION',class_name:'ProofOwner'},{name:'PROJECT_REGISTRY',class_name:'ProofRegistry'},{name:'PROOF_FENCES',class_name:'ProofFence'},{name:'PROOF_CONTROLLER',class_name:'ProofController'},{name:'PROOF_COORDINATOR',class_name:'ProofCoordinator'}]},migrations:[{tag:'v1',new_sqlite_classes:['ProofOwner','ProofRegistry','ProofFence','ProofController','ProofCoordinator']}],vars:{MAPI_LOCAL_TEST:'1',MAPI_RELOCATION_ENABLED:'1',MAPI_FENCE_WRITERS_DRAINED:'1',MAPI_RECOVERY_STAGING_ENABLED:'1',MAPI_RECOVERY_INVALIDATION_ENABLED:'1',MAPI_RECOVERY_RESTORE_STAGING_ENABLED:'1',MAPI_RECOVERY_ARCHIVE_STAGING_ENABLED:'1',MAPI_RECOVERY_CREDENTIAL_STAGING_ENABLED:'1',MAPI_RECOVERY_REOPEN_STAGING_ENABLED:'1'}};
await writeFile(secrets,JSON.stringify({PROOF_TOKEN:token,MAPI_OPERATOR_TOKEN:randomBytes(32).toString('hex'),MAPI_RELOCATION_CONTROL_TOKEN:randomBytes(32).toString('hex'),MAPI_MASTER_KEY:Buffer.from(JSON.stringify({id:'proof',pem:privateKey})).toString('base64')}),{mode:0o600});
let deployed=false, cleaned=false, phase='deploy';
async function deploy() { await writeFile(path,JSON.stringify(config),{mode:0o600}); await exec('npx',['wrangler','deploy','--config',path,'--secrets-file',secrets],{timeout:180000,maxBuffer:4*1024*1024}); deployed=true; }
async function call(endpoint) { const response=await fetch(base+endpoint,{method:'POST',headers:{authorization:'Bearer '+token},signal:AbortSignal.timeout(120000)}); const body=await response.json(); if(!response.ok)throw Error(`proof ${endpoint}: ${body.error ?? response.status}`); return body; }
try {
  await deploy(); phase='readiness';
  let ready=false; for(let i=0;i<60;i++) { try { const r=await fetch(base,{signal:AbortSignal.timeout(5000)}); if(r.headers.get('x-proof-ready')==='1') { ready=true; break; } } catch {} await new Promise(resolve=>setTimeout(resolve,1000)); }
  if(!ready) throw Error('temporary Worker did not become ready');
  phase='prepare'; const p=await call('/prepare');
  config.vars.MAPI_RECOVERY_TARGET_OBJECT=p.objectId; config.vars.MAPI_RECOVERY_OBJECT_EPOCHS=JSON.stringify({[p.objectId]:p.epoch});
  phase='recovery epoch deployment'; await deploy(); phase='actual PITR verification'; const result=await call('/verify');
  assert(Object.values(result).every(Boolean)); console.log('Hosted PITR and isolated project proof:',JSON.stringify(result));
  if (!process.argv.includes('--recovery-only')) { phase='large synthetic deletion'; const large=await call('/large'); assert.equal(large.sessions,256); console.log('Hosted owner and fence deletion with simulated history:',JSON.stringify(large)); }
} catch(error) { console.error(`Hosted recovery proof failed during ${phase}: ${error.message}`); process.exitCode=1; }
finally {
  if(deployed) {
    try { await call('/cleanup'); cleaned=true; } catch { console.error(`Synthetic Durable Object cleanup requires retry; private fixture retained at ${dir}.`); process.exitCode=1; }
    if(cleaned) try { await exec('npx',['wrangler','delete','--config',path,'--force'],{timeout:120000}); } catch { console.error(`Synthetic Worker deletion requires retry; private fixture retained at ${dir}.`); cleaned=false; process.exitCode=1; }
  } else cleaned=true;
  if(cleaned) await rm(dir,{recursive:true,force:true});
}
