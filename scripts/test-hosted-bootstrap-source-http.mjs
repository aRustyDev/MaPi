import assert from 'node:assert/strict';
import { hostedProofResponseMetadata, hostedProofWorkerAbsent, observeHostedProofClockRouting } from './hosted-proof-response.mjs';
import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { bootstrapAdminHTTPNamespace } from '../worker/recovery-bootstrap-admin-http.js';
import { bootstrapSourceHTTPAuthority } from '../worker/recovery-bootstrap-http.js';
import { recoveryControlHTTPAuthority } from '../worker/recovery-control-http.js';

const root = process.argv[2]; assert(root, 'private staging fixture required');
const startedAt=Date.now();
const renewalOption = process.argv.find(value => value.startsWith('--renewals='));
const renewals = renewalOption ? Number(renewalOption.slice('--renewals='.length)) : 0;
assert(Number.isInteger(renewals) && renewals >= 0 && renewals <= 64, 'invalid synthetic renewal count');
const clockOffsetOption = process.argv.find(value => value.startsWith('--clock-offset-ms='));
const clockOffsetValue = clockOffsetOption?.slice('--clock-offset-ms='.length);
assert(clockOffsetValue===undefined||/^-?\d{1,4}$/.test(clockOffsetValue),'invalid synthetic clock offset');
const syntheticClockOffset = clockOffsetValue===undefined?null:Number(clockOffsetValue);
assert(syntheticClockOffset===null||(Number.isInteger(syntheticClockOffset)&&syntheticClockOffset>=-1000&&syntheticClockOffset<=1000),'invalid synthetic clock offset');
const app = JSON.parse(await readFile(resolve(root, 'app/wrangler.json'), 'utf8'));
const dir = await mkdtemp(resolve(tmpdir(), 'mapi-hosted-bootstrap-http-'));
const name = `mapi-bootstrap-http-proof-${randomBytes(8).toString('hex')}`, targetName = `${name}-target`;
const host = new URL(app.vars.MAPI_APP_ORIGIN).hostname.split('.').slice(1).join('.');
const target = `https://${targetName}.${host}`;
const token = randomBytes(32).toString('hex'), accessSecret = randomBytes(32).toString('hex'), internalSecret = randomBytes(32).toString('hex');
const keys = Array.from({ length: 4 }, () => generateKeyPairSync('ec', { namedCurve: 'prime256v1' }));
const pub = pair => JSON.stringify(pair.publicKey.export({ format: 'jwk' }));
const targetConfig = { name: targetName, account_id: app.account_id, main: resolve('scripts/hosted-bootstrap-source-target.mjs'), compatibility_date: '2026-11-25', workers_dev: true, preview_urls: false, observability: { enabled: true, redact_query_string: true, logs: { enabled: true, invocation_logs: false }, traces: { enabled: false } },
  vars: { MAPI_LOCAL_TEST: '1', MAPI_RECOVERY_AUTHORITY_HTTP_STAGING_ENABLED: '1', MAPI_BOOTSTRAP_SOURCE_STAGING_ENABLED: '1', MAPI_BOOTSTRAP_RP_AUTHORITY_STAGING_ENABLED: '1', MAPI_RP_RECOVERY_TESTING: '1', MAPI_RP_BOOTSTRAP_STAGING_ENABLED: '1' },
  durable_objects: { bindings: [{ name: 'RECOVERY_BOOTSTRAP_SOURCE_AUTHORITY', class_name: 'HostedBootstrapSource' }, { name: 'RECOVERY_BOOTSTRAP_RP_AUTHORITY', class_name: 'HostedRPAuthority' }, { name: 'PROOF_RP_GATE', class_name: 'HostedRPGate' }] }, migrations: [{ tag: 'v1', new_sqlite_classes: ['HostedBootstrapSource', 'HostedRPAuthority', 'HostedRPGate'] }] };
const targetPath = resolve(dir, 'target.json'), targetSecrets = resolve(dir, 'target-secrets.json');
await writeFile(targetPath, JSON.stringify(targetConfig), { mode: 0o600 });
await writeFile(targetSecrets, JSON.stringify({ PROOF_TOKEN: token, PROOF_ACCESS_SECRET: accessSecret, MAPI_BOOTSTRAP_SOURCE_CONTROL_TOKEN: internalSecret,
  MAPI_BOOTSTRAP_RP_CONTROL_TOKEN: randomBytes(32).toString('hex'), MAPI_RP_SESSION_CONTROL_TOKEN: randomBytes(32).toString('hex'),
  MAPI_BOOTSTRAP_CLIENT_PUBLIC_JWK: pub(keys[0]), MAPI_BOOTSTRAP_REPLAY_PUBLIC_JWK: pub(keys[1]), MAPI_BOOTSTRAP_AUTHORITY_PUBLIC_JWK: pub(keys[2]), MAPI_BOOTSTRAP_RP_PUBLIC_JWK: pub(keys[3]) }), { mode: 0o600 });
