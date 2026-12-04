import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { runHeldAdmission, machineStatus } from '../../workers/machine-held-app/run-admission.mjs';
const dir = dirname(fileURLToPath(import.meta.url)), root = resolve(dir, '../../..');
const sampleTiming = process.argv.includes('--timing-sample');
const temp = mkdtempSync(resolve(tmpdir(), 'mapi-machine-'));
async function port() { const s = createServer().listen(0, '127.0.0.1'); await once(s, 'listening'); const n = s.address().port; await new Promise(done => s.close(done)); return n; }
let child, logs = '';
try {
 const p = await port(), inspector = await port(), originA = `http://localhost:${p}`, originB = `http://localhost:${p + 1}`;
 const policy = resolve(temp, 'policy.js'), config = resolve(temp, 'wrangler.json'), holdConfig = resolve(temp, 'hold.json'), outageConfig = resolve(temp, 'outage.json');
 writeFileSync(policy, `export default ${JSON.stringify(readFileSync(resolve(dir, '../keto-sqlite-do/machine-fixture/policy.keto.ts'), 'utf8'))};\n`);
 const bindings = [['NEXTGEN_APPLICATION','NextgenApplication'],['PROJECT_REGISTRY','ProjectRegistry'],['TALOS_PROJECTS','TalosProject'],['PROJECTS','TalosProject'],['GRAPH','KetoGraph'],['CONTROL','Control']].map(([name, class_name]) => ({name,class_name}));
 const services = [['MAPI_MACHINE_TENANTS','TenantFixture']].map(([binding,entrypoint]) => ({binding,entrypoint,service:'mapi-machine-local'}));
 services.push({binding:'TALOS_MACHINE',entrypoint:'OutageTalos',service:'mapi-outage-local'}, {binding:'MAPI_MACHINE_PERMISSION',entrypoint:'OutagePermission',service:'mapi-outage-local'}, {binding:'OUTAGE_CONTROL',entrypoint:'OutageControl',service:'mapi-outage-local'}, {binding:'HOLD_CONTROL',entrypoint:'HoldControl',service:'mapi-held-local'});
 const writeHoldConfig = projects => writeFileSync(holdConfig, JSON.stringify({name:'mapi-held-local', main:resolve(root,'src/workers/machine-held-gate/worker.mjs'), compatibility_date:'2026-11-18', workers_dev:false, vars:{SYNTHETIC_PROJECTS:JSON.stringify(projects)}, services:[{binding:'TALOS_MACHINE',service:'mapi-machine-local',entrypoint:'TalosMachine'}], durable_objects:{bindings:[{name:'HOLD',class_name:'HoldCoordinator'}]}, migrations:[{tag:'v1',new_sqlite_classes:['HoldCoordinator']}]}));
 const writeOutageConfig = projects => writeFileSync(outageConfig,JSON.stringify({name:'mapi-outage-local',main:resolve(root,'src/workers/machine-held-outage/worker.mjs'),compatibility_date:'2026-11-18',workers_dev:false,vars:{SYNTHETIC_PROJECTS:JSON.stringify(projects)},services:[{binding:'TALOS_MACHINE',service:'mapi-held-local',entrypoint:'HeldTalosMachine'},{binding:'KETO_PERMISSION',service:'mapi-machine-local',entrypoint:'MachinePermission'}],durable_objects:{bindings:[{name:'OUTAGES',class_name:'OutageState'}]},migrations:[{tag:'v1',new_sqlite_classes:['OutageState']}]}));
 writeHoldConfig([]); writeOutageConfig([]);
 writeFileSync(config, JSON.stringify({name:'mapi-machine-local', main:resolve(dir,'worker.mjs'), compatibility_date:'2026-11-18', workers_dev:false, alias:{'../../../.mapi/keto-sqlite-do/policy.js':policy}, services, durable_objects:{bindings}, migrations:[{tag:'v1',new_sqlite_classes:['NextgenApplication','ProjectRegistry','TalosProject','KetoGraph','Control']}]}));
 const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 4096, privateKeyEncoding:{type:'pkcs1',format:'pem'}, publicKeyEncoding:{type:'spki',format:'pem'} });
 const master = Buffer.from(JSON.stringify({id:'master-key.pem',pem:privateKey})).toString('base64'), operator = randomBytes(32).toString('hex');
 const vars = resolve(temp,'vars'), hmac = randomBytes(32).toString('hex');
 const writeVars = (enabled, scope) => writeFileSync(vars, `MAPI_MASTER_KEY=${master}\nMAPI_OPERATOR_TOKEN=${operator}\nMAPI_APP_ORIGIN=${originA}\nMAPI_LOCAL_TEST=1\nTALOS_HMAC=${hmac}\n${enabled ? 'MAPI_MACHINE_ENABLED=1\nMAPI_MACHINE_EVIDENCE=1\n' : ''}${scope ? `${sampleTiming ? 'MAPI_MACHINE_TIMING=1\n' : ''}TALOS_MACHINE_FIXTURES='${JSON.stringify(scope)}'\n` : ''}`, {mode:0o600});
 const start = () => {
  child = spawn(process.execPath, [resolve(root,'node_modules/wrangler/bin/wrangler.js'),'dev','--local','--config',config,'--config',holdConfig,'--config',outageConfig,'--env-file',vars,'--ip','127.0.0.1','--port',String(p),'--inspector-port',String(inspector),'--persist-to',resolve(temp,'state')], {cwd:root, env:{...process.env, WRANGLER_SEND_METRICS:'false', WRANGLER_LOG_PATH:resolve(temp,'log')}, stdio:['ignore','pipe','pipe']});
  child.stdout.on('data',x=>logs+=x); child.stderr.on('data',x=>logs+=x);
 };
 writeVars(false); start();
 const call = (origin,path,{method='GET',data,token,headers={}}={}) => new Promise((done,reject) => {
   const req = http.request({hostname:'127.0.0.1',port:p,path,method,headers:{host:new URL(origin).host,...(token?{authorization:`Bearer ${token}`} : {}),...headers}},res=>{ const chunks=[];res.on('data',x=>chunks.push(x));res.on('end',()=>{const text=Buffer.concat(chunks).toString();let body;try{body=JSON.parse(text)}catch{}const result={status:res.statusCode,body};Object.defineProperty(result,'bytes',{value:Buffer.byteLength(text)});done(result);}); });
   req.on('error',reject);req.setTimeout(30000,()=>req.destroy(Error('request timed out')));if(data!==undefined) req.write(JSON.stringify(data));req.end();
 });
 const ready = async () => { for(let i=0;;i++){ if(child.exitCode!==null || i===150) throw Error('workerd failed to start'); try{if((await call(originA,'/__fixture/health')).status===200)break;}catch{} await delay(100); } };
 await ready();
 assert.equal((await call(originA, '/__fixture/evidence')).status, 503);
 assert.equal((await call(originA, '/_mapi/machine/project/status', {token:'synthetic'})).status, 404);
 assert.equal((await call(originA, '/_mapi/machine/project/status', {method:'POST',token:'synthetic'})).status, 404);
 assert.equal((await call(originA, '/_mapi/machine/project/status?project_id=other', {token:'synthetic'})).status, 404);
 assert.equal((await call(originA, '/__fixture/route')).body, null);
 const stopped = once(child, 'exit'); child.kill('SIGTERM'); await stopped;
 writeVars(true); start(); await ready();
 assert.equal((await call(originA, '/_mapi/machine/project/status')).status, 401);
 assert.equal((await call(originA, '/_mapi/machine/project/status', {token:'synthetic'})).status, 404);
 assert.equal((await call(originA, '/_mapi/machine/project/status', {method:'POST',token:'synthetic'})).status, 404);
 assert.equal((await call(originA, '/_mapi/machine/project/status?project_id=other', {token:'synthetic'})).status, 404);
 assert.equal((await call(originA, '/__fixture/route')).body, null);
 const admin=(origin,path,data)=>call(origin,path,{method:data?'POST':'GET',data,token:operator});
 const control=(path,data={})=>call(originA,`/__fixture/${path}`,{method:'POST',data});
 const a=await admin(originA,'/_mapi/admin/init',{name:'Machine A'}); assert.equal(a.status,200); const projectA=a.body.projectId;
 const b=await admin(originA,'/_mapi/admin/projects',{name:'Machine B',origin:originB}); assert.equal(b.status,200); const projectB=b.body.projectId; assert.notEqual(projectA,projectB);
 const scopes = [
  { projectId: projectA, tenantId: 'tenant-a', principalId: 'synthetic-machine-a' },
  { projectId: projectB, tenantId: 'tenant-b', principalId: 'synthetic-machine-b' },
 ];
 const stopForScope = once(child, 'exit'); child.kill('SIGTERM'); await stopForScope;
 writeVars(true, scopes);
 writeHoldConfig([projectA,projectB]); writeOutageConfig([projectA,projectB]); start(); await ready();
 for(const [project,tenant] of [[projectA,'tenant-a'],[projectB,'tenant-b']]) assert.equal((await control('map',{project,tenant})).status,204);
 const issue=async(project,actor,scopes)=>{const r=await control('talos',{project,path:'/v2alpha1/admin/issuedApiKeys',payload:{name:'synthetic',actor_id:actor,scopes,ttl:'3600s'}});assert.equal(r.status,201);return r.body;};
 const ka=await issue(projectA,'alice',['project:read']), kb=await issue(projectB,'bob',['project:read']), limited=await issue(projectA,'alice',['other:read']), ungranted=await issue(projectA,'mallory',['project:read']);
 for(const [project,tenant,actor] of [[projectA,'tenant-a','alice'],[projectB,'tenant-b','bob']]) assert.equal((await control('grant',{project,tenant,actor})).status,204);
 const counts = async origin => { const result = await admin(origin, '/_mapi/admin/test/counts'); assert.equal(result.status, 200); assert.ok(Number.isInteger(result.body?.projects) && Number.isInteger(result.body?.users) && Number.isInteger(result.body?.events)); return result.body; };
 const countsA = await counts(originA), countsB = await counts(originB);
 const machine=(origin,token,headers)=>call(origin,'/_mapi/machine/project/status',{token,headers});
 const evidence = async origin => {
  const response = await call(origin, '/__fixture/evidence');
  assert.equal(response.status, 200);
  return response.body;
 };
 const initialA = await evidence(originA), initialB = await evidence(originB);
 assert.equal((await control('mark-moved')).status, 204);
 assert.deepEqual(await machine(originA,ka.secret),{status:200,body:{ready:true}}); assert.deepEqual(await machine(originB,kb.secret),{status:200,body:{ready:true}});
 const identityCosts = await Promise.all([originA, originB].map(origin => call(origin, '/__fixture/identity-cost')));
 for (const result of identityCosts) { assert.equal(result.status, 200); assert.equal(result.body.calls, 1); assert.ok(Number.isSafeInteger(result.body.catalogRowsRead) && Number.isSafeInteger(result.body.projectRowsRead)); }
 console.log(`Owner identity reads: ${JSON.stringify(identityCosts.map(result => result.body))}`);
 const allowedA = await evidence(originA), allowedB = await evidence(originB);
 assert.deepEqual(allowedA, {...initialA, owner: {...initialA.owner, changes: initialA.owner.changes + 1, handlerStarts: initialA.owner.handlerStarts + 1}});
 assert.deepEqual(allowedB, {...initialB, owner: {...initialB.owner, handlerStarts: initialB.owner.handlerStarts + 1}});
 const before=(await call(originA,'/__fixture/state')).body.reads; assert.equal(before, 2);
 // Change or freeze the local owner fence while the final Talos RPC is held.
 for (const change of [{ moveId: 'fixture-move-two' }, { state: 'frozen' }]) {
  const arm = (await control('arm-generation',{project:projectA,keyId:ka.issued_api_key.key_id})).body;
  const gate = {project:projectA,receipt:arm.receipt};
  const changing = machine(originA,ka.secret).then(value => ({value}), error => ({error}));
  try {
   for(let i=0;;i++){if((await control('observe-generation',gate)).body.state === 'held')break; if(i===100)throw Error('generation check did not pause');await delay(50);}
   assert.equal((await control('mark-moved',change)).status, 204);
  } finally { assert.deepEqual(await control('release-generation',gate), {status:200, body:{state:'released'}}); }
  const changed = await changing; if (changed.error) throw changed.error;
  assert.deepEqual(await control('observe-generation',gate), {status:200, body:{state:'done'}});
  assert.equal(changed.value.status,503);
  assert.equal((await call(originA,'/__fixture/state')).body.reads,before);
  assert.equal((await control('mark-moved')).status, 204);
 }

 const deniedA = await evidence(originA), deniedB = await evidence(originB);
 assert.equal((await machine(originA,ungranted.secret)).status,403); assert.equal((await machine(originB,ka.secret)).status,401); assert.equal((await machine(originA,limited.secret)).status,403); assert.equal((await machine(originA,ka.secret,{cookie:'session=x'})).status,400);
 assert.equal((await machine(originA)).status,401);
 assert.equal((await control('map',{project:projectA,tenant:null})).status,204);
 assert.equal((await machine(originA,ka.secret)).status,503);
 assert.equal((await control('map',{project:projectA,tenant:'tenant-a'})).status,204);
 assert.equal((await call(originA,'/_mapi/admin/status',{token:ka.secret})).status,404); assert.equal((await call(originA,'/__fixture/state')).body.reads,before);
 const arm = (await control('arm-generation',{project:projectA,keyId:ka.issued_api_key.key_id})).body;
 const gate = {project:projectA,receipt:arm.receipt};
 const held = machine(originA,ka.secret).then(value => ({value}), error => ({error}));
 try {
  for(let i=0;;i++){if((await control('observe-generation',gate)).body.state === 'held')break; if(i===100)throw Error('request did not reach owner gate');await delay(50);}
  const revoked=await control('talos',{project:projectA,path:`/v2alpha1/admin/issuedApiKeys/${ka.issued_api_key.key_id}:revoke`}); assert.equal(revoked.status,204);
  assert.equal((await machine(originA,ka.secret)).status,401);
  assert.deepEqual(await evidence(originA), deniedA);
  assert.deepEqual(await evidence(originB), deniedB);
 } finally { assert.deepEqual(await control('release-generation',gate), {status:200, body:{state:'released'}}); }
 const heldResult = await held; if (heldResult.error) throw heldResult.error;
 assert.deepEqual(await control('observe-generation',gate), {status:200, body:{state:'done'}});
 assert.equal(heldResult.value.status,401);
 assert.equal((await call(originA,'/__fixture/state')).body.reads,before);
 assert.deepEqual(await evidence(originA), deniedA);
 assert.deepEqual(await evidence(originB), deniedB);
 assert.deepEqual(await counts(originA), countsA);
 assert.deepEqual(await counts(originB), countsB);
 const origins = [originA, originB];
 const qualification = await runHeldAdmission({
  evidence: index => evidence(origins[index]),
  machine: async (index, token, headers) => machineStatus(await machine(origins[index], token, headers)),
  key: (operation, input) => control('keys', { operation, input }),
  outage: (operation, { fixture, ...input }) => control(operation + '-outage', { project: scopes[fixture].projectId, ...input }),
  hold: (operation, { fixture, ...input }) => control(operation + '-generation', { project: scopes[fixture].projectId, ...input }),
  grant: async (index, grant) => {
   const { projectId: project, tenantId: tenant, principalId: actor } = scopes[index];
   return (await control('grant', { project, tenant, actor, grant })).status;
  },
 });
 assert.equal(qualification.heldDeniedAfterRevoke, 2);
 assert.equal(qualification.injectedDependencyFailures, 4);
 if (sampleTiming) {
  const extract = (source, event) => source.split(/\r?\n/u).flatMap(line => {
   const start = line.indexOf(`{"event":"${event}"`);
   return start === -1 ? [] : [JSON.parse(line.slice(start, line.lastIndexOf('}') + 1))];
  });
  const ingressEvent = 'mapi.machine.timing', generationEvent = 'mapi.machine.generation_timing';
  const suiteTimings = extract(logs, ingressEvent);
  assert.ok(suiteTimings.some(row => row.outcome === 'deny' && 'owner_gate' in row.ms));
  assert.ok(suiteTimings.some(row => row.outcome === 'unavailable' && 'owner_gate' in row.ms));
  const freshA = await issue(projectA, 'alice', ['project:read']);
  const startSample = performance.now();
  const open = [];
  logs = '';
  for (let sequence = 0; sequence < 60; sequence++) {
   await delay(Math.max(0, startSample + sequence * 1000 / 3 - performance.now()));
   const useA = sequence % 10 < 7;
   open.push(machine(useA ? originA : originB, useA ? freshA.secret : kb.secret));
  }
  const sample = await Promise.all(open);
  for (const result of sample) assert.deepEqual(result, {status:200, body:{ready:true}});
  for (let attempt = 0; attempt < 20; attempt++) {
   if (extract(logs, ingressEvent).length >= 60 && extract(logs, generationEvent).length >= 60) break;
   await delay(50);
  }
  const ingress = extract(logs, ingressEvent), generation = extract(logs, generationEvent);
  assert.equal(ingress.length, 60); assert.equal(generation.length, 60);
  const stageNames = ['credentials','maintenance','registry','tenant','verification','scope','permission','owner_gate'];
  const duration = ms => assert.ok(Number.isSafeInteger(ms) && ms >= 0 && ms <= 3600000);
  for (const row of ingress) {
   assert.deepEqual(Object.keys(row), ['event','outcome','ms']); assert.equal(row.outcome, 'allow');
   assert.deepEqual(Object.keys(row.ms), stageNames); Object.values(row.ms).forEach(duration);
  }
  for (const row of generation) { assert.deepEqual(Object.keys(row), ['event','ms']); duration(row.ms); }
  const eventJson = JSON.stringify({suiteTimings, ingress, generation});
  for (const value of [freshA.secret,kb.secret,projectA,projectB,'alice','bob',operator]) assert.ok(!eventJson.includes(value));
  const p95 = values => values.sort((a,b)=>a-b)[Math.ceil(values.length * .95) - 1];
  console.log(JSON.stringify({checks: sample.length, projectSplit:[42,18], timingSamples:ingress.length, generationSamples:generation.length, stageP95Ms:Object.fromEntries(stageNames.map(stage => [stage,p95(ingress.map(row => row.ms[stage]))])), generationP95Ms:p95(generation.map(row => row.ms))}));
 }
 console.log('Actual MaPi owner, Talos verification and Keto OPL passed the local scoped and held-revocation cases.');
} finally { if(child && child.exitCode===null && child.signalCode===null){const exited=once(child,'exit');child.kill('SIGTERM');await exited;} rmSync(temp,{recursive:true,force:true}); }
