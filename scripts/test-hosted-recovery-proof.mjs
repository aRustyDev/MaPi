import assert from 'node:assert/strict';
import { randomBytes, generateKeyPairSync } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { assertHostedProofCleanup, awaitStableHostedProofRouting, hostedPreparePhases, hostedProofWorkerAbsent, probeHostedProofRouting, readHostedProofResponse, summarizeHostedProofRouting } from './hosted-proof-response.mjs';
import { captureHostedAllocationProfile, hostedProfileNamespace } from './hosted-allocation-profile.mjs';
const root=process.argv[2]; assert(root, 'private staging fixture required');
const prepareOnly=process.argv.includes('--prepare-only');assert(!(prepareOnly&&process.argv.includes('--authority-qualification')),'incompatible fixture options');
const injectHolds=process.argv.includes('--diagnose-prepare-failure'),injectOwner=process.argv.includes('--diagnose-owner-failure');assert(!(injectHolds&&injectOwner),'choose one injected fault');
const injectPrepareFailure=injectHolds||injectOwner;assert(!injectPrepareFailure||prepareOnly,'injected fault requires a preparation-only fixture');
const routingObserveOnly=process.argv.includes('--observe-routing-only');assert(!routingObserveOnly||(prepareOnly&&!injectPrepareFailure),'routing observation requires an uninjected preparation-only fixture');
const awaitStableRouting=process.argv.includes('--await-stable-routing');assert(!awaitStableRouting||(prepareOnly&&!injectPrepareFailure&&!routingObserveOnly),'stable routing requires an uninjected preparation-only fixture');
const profileOption=process.argv.find(value=>value.startsWith('--profile-target=')),profileTarget=profileOption?.slice('--profile-target='.length);assert(profileTarget===undefined||(['primary','other','controller'].includes(profileTarget)&&prepareOnly&&!injectPrepareFailure&&!routingObserveOnly),'profiling requires an uninjected preparation-only fixture');
const warmProfile=process.argv.includes('--profile-warm');assert(!warmProfile||profileTarget,'profile warmup requires a profile target');
const compareRouting=process.argv.includes('--compare-routing-connections');assert(!compareRouting||(prepareOnly&&!injectPrepareFailure&&!routingObserveOnly&&!profileTarget&&!awaitStableRouting),'connection comparison requires a read-only fixture');
const startedAt=Date.now();
const exec=promisify(execFile), dir=await mkdtemp(resolve(tmpdir(),'mapi-hosted-pitr-'));
const app=JSON.parse(await readFile(resolve(root,'app/wrangler.json'),'utf8'));
const name='mapi-recovery-proof-'+randomBytes(8).toString('hex'), token=randomBytes(32).toString('hex');
const suffix=new URL(app.vars.MAPI_APP_ORIGIN).hostname.split('.').slice(1).join('.');
const base=`https://${name}.${suffix}`, path=resolve(dir,'wrangler.json'), secrets=resolve(dir,'secrets.json');
const custodyCount=Number(process.env.MAPI_CUSTODY_PROOF_COUNT??65);assert(Number.isInteger(custodyCount)&&custodyCount>=17&&custodyCount<=256,'invalid custody proof count');
const bootstrapKeys=generateKeyPairSync('ec',{namedCurve:'prime256v1'}),clientKeys=generateKeyPairSync('ec',{namedCurve:'prime256v1'}),replayKeys=generateKeyPairSync('ec',{namedCurve:'prime256v1'}),rpKeys=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048,privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
const config={name,account_id:app.account_id,main:resolve('scripts/hosted-recovery-proof-worker.mjs'),alias:{'./wasm-module.js':resolve('worker/oidc-wasm-module.js')},compatibility_date:'2026-11-25',workers_dev:true,preview_urls:false,observability:{enabled:true,redact_query_string:true,logs:{enabled:true,invocation_logs:false},traces:{enabled:false}},durable_objects:{bindings:[{name:'NEXTGEN_APPLICATION',class_name:'ProofOwner'},{name:'PROJECT_REGISTRY',class_name:'ProofRegistry'},{name:'PROOF_FENCES',class_name:'ProofFence'},{name:'PROOF_CONTROLLER',class_name:'ProofController'},{name:'PROOF_LEGACY_INVENTORY',class_name:'ProofLegacyInventory'},{name:'PROOF_CUSTODY_HARNESS',class_name:'ProofCustodyHarness'},{name:'PROOF_COORDINATOR',class_name:'ProofCoordinator'},{name:'RECOVERY_CREDENTIAL_INVENTORY',class_name:'ProofInventory'},{name:'RECOVERY_BOOTSTRAP_AUTHORITY',class_name:'ProofBootstrapAuthority'},{name:'PROOF_CUSTODY_SOURCE',class_name:'ProofCustodySource'},{name:'PROOF_RP_GATE',class_name:'ProofRPGate'},{name:'PROOF_RP_AUTHORITY',class_name:'ProofRPAuthority'},{name:'PROOF_SOURCE_AUTHORITY',class_name:'ProofSourceAuthority'},{name:'RECOVERY_CLIENT_SECRET_AUTHORITY',class_name:'ProofSecretAuthority'},{name:'RECOVERY_SECRET_POLICY_OBJECT',class_name:'ProofSecretPolicy'}]},migrations:[{tag:'v1',new_sqlite_classes:['ProofOwner','ProofRegistry','ProofFence','ProofController','ProofLegacyInventory','ProofCustodyHarness','ProofCoordinator','ProofInventory','ProofBootstrapAuthority','ProofCustodySource','ProofRPGate','ProofRPAuthority','ProofSourceAuthority','ProofSecretAuthority','ProofSecretPolicy']}],vars:{MAPI_LOCAL_TEST:'1',MAPI_CUSTODY_PROOF_COUNT:String(custodyCount),MAPI_PROOF_TTL_MS:process.env.MAPI_PROOF_TTL_MS==='30000'?'30000':'10000',MAPI_BOOTSTRAP_AUTHORITY_STAGING_ENABLED:'1',MAPI_BOOTSTRAP_CUSTODY_STAGING_ENABLED:'1',MAPI_BOOTSTRAP_SOURCE_STAGING_ENABLED:'1',MAPI_BOOTSTRAP_RP_AUTHORITY_STAGING_ENABLED:'1',MAPI_RP_RECOVERY_TESTING:'1',MAPI_RP_BOOTSTRAP_STAGING_ENABLED:'1',MAPI_RELOCATION_ENABLED:'1',MAPI_FENCE_WRITERS_DRAINED:'1',MAPI_RECOVERY_STAGING_ENABLED:'1',MAPI_RECOVERY_INVALIDATION_ENABLED:'1',MAPI_RECOVERY_RESTORE_STAGING_ENABLED:'1',MAPI_RECOVERY_ARCHIVE_STAGING_ENABLED:'1',MAPI_RECOVERY_CREDENTIAL_STAGING_ENABLED:'1',MAPI_RECOVERY_REOPEN_STAGING_ENABLED:'1',MAPI_RECOVERY_INVENTORY_STAGING_ENABLED:'1',MAPI_RECOVERY_REPLAY_STAGING_ENABLED:'1',MAPI_HYDRA_RECOVERY_STAGING_ENABLED:'1',MAPI_HYDRA_CLIENT_RECOVERY_STAGING_ENABLED:'1',MAPI_HYDRA_WRITER_STAGING_ENABLED:'1',MAPI_HYDRA_CLIENT_LIFECYCLE_STAGING_ENABLED:'1',MAPI_SECRET_AUTHORITY_STAGING_ENABLED:'1',MAPI_SECRET_POLICY_STAGING_ENABLED:'1'}};
config.durable_objects.bindings.push({name:'PROOF_PRIOR_AUTHORITY',class_name:'ProofPriorSnapshotAuthority'});config.migrations[0].new_sqlite_classes.push('ProofPriorSnapshotAuthority');config.vars.MAPI_RECOVERY_PRIOR_SNAPSHOT_STAGING_ENABLED='1';
if(injectPrepareFailure)config.vars.MAPI_PROOF_INJECT_FAILURE=injectOwner?'owner_provision':'holds';
if(profileTarget)config.vars.MAPI_PROOF_PROFILE_MODE='1';
if(warmProfile)config.vars.MAPI_PROOF_PROFILE_WARM='1';
await writeFile(secrets,JSON.stringify({PROOF_TOKEN:token,MAPI_BOOTSTRAP_SOURCE_CONTROL_TOKEN:randomBytes(32).toString('hex'),MAPI_BOOTSTRAP_RP_CONTROL_TOKEN:randomBytes(32).toString('hex'),MAPI_BOOTSTRAP_CLIENT_PUBLIC_JWK:JSON.stringify(clientKeys.publicKey.export({format:'jwk'})),MAPI_BOOTSTRAP_REPLAY_PUBLIC_JWK:JSON.stringify(replayKeys.publicKey.export({format:'jwk'})),MAPI_BOOTSTRAP_RP_PUBLIC_JWK:JSON.stringify(rpKeys.publicKey.export({format:'jwk'})),MAPI_BOOTSTRAP_CLIENT_TEST_PRIVATE_JWK:JSON.stringify(clientKeys.privateKey.export({format:'jwk'})),MAPI_BOOTSTRAP_REPLAY_TEST_PRIVATE_JWK:JSON.stringify(replayKeys.privateKey.export({format:'jwk'})),MAPI_BOOTSTRAP_RP_TEST_PRIVATE_JWK:JSON.stringify(rpKeys.privateKey.export({format:'jwk'})),MAPI_RP_SESSION_CONTROL_TOKEN:randomBytes(32).toString('hex'),MAPI_BOOTSTRAP_AUTHORITY_CONTROL_TOKEN:randomBytes(32).toString('hex'),MAPI_BOOTSTRAP_AUTHORITY_PUBLIC_JWK:JSON.stringify(bootstrapKeys.publicKey.export({format:'jwk'})),MAPI_BOOTSTRAP_TEST_PRIVATE_JWK:JSON.stringify(bootstrapKeys.privateKey.export({format:'jwk'})),MAPI_SECRET_POLICY_CONTROL_TOKEN:randomBytes(32).toString('hex'),MAPI_SECRET_CONTROL_TOKEN:randomBytes(32).toString('hex'),MAPI_SECRET_VAULT_KEY:randomBytes(32).toString('base64url'),MAPI_INVENTORY_CONTROL_TOKEN:randomBytes(32).toString('hex'),MAPI_OPERATOR_TOKEN:randomBytes(32).toString('hex'),MAPI_RELOCATION_CONTROL_TOKEN:randomBytes(32).toString('hex'),MAPI_MASTER_KEY:Buffer.from(JSON.stringify({id:'proof',pem:privateKey})).toString('base64')}),{mode:0o600});
let deployed=false, deploymentAttempted=false, cleaned=false, phase='deploy',qualification={};
const wranglerEnv={...process.env,WRANGLER_LOG_PATH:resolve(dir,'wrangler.log'),WRANGLER_SEND_METRICS:'false'};
async function deploy() { await writeFile(path,JSON.stringify(config),{mode:0o600}); deploymentAttempted=true;await exec('npx',['wrangler','deploy','--config',path,'--secrets-file',secrets],{timeout:180000,maxBuffer:4*1024*1024,env:wranglerEnv}); deployed=true; }
async function call(endpoint) { const response=await fetch(base+endpoint,{method:'POST',headers:{authorization:'Bearer '+token},signal:AbortSignal.timeout(120000)});return readHostedProofResponse(response,endpoint); }
async function epochReady(endpoint) { let last;for(let i=0;i<60;i++){try{last=await call(endpoint);if(last.ready)return;if(i%5===4)await call('/refresh-recovery')}catch{}await new Promise(resolve=>setTimeout(resolve,1000));}throw Error(`recovery epoch deployment did not converge: ${JSON.stringify(last)}`); }
async function preparePhases() {
  const token=process.env.CLOUDFLARE_API_TOKEN;assert(token,'Cloudflare token required for prepare-log verification');
  const query={queryId:`mapi-prepare-${name.slice(-16)}`,timeframe:{from:startedAt-10000,to:Date.now()+10000},parameters:{datasets:['cloudflare-workers'],filters:[{key:'$metadata.service',operation:'eq',type:'string',value:name}]},view:'events',limit:1000};
  const response=await fetch(`https://api.cloudflare.com/client/v4/accounts/${app.account_id}/workers/observability/telemetry/query`,{method:'POST',headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},body:JSON.stringify(query),signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw Error(`prepare-log query HTTP ${response.status}`);
  return hostedPreparePhases((await response.json()).result?.events?.events??[]);
}
async function verifyPrepareLogs() {
  const checkpoints=['reserve','reserve_primary','reserve_other','reserve_done','provision','provision_primary','provision_other','activate_primary','activate_other','login','login_add_primary','login_add_other','login_authenticate','login_session','login_done','seed','custody','holds','client_writer','recovery'];
  const ownerTransitions=['owner_primary_enter','owner_primary_complete','owner_other_enter','owner_other_complete',...(warmProfile?[]:['owner_primary_constructor_enter','owner_primary_constructor_complete','owner_other_constructor_enter','owner_other_constructor_complete'])];
  const registryTransitions=['registry_constructor_enter','registry_constructor_complete','registry_reserve_primary_enter','registry_reserve_primary_complete','registry_reserve_other_enter','registry_reserve_other_complete'];
  for(let i=0;i<30;i++){
    const phases=await preparePhases();
    if(phases.includes('start')&&phases.includes('complete')&&checkpoints.every(phase=>phases.includes(phase))&&ownerTransitions.every(phase=>phases.includes(phase))&&registryTransitions.every(phase=>phases.includes(phase)))return {start:true,complete:true,checkpoints:checkpoints.length,ownerTransitions:ownerTransitions.length,registryTransitions:registryTransitions.length};
    await new Promise(resolve=>setTimeout(resolve,3000));
  }
  throw Error('prepare start and completion logs not observed');
}
async function observePrepareFailure(requiredPhases=[]) {
  let phases=[],previous='',stable=0;
  for(let i=0;i<30;i++){
    await new Promise(resolve=>setTimeout(resolve,3000));phases=await preparePhases();
    const current=[...new Set(phases)].sort().join(',');stable=current===previous?stable+1:0;previous=current;
    // Outer request logs can precede Durable Object logs by many seconds.
    if(phases.includes('start')&&phases.includes('failure')&&(requiredPhases.length?requiredPhases.every(phase=>phases.includes(phase)):(i>=19&&stable>=2)))return phases;
  }
  if(requiredPhases.length)throw Error('expected failure checkpoint not observed');
  return phases;
}
try {
  await deploy(); phase='readiness';
  let ready=false; for(let i=0;i<60;i++) { try { const r=await fetch(base,{signal:AbortSignal.timeout(5000)}); if(r.headers.get('x-proof-ready')==='1') { ready=true; break; } } catch {} await new Promise(resolve=>setTimeout(resolve,1000)); }
  if(!ready) throw Error('temporary Worker did not become ready');
  phase='non-JSON diagnostic';let diagnosed=false;for(let i=0;i<10&&!diagnosed;i++){try{await call('/diagnostic-nonjson')}catch(error){const message=String(error.message);diagnosed=message.includes('non-JSON HTTP 503, handler marker present: true');if(!diagnosed&&!message.includes('non-JSON HTTP 404, handler marker present: false'))throw error;}if(!diagnosed)await new Promise(r=>setTimeout(r,1000));}if(!diagnosed)throw Error('non-JSON fixture diagnostic failed');
  if(compareRouting){
    phase='read-only connection comparison';
    for(let round=0;round<3;round++){
      for(const closeConnection of (round%2?[true,false]:[false,true])){
        const {expected,unexpected,unavailable}=summarizeHostedProofRouting(await probeHostedProofRouting(base,token,{count:16,intervalMs:0,closeConnection}));
        console.log('Read-only connection sample:',JSON.stringify({round,closeConnection,expected,unexpected,unavailable}));
      }
      if(round<2)await new Promise(resolve=>setTimeout(resolve,5000));
    }
  }else if(routingObserveOnly){
    phase='read-only routing observation';const observationStart=Date.now();
    for(let round=0;round<6;round++){
      const counts=summarizeHostedProofRouting(await probeHostedProofRouting(base,token,{count:16,intervalMs:0}));
      console.log('Read-only routing observation:',JSON.stringify({round,elapsedMs:Date.now()-observationStart,...counts}));
      if(round<5)await new Promise(resolve=>setTimeout(resolve,5000));
    }
  }else{
  if(awaitStableRouting){
    phase='read-only routing sample';
    const stable=await awaitStableHostedProofRouting({sample:()=>probeHostedProofRouting(base,token,{count:16,intervalMs:0}),onRound:({round,expected,unexpected,unavailable,groups})=>console.log('Pre-prepare routing round:',JSON.stringify({round,expected,unexpected,unavailable,groups}))});
    if(!stable)throw Error('read-only routing sample unstable');
  }else if(process.argv.includes('--sample-routing')){phase='read-only routing sample';const counts=summarizeHostedProofRouting(await probeHostedProofRouting(base,token,{count:16,intervalMs:0}));console.log('Pre-prepare routing sample:',JSON.stringify(counts));if(counts.unexpected||counts.unavailable)throw Error('read-only routing sample unstable');}
  if(process.argv.includes('--authority-qualification')){
    phase='hosted legacy migration';let started=Date.now();assert((await call('/migration-prepare')).prepared);assert((await call('/migration-check')).verified);qualification.migrationMs=Date.now()-started;
    phase='hosted custody seeding';started=Date.now();assert.equal((await call('/custody-init')).count,custodyCount);let seed;do{seed=await call('/custody-seed')}while(!seed.done);assert.equal(seed.cursor,custodyCount);qualification.seedMs=Date.now()-started;
    phase='hosted custody audit';started=Date.now();const page=await call('/custody-advance');qualification.auditPageMs=[Date.now()-started];assert.equal(page.cursor,16);assert.equal(page.done,false);await call('/custody-evict');
  }
  let profileIdentity=null,namespaceId=null;
  if(profileTarget){phase='profiling target discovery';const ids=await call('/profile-identities');profileIdentity=ids?.[profileTarget];assert(/^[a-f0-9]{64}$/.test(profileIdentity??''),'invalid disposable profile actor');namespaceId=await hostedProfileNamespace({accountId:app.account_id,workerName:name,className:profileTarget==='controller'?'ProofController':'ProofOwner',token:process.env.CLOUDFLARE_API_TOKEN});}
  let settled=false;
  const collectProfile=async()=>{let profile={ok:false,reason:'preparation-ended-before-capture'};for(let attempt=0;attempt<(warmProfile?8:3)&&!settled;attempt++){
    try{profile=await captureHostedAllocationProfile({accountId:app.account_id,workerName:name,namespaceId,actorId:profileIdentity,token:process.env.CLOUDFLARE_API_TOKEN,durationMs:warmProfile?30000:15000});}catch(error){profile={ok:false,reason:String(error.message).slice(0,100)};}
    if(profile.ok||profile.status!==404||settled)break;await new Promise(resolve=>setTimeout(resolve,warmProfile?2500:1500));
  }return profile;};
  let profilePromise=null;
  if(warmProfile){
    phase='profiling warmup';let marked=0,unavailable=0;
    for(let i=0;i<6;i++){try{assert.equal(await call(`/profile-warm-${profileTarget}`),true);marked++;}catch{unavailable++;}if(i<5)await new Promise(resolve=>setTimeout(resolve,5000));}
    console.log('Profile warmup:',JSON.stringify({target:profileTarget,marked,unavailable}));assert(marked>0,'profile warmup unavailable');
    profilePromise=collectProfile();await new Promise(resolve=>setTimeout(resolve,3000));
  }
  phase='prepare';const prepareStarted=Date.now();let p,prepareEndedAt;
  if(profileTarget){
    const preparation=call('/prepare').then(value=>{settled=true;return {value,endedAt:Date.now()};},error=>{settled=true;return {error,endedAt:Date.now()};});
    if(!warmProfile){await new Promise(resolve=>setTimeout(resolve,4000));profilePromise=collectProfile();}
    const profile=await profilePromise;
    const outcome=await preparation,overlap=profile.ok&&profile.startedAt<outcome.endedAt&&profile.endedAt>prepareStarted;prepareEndedAt=outcome.endedAt;
    const metadata={target:profileTarget,prewarmed:warmProfile,captured:profile.ok,requestOverlappedPreparation:!!overlap,preparation:outcome.error?'failed':'completed',...(profile.status?{status:profile.status,category:profile.category,codes:profile.codes}:{}),...(profile.format?{format:profile.format}:{}),...(profile.size?{size:profile.size}:{}),...(profile.contentType?{contentType:profile.contentType}:{}),...(profile.contentEncoding?{contentEncoding:profile.contentEncoding}:{}),...(profile.reason?{reason:profile.reason}:{}),...(profile.ok?{bytes:profile.bytes.length,profileRequestedAfterPrepareMs:profile.startedAt-prepareStarted,preparationEndedAfterRequestMs:outcome.endedAt-profile.startedAt,profileResponseAfterPrepareMs:profile.endedAt-prepareStarted}: {})};
    if(profile.ok){
      const profileDir=await mkdtemp('/private/tmp/mapi-hydra-132-profile-'),profilePath=resolve(profileDir,`${name}-${profileTarget}.pprof.gz`);
      await writeFile(profilePath,profile.bytes,{mode:0o600});
      try{const report=await exec('go',['tool','pprof','-top','-nodecount=10','-symbolize=none',profilePath],{timeout:30000,maxBuffer:1024*1024,env:wranglerEnv});const reportPath=resolve(profileDir,'summary.txt');await writeFile(reportPath,report.stdout,{mode:0o600});metadata.profileValidated=true;metadata.profilePath=profilePath;metadata.summaryPath=reportPath;}
      catch{metadata.profileValidated=false;await rm(profileDir,{recursive:true,force:true});}
    }
    if(!profile.ok||!overlap||metadata.profileValidated!==true)process.exitCode=1;
    console.log('Hosted allocation profile:',JSON.stringify(metadata));
    if(outcome.error)throw outcome.error;p=outcome.value;
  }else {p=await call('/prepare');prepareEndedAt=Date.now();}
  if(injectPrepareFailure)throw Error('synthetic prepare fault was not raised');assert.equal(p.independentHoldFailuresRejected,5);assert.equal(p.otherProjectUnaffected,true);console.log('Hosted independent authority proof:',JSON.stringify({holdFailuresRejected:p.independentHoldFailuresRejected,otherProjectUnaffected:p.otherProjectUnaffected,prepareMs:prepareEndedAt-prepareStarted,prepareOnly}));
  if(process.argv.includes('--verify-prepare-logs')){phase='prepare log verification';console.log('Hosted prepare diagnostics:',JSON.stringify(await verifyPrepareLogs()));}
  if(!prepareOnly){
  config.vars.MAPI_RECOVERY_TARGET_OBJECT=p.objectId; config.vars.MAPI_RECOVERY_OBJECT_EPOCHS=JSON.stringify({[p.objectId]:p.epoch});
  phase='recovery epoch deployment'; await deploy(); await call('/refresh-recovery'); await epochReady('/ready-first'); phase='actual PITR verification'; const result=await call('/verify');
  assert(Object.values(result).every(Boolean)); console.log('Hosted PITR and isolated project proof:',JSON.stringify(result));
  if(process.argv.includes('--authority-qualification')){phase='resume custody after first PITR';assert((await call('/migration-check')).verified);let page;do{const started=Date.now();page=await call('/custody-advance');qualification.auditPageMs.push(Date.now()-started)}while(!page.done);assert.equal(page.cursor,custodyCount);assert((await call('/custody-verify')).verified);phase='restore legacy inventories before migration';assert((await call('/migration-restore-before')).verified);}
  phase='prepare second recovery'; const partialSnapshot=process.argv.includes('--prior-recovery-partial-snapshot'),priorRecoverySnapshot=partialSnapshot||process.argv.includes('--prior-recovery-snapshot'),second=await call(partialSnapshot?'/prepare-second-partial':priorRecoverySnapshot?'/prepare-second-during':'/prepare-second');
  config.vars.MAPI_RECOVERY_TARGET_OBJECT=second.objectId; config.vars.MAPI_RECOVERY_OBJECT_EPOCHS=JSON.stringify({[second.objectId]:second.epoch});
  phase='second recovery epoch deployment'; await deploy(); await call('/refresh-recovery'); await epochReady('/ready-second'); phase='second hosted PITR verification'; const result2=await call(priorRecoverySnapshot?'/verify-second-during':'/verify-second');
  assert(Object.values(result2).every(Boolean)); console.log('Hosted second recovery proof:',JSON.stringify(result2));
  if(process.argv.includes('--older-recovery-snapshot')){phase='prepare older snapshot recovery';const third=await call('/prepare-third-older');config.vars.MAPI_RECOVERY_TARGET_OBJECT=third.objectId;config.vars.MAPI_RECOVERY_OBJECT_EPOCHS=JSON.stringify({[third.objectId]:third.epoch});phase='third recovery epoch deployment';await deploy();await call('/refresh-recovery');await epochReady('/ready-third');phase='older snapshot hosted PITR verification';const result3=await call('/verify-third-older');assert(Object.values(result3).every(Boolean));console.log('Hosted older snapshot recovery proof:',JSON.stringify(result3));}
  if(process.argv.includes('--authority-qualification')){phase='verify authority state after second PITR';assert((await call('/migration-check-rollback')).verified);assert((await call('/custody-verify')).verified);console.log('Hosted authority qualification:',JSON.stringify({legacyMigration:true,legacyRollbackFailedClosed:true,custodyClients:custodyCount,checkpointRestartAndFirstOwnerRestore:true,independentStateAfterTwoOwnerRestores:true,...qualification}));}
  if (!process.argv.includes('--recovery-only')) { phase='large synthetic deletion'; const large=await call('/large'); assert.equal(large.sessions,256); console.log('Hosted owner and fence deletion with simulated history:',JSON.stringify(large)); }
  }
  }
} catch(error) {
  if(injectPrepareFailure&&phase==='prepare'&&error.message==='proof /prepare: Error: synthetic prepare fault'){
    try{const expected=injectOwner?['owner_primary_constructor_enter','owner_primary_constructor_complete','owner_primary_enter','owner_primary_failure']:['holds'],phases=await observePrepareFailure(expected);assert(!phases.includes('complete'));console.log('Injected prepare fault diagnostics:',JSON.stringify({failure:true,expectedCheckpoints:expected,completionAbsent:true}));}
    catch{console.error('Injected prepare fault diagnostics unavailable.');process.exitCode=1;}
  }else{
    console.error(`Hosted recovery proof failed during ${phase}: ${error.message}`);
    if(phase==='prepare')console.error('Preparation diagnostic source:',JSON.stringify({worker:name,startedAt}));
    if(phase==='prepare'&&error.message.includes('non-JSON HTTP'))console.error('Read-only routing probes:',JSON.stringify(await probeHostedProofRouting(base,token)));
    if(phase==='prepare'&&process.env.CLOUDFLARE_API_TOKEN){try{console.error('Observed prepare checkpoints (potentially incomplete):',JSON.stringify(await observePrepareFailure()));}catch{console.error('Prepare checkpoint telemetry unavailable.');}}
    process.exitCode=1;
  }
}
finally {
  if(deployed) {
    config.vars.MAPI_PROOF_CLEANUP_MODE='1';
    try{await deploy()}catch{console.error(`Synthetic cleanup-mode deployment failed; attempting cleanup and retaining ${dir} if unconfirmed.`);process.exitCode=1;}
    for(let attempt=0;attempt<3&&!cleaned;attempt++){try{assertHostedProofCleanup(await call('/cleanup'));cleaned=true}catch{if(attempt<2)await new Promise(r=>setTimeout(r,10000));}}
    if(!cleaned){console.error(`Synthetic Durable Object cleanup requires retry; private fixture retained at ${dir}.`);process.exitCode=1;}
    if(cleaned) try { await exec('npx',['wrangler','delete','--config',path,'--force'],{timeout:120000,env:wranglerEnv}); } catch { if(!await hostedProofWorkerAbsent({accountId:app.account_id,name,token:process.env.CLOUDFLARE_API_TOKEN})){console.error(`Synthetic Worker deletion requires retry; private fixture retained at ${dir}.`); cleaned=false; process.exitCode=1;} }
  } else if(deploymentAttempted){cleaned=await hostedProofWorkerAbsent({accountId:app.account_id,name,token:process.env.CLOUDFLARE_API_TOKEN});if(!cleaned){console.error(`Synthetic deployment outcome unconfirmed; private fixture retained at ${dir}.`);process.exitCode=1;}} else cleaned=true;
  if(cleaned) await rm(dir,{recursive:true,force:true});
}