const exec = promisify(execFile), wranglerEnv = { ...process.env, WRANGLER_LOG_PATH: resolve(dir, 'wrangler.log'), WRANGLER_SEND_METRICS: 'false' };
let targetDeployed = false, deploymentAttempted = false, cleaned = true, failureContext = null, clockOffsetBoundsMs = null, unmarkedRegistration = null;
const registrationOutcomes = [];
async function deploy(config, secrets) { await exec('npx', ['wrangler', 'deploy', '--config', config, '--secrets-file', secrets], { timeout: 180000, maxBuffer: 2 * 1024 * 1024, env: wranglerEnv }); }
async function ready(origin) { for (let i = 0; i < 60; i++) { try { if ((await fetch(`${origin}/ready`, { signal: AbortSignal.timeout(5000) })).headers.get('x-proof-ready') === '1') return; } catch {} await delay(1000); } throw Error('synthetic Worker unavailable'); }
async function sourceEvents() {
  const access=process.env.CLOUDFLARE_API_TOKEN;assert(access,'Cloudflare token required for source logs');
  const query={queryId:`mapi-source-diagnostic-${name.slice(-16)}`,timeframe:{from:startedAt-10000,to:Date.now()+10000},parameters:{datasets:['cloudflare-workers'],filters:[{key:'$metadata.service',operation:'eq',type:'string',value:targetName}]},view:'events',limit:1000};
  const response=await fetch(`https://api.cloudflare.com/client/v4/accounts/${app.account_id}/workers/observability/telemetry/query`,{method:'POST',headers:{authorization:`Bearer ${access}`,'content-type':'application/json'},body:JSON.stringify(query),signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw Error(`diagnostic-log query HTTP ${response.status}`);
  return (await response.json()).result?.events?.events??[];
}
function sourcePhases(events,attemptId) {
  const names={fixture_source_handler:'handler',fixture_source_lookup:'lookup',fixture_source_rpc:'rpc',fixture_source_method:'method'};
  return events.flatMap(({source})=>{if(source?.attemptId!==attemptId)return [];const statusFailure=source.event==='fixture_diagnostic_failure'&&source.operation==='status';if(!statusFailure&&(!Object.hasOwn(names,source.event)||!['enter','complete','failure'].includes(source.phase)))return [];const phase=statusFailure?'failure':source.phase,name=statusFailure?'status_rpc':names[source.event];return [{checkpoint:`${name}_${phase}`,...(phase==='failure'&&['internal','other','memory-limit','overloaded','reset','timeout'].includes(source.category)?{category:source.category,retryable:typeof source.retryable==='boolean'?source.retryable:null,overloaded:typeof source.overloaded==='boolean'?source.overloaded:null,referencePresent:source.referencePresent===true}:{})}];});
}
async function sourceStatus(outcome) {
  try{
    const response=await fetch(`${target}/source-status`,{method:'POST',headers:{authorization:`Bearer ${token}`,'content-type':'application/json','cf-access-client-id':'setup','cf-access-client-secret':accessSecret},body:JSON.stringify({projectId:outcome.projectId,kind:outcome.kind,evidence:outcome.evidence,signature:outcome.signature,...(outcome.attemptId?{attemptId:outcome.attemptId}:{})}),signal:AbortSignal.timeout(10000)});
    if(!response.ok)return {available:false,status:response.status,handlerMarker:response.headers.get('x-proof-handler')==='1'};
    const snapshot=(await response.json()).diagnostic;if(typeof snapshot?.present!=='boolean'||typeof snapshot?.matches!=='boolean')return {available:false,status:response.status};
    return {available:true,present:snapshot.present,matches:snapshot.matches};
  }catch{return {available:false};}
}
try {
  deploymentAttempted=true;await deploy(targetPath, targetSecrets); targetDeployed = true; await ready(target);
  let diagnosticFault=false;
  for(let attempt=0;attempt<10&&!diagnosticFault;attempt++){
    const response=await fetch(`${target}/diagnostic-fault`,{method:'POST',headers:{authorization:`Bearer ${token}`,'content-type':'application/json','cf-access-client-id':'setup','cf-access-client-secret':accessSecret},body:JSON.stringify({projectId:'proof_a',kind:'client'}),signal:AbortSignal.timeout(10000)});
    if(response.status===500&&response.headers.get('x-proof-handler')==='1')diagnosticFault=true;
    else if(response.status===404&&response.headers.get('x-proof-handler')!=='1')await delay(1000);
    else throw Error(`synthetic diagnostic fault: ${JSON.stringify(hostedProofResponseMetadata(response))}`);
  }
  assert(diagnosticFault,'synthetic diagnostic fault unavailable');
  if(process.argv.includes('--await-stable-routing')){
    let stable=false;
    for(let round=0;round<8&&!stable;round++){
      let marked=0,unmarked=0,unavailable=0;
      for(let i=0;i<16;i++)try{const response=await fetch(`${target}/clock`,{method:'POST',headers:{authorization:`Bearer ${token}`,'cf-access-client-id':'setup','cf-access-client-secret':accessSecret},signal:AbortSignal.timeout(5000)});if(response.status===200&&response.headers.get('x-proof-clock')==='1')marked++;else unmarked++;}catch{unavailable++;}
      console.log('Pre-registration read-only clock sample:',JSON.stringify({round,marked,unmarked,unavailable}));
      stable=marked===16&&unmarked===0&&unavailable===0;
      if(!stable&&round<7)await delay(5000);
    }
    assert(stable,'read-only source routing sample unstable');
  }
  const clockSamples = [];
  for (let i = 0; i < 3; i++) {
    let sampled = false;
    for (let attempt = 0; attempt < 10; attempt++) {
      const start = Date.now(), response = await fetch(`${target}/clock`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'cf-access-client-id': 'setup', 'cf-access-client-secret': accessSecret }, signal: AbortSignal.timeout(10000) }), end = Date.now();
      if (response.status === 404 && response.headers.get('x-proof-clock') !== '1') { await delay(1000); continue; }
      assert.equal(response.status, 200, 'fixture clock probe'); assert.equal(response.headers.get('x-proof-clock'), '1'); const body = await response.json(); assert(Number.isSafeInteger(body.serverTime));
      clockSamples.push({ lower: body.serverTime - end, upper: body.serverTime - start, rtt: end - start }); sampled = true; break;
    }
    assert(sampled, 'fixture clock probe unavailable');
  }
  const bestClock = clockSamples.reduce((a, b) => a.rtt <= b.rtt ? a : b); clockOffsetBoundsMs = [bestClock.lower, bestClock.upper];
  const now = Date.now(), digest = 'a'.repeat(64), clientEvidence = 'b'.repeat(64);
  const source = projectId => ({ version: 1, kind: 'client', projectId, snapshotDigest: digest, sourceDigest: clientEvidence, count: 1, replayThrough: now - 1000, holdId: 'proof_hold', issuedAt: now, expiresAt: now + 300000 });
  const challenge = projectId => ({ version: 1, nonce: 'proof_nonce', projectId, snapshotDigest: digest, clients: 1, replays: 0, replayThrough: now - 1000, holdId: 'proof_hold', clientEvidence, custodyEvidence: 'c'.repeat(64), replayEvidence: 'd'.repeat(64), rpEvidence: 'e'.repeat(64) });
  const signEvidence = evidence => sign('sha256', Buffer.from(JSON.stringify(['mapi.recovery.bootstrap-source', 1, evidence.kind, evidence.projectId, evidence.snapshotDigest, evidence.sourceDigest, evidence.count, evidence.replayThrough, evidence.holdId, evidence.issuedAt, evidence.expiresAt])), { key: keys[evidence.kind === 'client' ? 0 : 1].privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  let networkCalls = 0, drop = true, dropAdvance = false, lastStatus = null;
  const transport = async (url, options) => {
    const headers = new Headers(options.headers); headers.set('authorization', `Bearer ${token}`);
    const match = /^\/v1\/inventory\/authority\/(client|replay)\/register$/.exec(new URL(url).pathname), attemptId = match ? randomBytes(16).toString('hex') : null;
    if (attemptId) headers.set('x-proof-attempt', attemptId);
    let response;
    for (let attempt = 0; attempt < 10; attempt++) {
      networkCalls++; response = await fetch(url, { ...options, headers });
      if (!(response.status === 404 && response.headers.get('x-proof-handler') !== '1' && /^\/v1\/inventory\/source\/(client|replay)\/verify$/.test(new URL(url).pathname))) break;
      await delay(1000);
    }
    lastStatus = response.status;
    if (match) { const {projectId,evidence,signature} = JSON.parse(options.body), metadata=hostedProofResponseMetadata(response); failureContext = { kind: match[1], projectId, evidence, signature, attemptId, status: lastStatus, handlerReached: metadata.handlerMarker }; registrationOutcomes.push(failureContext); if(response.status===404&&!metadata.handlerMarker)unmarkedRegistration=response; if(response.status!==200&&(response.status!==503||!metadata.handlerMarker))console.error('Registration response:',JSON.stringify({role:match[1],...metadata})); }
    else failureContext = null;
    assert.equal(response.headers.get('x-proof-handler'), '1', 'target handler not reached');
    if (drop && response.ok && new URL(url).pathname.endsWith('/register')) { drop = false; throw Error('synthetic lost acknowledgment'); }
    if (dropAdvance && response.ok && new URL(url).pathname.endsWith('/advance')) { dropAdvance = false; throw Error('synthetic lost acknowledgment'); }
    return response;
  };
  const admin = bootstrapAdminHTTPNamespace({ origin: target, clientId: 'client-register', clientSecret: accessSecret, controlToken: 'caller-only-token', role: 'client', fetcher: transport });
  const verify = bootstrapSourceHTTPAuthority({ origin: target, clientId: 'client-verify', clientSecret: accessSecret, kind: 'client', fetcher: transport });
  const assertRegistrationCategory = async expected => {
    const outcome=failureContext;assert(outcome&&outcome.status===503&&outcome.handlerReached,'registration rejection not observed');
    const response=await fetch(`${target}/source-diagnostic`,{method:'POST',headers:{authorization:`Bearer ${token}`,'content-type':'application/json','cf-access-client-id':'setup','cf-access-client-secret':accessSecret},body:JSON.stringify({projectId:outcome.projectId,kind:outcome.kind,attemptId:outcome.attemptId}),signal:AbortSignal.timeout(10000)});
    if(response.status!==200)console.error('Source diagnostic response:',JSON.stringify(hostedProofResponseMetadata(response)));
    assert.equal(response.status,200);assert.equal((await response.json()).diagnostic?.category,expected,'registration failed for an unexpected reason');
  };
  const evidenceA = source('proof_a'), signatureA = signEvidence(evidenceA);
  await assert.rejects(() => verify.verifyClientInventory(challenge('proof_b'))); assert.equal(lastStatus, 503);
  const future = { ...evidenceA, issuedAt: now + 60000, expiresAt: now + 300000 };
  await assert.rejects(() => admin.getByName('proof_a').register('caller-only-token', future, signEvidence(future))); assert.equal(lastStatus, 503);
  const diagnosticResponse = await fetch(`${target}/source-diagnostic`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'cf-access-client-id': 'setup', 'cf-access-client-secret': accessSecret }, body: JSON.stringify({ projectId: 'proof_a', kind: 'client', attemptId: failureContext.attemptId }), signal: AbortSignal.timeout(10000) });
  if(diagnosticResponse.status!==200)console.error('Source diagnostic response:',JSON.stringify(hostedProofResponseMetadata(diagnosticResponse)));
  assert.equal(diagnosticResponse.status, 200); const diagnostic = (await diagnosticResponse.json()).diagnostic;
  assert.equal(diagnostic.category, 'unverified-with-future-issued-at'); assert(diagnostic.issuedOffsetMs > 0);
  await assert.rejects(() => admin.getByName('proof_a').register('caller-only-token', evidenceA, signatureA)); assert.equal(lastStatus, 200);
  assert((await admin.getByName('proof_a').register('caller-only-token', evidenceA, signatureA)).alreadyRegistered);
  assert((await verify.verifyClientInventory(challenge('proof_a'))).sourceComplete);
  const evidenceB = source('proof_b');
  await assert.rejects(() => admin.getByName('proof_b').register('caller-only-token', evidenceB, signatureA)); assert.equal(lastStatus, 503);await assertRegistrationCategory('signature-or-evidence');
  assert((await admin.getByName('proof_b').register('caller-only-token', evidenceB, signEvidence(evidenceB))).registered);
  assert((await verify.verifyClientInventory(challenge('proof_b'))).sourceComplete);
  const wrong = await fetch(`${target}/v1/inventory/authority/replay/register`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'cf-access-client-id': 'client-register', 'cf-access-client-secret': accessSecret }, body: '{}' });
  assert.equal(wrong.status, 403); assert.equal(wrong.headers.get('x-proof-handler'), '1');
  const replayAdmin = bootstrapAdminHTTPNamespace({ origin: target, clientId: 'replay-register', clientSecret: accessSecret, controlToken: 'caller-only-token', role: 'replay', fetcher: transport });
  const replayVerify = bootstrapSourceHTTPAuthority({ origin: target, clientId: 'replay-verify', clientSecret: accessSecret, kind: 'replay', fetcher: transport });
  const replay = projectId => ({ ...source(projectId), kind: 'replay', sourceDigest: 'd'.repeat(64) });
  const replayChallenge = projectId => ({ ...challenge(projectId), replays: 1 });
  const replayA = replay('proof_a'), replayB = replay('proof_b'), replaySigA = signEvidence(replayA);
  await assert.rejects(() => replayVerify.verifyReplayHistory(replayChallenge('proof_b'))); assert.equal(lastStatus, 503);
  await assert.rejects(() => replayAdmin.getByName('proof_b').register('caller-only-token', replayB, replaySigA)); assert.equal(lastStatus, 503);await assertRegistrationCategory('signature-or-evidence');
  if(process.argv.includes('--verify-source-status'))assert.deepEqual(await sourceStatus({projectId:'proof_a',kind:'replay',evidence:replayA,signature:replaySigA}),{available:true,present:false,matches:false});
  assert((await replayAdmin.getByName('proof_a').register('caller-only-token', replayA, replaySigA)).registered);
  if(process.argv.includes('--verify-source-status'))assert.deepEqual(await sourceStatus({projectId:'proof_a',kind:'replay',evidence:replayA,signature:replaySigA}),{available:true,present:true,matches:true});
  assert((await replayAdmin.getByName('proof_b').register('caller-only-token', replayB, signEvidence(replayB))).registered);
  assert((await replayVerify.verifyReplayHistory(replayChallenge('proof_a'))).sourceComplete);
  assert((await replayVerify.verifyReplayHistory(replayChallenge('proof_b'))).sourceComplete);
  const rpIds = ['rp_1', 'rp_2', 'rp_3', 'rp_4', 'rp_5'];
  const rpDigest = projectId => createHash('sha256').update(JSON.stringify(['mapi.recovery.bootstrap-rp-inventory', 1, projectId, digest, 'proof_hold', rpIds])).digest('hex');
  const rpEvidence = projectId => ({ version: 1, projectId, snapshotDigest: digest, holdId: 'proof_hold', rpIds, issuedAt: now, expiresAt: now + 300000 });
  const rpSign = evidence => sign('sha256', Buffer.from(JSON.stringify(['mapi.recovery.bootstrap-rp-source', 1, evidence.projectId, evidence.snapshotDigest, evidence.holdId, evidence.rpIds, evidence.issuedAt, evidence.expiresAt])), { key: keys[3].privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  const rpRequest = projectId => { const { replays, ...value } = challenge(projectId); return { ...value, rpEvidence: rpDigest(projectId) }; };
  const rpAdmin = bootstrapAdminHTTPNamespace({ origin: target, clientId: 'rp-register', clientSecret: accessSecret, controlToken: 'caller-only-token', role: 'rp', fetcher: transport });
  const rpAdvance = bootstrapAdminHTTPNamespace({ origin: target, clientId: 'rp-advance', clientSecret: accessSecret, controlToken: 'caller-only-token', role: 'rp', action: 'advance', fetcher: transport });
  const rpStatus = bootstrapAdminHTTPNamespace({ origin: target, clientId: 'rp-status', clientSecret: accessSecret, controlToken: 'caller-only-token', role: 'rp', action: 'status', fetcher: transport });
  const rpControl = recoveryControlHTTPAuthority({ origin: target, clientId: 'rp-controls', clientSecret: accessSecret, operation: 'rp-controls', fetcher: transport });
  const wrongRP = await fetch(`${target}/v1/inventory/authority/rp/advance`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'cf-access-client-id': 'rp-register', 'cf-access-client-secret': accessSecret }, body: '{}' });
  assert.equal(wrongRP.status, 403); assert.equal(wrongRP.headers.get('x-proof-handler'), '1');
  const setup = async (path, body) => { const response = await fetch(`${target}/${path}`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'cf-access-client-id': 'setup', 'cf-access-client-secret': accessSecret }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) }); if(response.status!==200)throw Error(`fixture ${path}: HTTP ${response.status}, handler marker present: ${response.headers.get('x-proof-handler')==='1'}, Cloudflare ray present: ${response.headers.has('cf-ray')}`); return response.json(); };
  const resumeSource = async (projectId, kind) => {
    try { return await setup('resume-source', { projectId, kind }); }
    catch (error) {
      let observation='unavailable';
      try { const status=await setup('paused-source', { projectId, kind }); observation=status.paused===true?'still-paused':status.paused===false?'not-paused':'invalid'; } catch {}
      console.error(JSON.stringify({resumeSourceObservation:observation}));
      throw error;
    }
  };
  const renewalLow = { ...evidenceB, expiresAt: evidenceB.expiresAt + 1000 }, renewalHigh = { ...evidenceB, expiresAt: evidenceB.expiresAt + 2000 };
  const lowSignature = signEvidence(renewalLow), highSignature = signEvidence(renewalHigh);
  const renewalRace = await Promise.allSettled([admin.getByName('proof_b').register('caller-only-token', renewalLow, lowSignature), admin.getByName('proof_b').register('caller-only-token', renewalHigh, highSignature)]);
  assert(renewalRace[1].status === 'fulfilled' && renewalRace[1].value.renewed, 'newest concurrent renewal did not commit');
  assert((await admin.getByName('proof_b').register('caller-only-token', renewalHigh, highSignature)).alreadyRegistered);
  await assert.rejects(() => admin.getByName('proof_b').register('caller-only-token', renewalLow, lowSignature)); assert.equal(lastStatus, 503);
  assert.equal((await setup('source-diagnostic', { projectId: 'proof_b', kind: 'client', attemptId: failureContext.attemptId })).diagnostic.category, 'evidence-conflict');
  assert((await verify.verifyClientInventory(challenge('proof_b'))).sourceComplete);
  // A controlled small future timestamp is known to fail before the write.
  // Retry this exact signed synthetic evidence only after that diagnostic and
  // the issue time have both been observed; never retry an unknown outcome.
  const slightlyFuture = { ...evidenceB, issuedAt: Date.now() + 2000, expiresAt: renewalHigh.expiresAt + 1000 };
  const slightlyFutureSignature = signEvidence(slightlyFuture);
  await assert.rejects(() => admin.getByName('proof_b').register('caller-only-token', slightlyFuture, slightlyFutureSignature)); assert.equal(lastStatus, 503);
  const smallFutureDiagnostic=(await setup('source-diagnostic', { projectId: 'proof_b', kind: 'client', attemptId: failureContext.attemptId })).diagnostic;
  assert.equal(smallFutureDiagnostic.category, 'unverified-with-future-issued-at');assert(smallFutureDiagnostic.issuedOffsetMs>0&&smallFutureDiagnostic.issuedOffsetMs<=2500);
  assert((await verify.verifyClientInventory(challenge('proof_b'))).sourceComplete);
  await delay(Math.max(0, slightlyFuture.issuedAt - Date.now() + 250));
  assert((await admin.getByName('proof_b').register('caller-only-token', slightlyFuture, slightlyFutureSignature)).renewed);
  let nearClockProbe=null;
  if(syntheticClockOffset!==null){
    nearClockProbe={requestedOffsetMs:syntheticClockOffset,attempts:8,accepted:0,rejected:0,monotonicFloors:0,rejectedOffsetsMs:[]};
    let priorIssuedAt=slightlyFuture.issuedAt;
    for(let i=0;i<nearClockProbe.attempts;i++){
      const clock=await fetch(`${target}/clock`,{method:'POST',headers:{authorization:`Bearer ${token}`,'cf-access-client-id':'setup','cf-access-client-secret':accessSecret},signal:AbortSignal.timeout(10000)});
      assert.equal(clock.status,200,'synthetic clock probe');assert.equal(clock.headers.get('x-proof-clock'),'1');
      const sampled=(await clock.json()).serverTime;assert(Number.isSafeInteger(sampled));
      const requestedIssuedAt=sampled+syntheticClockOffset,candidate={...evidenceB,issuedAt:Math.max(priorIssuedAt,requestedIssuedAt),expiresAt:slightlyFuture.expiresAt+(i+1)*1000};
      if(candidate.issuedAt!==requestedIssuedAt)nearClockProbe.monotonicFloors++;
      assert(candidate.issuedAt>=candidate.replayThrough,'synthetic issuance precedes replay coverage');priorIssuedAt=candidate.issuedAt;
      try{assert((await admin.getByName('proof_b').register('caller-only-token',candidate,signEvidence(candidate))).renewed);nearClockProbe.accepted++;}
      catch(error){
        if(lastStatus!==503||!failureContext?.handlerReached)throw error;
        const diagnostic=(await setup('source-diagnostic',{projectId:'proof_b',kind:'client',attemptId:failureContext.attemptId})).diagnostic;
        if(diagnostic?.category!=='unverified-with-future-issued-at'||!Number.isSafeInteger(diagnostic.issuedOffsetMs)||diagnostic.issuedOffsetMs<=0)throw error;
        nearClockProbe.rejected++;nearClockProbe.rejectedOffsetsMs.push(diagnostic.issuedOffsetMs);
      }
    }
    assert.equal(nearClockProbe.accepted+nearClockProbe.rejected,nearClockProbe.attempts);
    assert((await verify.verifyClientInventory(challenge('proof_b'))).sourceComplete);
  }
  // Independent requests to the same source must retain their own failure
  // classifications even if they finish in the opposite order.
  const beforeConcurrentFailures = registrationOutcomes.length;
  const futureB = { ...evidenceB, issuedAt: Date.now() + 60000 };
  const failures = await Promise.allSettled([
    admin.getByName('proof_b').register('caller-only-token', futureB, signEvidence(futureB)),
    admin.getByName('proof_b').register('caller-only-token', evidenceB, signatureA),
  ]);
  assert(failures.every(result => result.status === 'rejected'));
  const concurrentOutcomes = registrationOutcomes.slice(beforeConcurrentFailures);
  assert.equal(concurrentOutcomes.length, 2);
  assert(concurrentOutcomes.every(outcome => outcome.status === 503 && outcome.handlerReached));
  const categories = await Promise.all(concurrentOutcomes.map(async outcome => (await setup('source-diagnostic', { projectId: outcome.projectId, kind: outcome.kind, attemptId: outcome.attemptId })).diagnostic?.category));
  assert.deepEqual(categories.sort(), ['signature-or-evidence', 'unverified-with-future-issued-at']);
  await setup('pause-source', { projectId: 'proof_a', kind: 'client' });
  const sourceRaceStarted = Date.now(), racingSource = verify.verifyClientInventory(challenge('proof_a')).then(() => false, () => true);
  let sourcePaused = false; for (let i = 0; i < 40; i++) { if ((await setup('paused-source', { projectId: 'proof_a', kind: 'client' })).paused) { sourcePaused = true; break; } await delay(100); }
  assert(sourcePaused, 'source verification did not pause');
  const renewedClient = { ...evidenceA, expiresAt: evidenceA.expiresAt + 1000 };
  try { assert((await admin.getByName('proof_a').register('caller-only-token', renewedClient, signEvidence(renewedClient))).renewed); }
  finally { await resumeSource('proof_a', 'client'); }
  assert(await racingSource, 'source verification accepted changed evidence'); assert.equal(lastStatus, 503); assert(Date.now() - sourceRaceStarted < 8000, 'source race exceeded the evidence window');
  assert.equal((await setup('source-verify-diagnostic', { projectId: 'proof_a', kind: 'client' })).diagnostic, 'evidence-changed');
  assert((await verify.verifyClientInventory(challenge('proof_a'))).sourceComplete);
  // Force evidence to expire after its independent hold is checked. The 503
  // must be classified without exposing evidence or retrying the mutation.
  await setup('pause-source', { projectId: 'proof_b', kind: 'client' });
  const expiring = { ...evidenceB, expiresAt: Date.now() + 5000 };
  const expiringAttempt = admin.getByName('proof_b').register('caller-only-token', expiring, signEvidence(expiring)).then(() => false, () => true);
  let expiryPaused = false;
  for (let i = 0; i < 40; i++) { if ((await setup('paused-source', { projectId: 'proof_b', kind: 'client' })).paused) { expiryPaused = true; break; } await delay(100); }
  try { assert(expiryPaused, 'expiring registration did not pause'); await delay(Math.max(0, expiring.expiresAt - Date.now() + 250)); }
  finally { if (expiryPaused) await resumeSource('proof_b', 'client'); }
  assert(await expiringAttempt, 'expired registration accepted'); assert.equal(lastStatus, 503);
  assert.equal((await setup('source-diagnostic', { projectId: 'proof_b', kind: 'client', attemptId: failureContext.attemptId })).diagnostic.category, 'expired-after-verification');
  assert((await verify.verifyClientInventory(challenge('proof_b'))).sourceComplete);
  for (let i = 0; i < renewals; i++) {
    const nextClient = { ...evidenceA, expiresAt: evidenceA.expiresAt + (i + 2) * 1000 }, nextReplay = { ...replayA, expiresAt: replayA.expiresAt + (i + 1) * 1000 };
    assert((await admin.getByName('proof_a').register('caller-only-token', nextClient, signEvidence(nextClient))).renewed);
    assert((await replayAdmin.getByName('proof_a').register('caller-only-token', nextReplay, signEvidence(nextReplay))).renewed);
  }
  assert((await verify.verifyClientInventory(challenge('proof_a'))).sourceComplete);
  assert((await replayVerify.verifyReplayHistory(replayChallenge('proof_a'))).sourceComplete);
  await setup('hold-source', { projectId: 'proof_a', kind: 'replay', deny: true });
  await assert.rejects(() => replayVerify.verifyReplayHistory(replayChallenge('proof_a'))); assert.equal(lastStatus, 503);
  assert((await replayVerify.verifyReplayHistory(replayChallenge('proof_b'))).sourceComplete);
  assert((await verify.verifyClientInventory(challenge('proof_a'))).sourceComplete);
  await setup('hold-source', { projectId: 'proof_a', kind: 'replay', deny: false });
  assert((await replayVerify.verifyReplayHistory(replayChallenge('proof_a'))).sourceComplete);
  for (const project of ['proof_a', 'proof_b']) await setup('setup-rp', { projectId: project });
  await assert.rejects(() => rpControl.verifyControls(rpRequest('proof_b'))); assert.equal(lastStatus, 503);
  const rpA = rpEvidence('proof_a'), rpB = rpEvidence('proof_b'), rpSigA = rpSign(rpA);
  const expiredRP = { ...rpA, issuedAt: now - 2000, expiresAt: now - 1000 };
  await assert.rejects(() => rpAdmin.getByName('proof_a').register('caller-only-token', expiredRP, rpSign(expiredRP))); assert.equal(lastStatus, 503);
  await assert.rejects(() => rpAdmin.getByName('proof_b').register('caller-only-token', rpB, rpSigA)); assert.equal(lastStatus, 503);
  assert((await rpAdmin.getByName('proof_a').register('caller-only-token', rpA, rpSigA)).registered);
  assert((await rpAdmin.getByName('proof_b').register('caller-only-token', rpB, rpSign(rpB))).registered);
  assert.deepEqual(await rpStatus.getByName('proof_a').auditStatus('caller-only-token', rpRequest('proof_a')), { cursor: 0, done: false });
  await assert.rejects(() => rpControl.verifyControls(rpRequest('proof_a'))); assert.equal(lastStatus, 503);
  dropAdvance = true;
  await assert.rejects(() => rpAdvance.getByName('proof_a').advance('caller-only-token', rpRequest('proof_a'))); assert.equal(lastStatus, 200);
  assert.deepEqual(await rpStatus.getByName('proof_a').auditStatus('caller-only-token', rpRequest('proof_a')), { cursor: 4, done: false });
  assert.deepEqual(await rpAdvance.getByName('proof_a').advance('caller-only-token', rpRequest('proof_a')), { done: true, cursor: 5 });
  assert.deepEqual(await rpAdvance.getByName('proof_b').advance('caller-only-token', rpRequest('proof_b')), { done: false, cursor: 4 });
  assert.deepEqual(await rpAdvance.getByName('proof_b').advance('caller-only-token', rpRequest('proof_b')), { done: true, cursor: 5 });
  assert((await rpControl.verifyControls(rpRequest('proof_a'))).controlsInstalled);
  assert((await rpControl.verifyControls(rpRequest('proof_b'))).controlsInstalled);
  await assert.rejects(() => rpControl.verifyControls({ ...rpRequest('proof_a'), rpEvidence: 'f'.repeat(64) })); assert.equal(lastStatus, 503);
  await setup('hold-rp', { projectId: 'proof_a', deny: true });
  assert.deepEqual(await rpStatus.getByName('proof_a').auditStatus('caller-only-token', rpRequest('proof_a')), { cursor: 5, done: true });
  await assert.rejects(() => rpControl.verifyControls(rpRequest('proof_a'))); assert.equal(lastStatus, 503);
  assert((await rpControl.verifyControls(rpRequest('proof_b'))).controlsInstalled);
  await setup('hold-rp', { projectId: 'proof_a', deny: false });
  assert((await rpControl.verifyControls(rpRequest('proof_a'))).controlsInstalled);
  const renewedRP = { ...rpA, expiresAt: rpA.expiresAt + 1000 };
  await setup('pause-rp', { projectId: 'proof_a' });
  const raceStarted = Date.now();
  const racedStatus = rpStatus.getByName('proof_a').auditStatus('caller-only-token', rpRequest('proof_a')).then(() => false, () => true);
  let paused = false; for (let i = 0; i < 40; i++) { if ((await setup('paused-rp', { projectId: 'proof_a' })).paused) { paused = true; break; } await delay(100); }
  assert(paused, 'RP audit status did not pause');
  try { assert((await rpAdmin.getByName('proof_a').register('caller-only-token', renewedRP, rpSign(renewedRP))).renewed); }
  finally { await setup('resume-rp', { projectId: 'proof_a' }); }
  assert(await racedStatus, 'RP status accepted changed inventory'); assert.equal(lastStatus, 503, 'RP status did not return an authority rejection'); assert(Date.now() - raceStarted < 8000, 'RP status race exceeded the evidence window');
  assert.deepEqual(await rpStatus.getByName('proof_a').auditStatus('caller-only-token', rpRequest('proof_a')), { cursor: 5, done: true });
  let verifiedRPCFailure=null;
  if(process.argv.includes('--verify-diagnostic-logs')){
    let observed=false;const passed=registrationOutcomes.find(outcome=>outcome.status===200),rejected=registrationOutcomes.find(outcome=>outcome.status===503&&outcome.handlerReached);assert(passed&&rejected,'synthetic source checkpoint attempts missing');
    for(let i=0;i<30&&!observed;i++){
      const events=await sourceEvents(),encoded=JSON.stringify(events);
      for(const marker of [token,accessSecret,internalSecret])assert(!encoded.includes(marker),'synthetic secret appeared in diagnostic events');
      const checkpoints=outcome=>new Set(sourcePhases(events,outcome.attemptId).map(item=>item.checkpoint));
      const ok=checkpoints(passed),failure=checkpoints(rejected);
      observed=events.some(event=>event.source?.event==='fixture_diagnostic_failure'&&event.source?.operation==='synthetic'&&event.source?.category==='internal')&&['handler_enter','handler_complete','lookup_enter','lookup_complete','rpc_enter','rpc_complete','method_enter','method_complete'].every(phase=>ok.has(phase))&&['handler_enter','handler_failure','lookup_enter','lookup_complete','rpc_enter','rpc_failure','method_enter','method_failure'].every(phase=>failure.has(phase))&&['enter','complete'].every(phase=>events.some(event=>event.source?.event==='fixture_source_constructor'&&event.source?.phase===phase));
      if(observed)verifiedRPCFailure=sourcePhases(events,rejected.attemptId).find(item=>item.checkpoint==='rpc_failure')??null;
      if(!observed)await delay(3000);
    }
    assert(observed,'synthetic diagnostic fault log not observed');
  }
  console.log(JSON.stringify({ httpsHop: true, sourceRoles: ['client', 'replay'], twoProjectIsolation: true, diagnosticFaultClassified:true, diagnosticFaultLogVerified:process.argv.includes('--verify-diagnostic-logs'), diagnosticLogSecretMarkersAbsent:process.argv.includes('--verify-diagnostic-logs'), controlledRPCFailure:verifiedRPCFailure, sourceStatusVerified:process.argv.includes('--verify-source-status'), concurrentRenewalNewestRetained: true, staleRenewalConflictClassified: true, smallFutureTimestampRejectedThenAccepted: true, smallFutureOffsetAtRejectionMs:smallFutureDiagnostic.issuedOffsetMs, nearClockProbe, concurrentFailureDiagnosticsIsolated: true, sourceRenewalRaceDenied: true, expiredAfterHoldClassified: true, syntheticRenewalsPerRole: renewals, invalidSignatureDenied: true, futureTimeDiagnosticVerified: true, expiredRPEvidenceDenied: true, mismatchedRPScopeDenied: true, wrongAudienceDenied: true, withdrawnReplayHoldDenied: true, rpAuditPaged: true, rpLostAcknowledgmentReconciledByStatus: true, rpStatusRenewalRaceDenied: true, statusIsNotHoldEvidence: true, withdrawnRPHoldDenied: true, networkCalls, clockOffsetBoundsMs, caller: 'local-test-process', accessPolicy: 'synthetic' }));
} catch (error) {
  if(error?.message==='Bootstrap administration unavailable or operation uncertain'&&((failureContext?.status===503&&failureContext.handlerReached)||(failureContext?.status===404&&!failureContext.handlerReached)))console.error('Read-only source snapshot after uncertain registration:',JSON.stringify({role:failureContext.kind,registrationStatus:failureContext.status,...await sourceStatus(failureContext)}));
  if(unmarkedRegistration){
    try{const headers={authorization:`Bearer ${token}`,'cf-access-client-id':'setup','cf-access-client-secret':accessSecret};console.error('Post-registration read-only clock routing:',JSON.stringify(await observeHostedProofClockRouting(unmarkedRegistration,`${target}/clock`,headers)));}
    catch{console.error('Post-registration read-only clock routing unavailable.');}
  }
  if (registrationOutcomes.some(outcome => outcome.status === 503 && outcome.handlerReached)) {
    try {
      const recent = registrationOutcomes.filter(outcome => outcome.status === 503 && outcome.handlerReached).slice(-4), diagnostics = [];
      for (const outcome of recent) {
        const response = await fetch(`${target}/source-diagnostic`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'cf-access-client-id': 'setup', 'cf-access-client-secret': accessSecret }, body: JSON.stringify({ projectId: outcome.projectId, kind: outcome.kind, attemptId: outcome.attemptId }), signal: AbortSignal.timeout(10000) });
        const result = response.ok ? await response.json() : null;
        diagnostics.push({ role: outcome.kind, diagnostic: result?.diagnostic ?? null });
      }
      console.error(JSON.stringify({ recentRegistrationDiagnostics: diagnostics, clockOffsetBoundsMs }));
      const missing=recent.filter((outcome,index)=>!diagnostics[index].diagnostic);
      if(missing.length&&process.env.CLOUDFLARE_API_TOKEN){
        console.error('Source diagnostic worker:',JSON.stringify({worker:targetName,startedAt}));
        let observations=[],prior='',stable=0;
        for(let i=0;i<30;i++){
          const events=await sourceEvents();observations=missing.map(outcome=>({role:outcome.kind,checkpoints:sourcePhases(events,outcome.attemptId)}));
          const current=JSON.stringify(observations);stable=current===prior?stable+1:0;prior=current;
          if(i>=19&&stable>=2)break;await delay(3000);
        }
        console.error('Source registration checkpoints (potentially incomplete):',JSON.stringify(observations));
      }
    } catch { console.error(JSON.stringify({ registrationDiagnostic: 'unavailable', clockOffsetBoundsMs })); }
  }
  throw error;
} finally {
  if(deploymentAttempted&&!targetDeployed&&!await hostedProofWorkerAbsent({accountId:app.account_id,name:targetName,token:process.env.CLOUDFLARE_API_TOKEN})){console.error(`Synthetic deployment outcome unconfirmed; private fixture retained at ${dir}`);cleaned=false;process.exitCode=1;}
  if (targetDeployed) {
    let cleared = false;
    for (let i = 0; i < 3 && !cleared; i++) {
      try { const response = await fetch(`${target}/cleanup`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'cf-access-client-id': 'cleanup', 'cf-access-client-secret': accessSecret }, signal: AbortSignal.timeout(30000) }); if (!response.ok || !(await response.json()).cleaned) throw Error('cleanup failed'); cleared = true; }
      catch { if (i < 2) await delay(10000); }
    }
    if (!cleared) { console.error(`Synthetic source cleanup requires retry; fixture retained at ${dir}`); cleaned = false; process.exitCode = 1; }
  }
  if (cleaned) for (const [deployed, config] of [[targetDeployed, targetPath]]) if (deployed) {
    let deleted = false;
    for (let i = 0; i < 3 && !deleted; i++) { try { await exec('npx', ['wrangler', 'delete', '--config', config, '--force'], { timeout: 120000, env: wranglerEnv }); deleted = true; } catch { deleted = await hostedProofWorkerAbsent({ accountId: app.account_id, name: targetName, token: process.env.CLOUDFLARE_API_TOKEN }); if (!deleted && i < 2) await delay(10000); } }
    if (!deleted) { console.error(`Synthetic Worker cleanup requires retry using ${config}`); cleaned = false; process.exitCode = 1; }
  }
  if (cleaned) await rm(dir, { recursive: true, force: true });
}
