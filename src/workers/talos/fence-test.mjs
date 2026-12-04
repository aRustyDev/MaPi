import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {randomUUID,createHash} from 'node:crypto';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening');const port=server.address().port;await new Promise(r=>server.close(r));
const dir=await mkdtemp(resolve(tmpdir(),'talos-fence-'));
const start=()=>spawn('node_modules/.bin/wrangler',['dev','--config','src/workers/talos/fence-test.wrangler.jsonc','--ip','127.0.0.1','--port',String(port),'--inspector-port','0','--persist-to',dir],{stdio:['ignore','ignore','inherit'],env:{...process.env, XDG_CONFIG_HOME:dir}});
let child=start();
const url=`http://127.0.0.1:${port}`;
const call=async body=>{const r=await fetch(url,{method:'POST',body:JSON.stringify(body)});return {status:r.status,data:await r.json()};};
const request=(url,body='',method='POST')=>({project:'proj_a',method,url,body});
const issue=request('/v2alpha1/admin/issuedApiKeys',Buffer.from(JSON.stringify({name:'fence',actor_id:'actor',ttl:'3600s',request_id:randomUUID()})).toString('base64'));
const intent=(action,req)=>({projectId:'proj_a',principalId:'principal',operationId:randomUUID(),routeGeneration:1,action,requestHash:createHash('sha256').update(JSON.stringify([req.project,req.method,req.url,req.body])).digest('hex'),expiresAt:Date.now()+30000});
try {
 for(let n=0;;n++){try{await call({op:'snapshot'});break;}catch{if(n>150||child.exitCode!==null)throw Error('local workerd failed');await delay(100);}}
 const coldToken='a'.repeat(64), coldKey='00000000-0000-4000-8000-000000000000';assert.equal((await call({op:'detail',project:'proj_b',token:coldToken,id:coldKey})).data,null);assert.equal((await call({op:'audit',project:'proj_b',token:coldToken,id:coldKey})).status,400);
 const before=(await call({op:'snapshot'})).data;
 const cancelled=intent('issue',issue);assert.deepEqual((await call({op:'resolve',intent:cancelled})).data,{state:'cancelled'});assert.deepEqual((await call({op:'commit',intent:cancelled,request:issue})).data,{state:'cancelled'});assert.deepEqual((await call({op:'snapshot'})).data,before);
 const outside=intent('issue',issue);outside.projectId='proj_unlisted';assert.equal((await call({op:'resolve',project:'proj_unlisted',intent:outside})).status,400);
 const mismatch=intent('issue',issue);mismatch.projectId='proj_b';assert.equal((await call({op:'resolve',intent:mismatch})).status,400);
 const raceRequest=request('/v2alpha1/admin/issuedApiKeys',Buffer.from(JSON.stringify({name:'race',actor_id:'actor',ttl:'3600s',request_id:randomUUID()})).toString('base64'));const race=intent('issue',raceRequest);const [raceCommit,raceCancel]=await Promise.all([call({op:'commit',intent:race,request:raceRequest}),call({op:'resolve',intent:race})]);assert.equal(raceCommit.status,200);assert.equal(raceCancel.status,200);assert.equal(raceCommit.data.state,raceCancel.data.state);
 const i=intent('issue',issue); const first=(await call({op:'commit',intent:i,request:issue})).data;assert.equal(first.state,'committed');assert.equal(first.response.status,201);const payload=JSON.parse(Buffer.from(first.response.body,'base64'));assert.ok(payload.secret);assert.ok(first.response.headers);const key=payload.issued_api_key.key_id;
 assert.deepEqual((await call({op:'commit',intent:i,request:issue})).data,{state:'committed',status:201});assert.deepEqual((await call({op:'resolve',intent:i})).data,{state:'committed',status:201});
 const replay=(await call({op:'commit',intent:intent('issue',issue),request:issue})).data;assert.equal(replay.response.status,201);assert.ok(!JSON.parse(Buffer.from(replay.response.body,'base64')).secret);
 assert.equal((await call({op:'raw',request:issue})).status,400);
 assert.equal((await call({op:'legacy',request:issue})).data.status,403);assert.equal((await call({op:'handle',request:issue})).data.status,403);
 assert.equal((await call({op:'commit',intent:{...i,principalId:'other'},request:issue})).status,400);
 const rotate=request(`/v2alpha1/admin/issuedApiKeys/${key}:rotate`,Buffer.from('{}').toString('base64'));const ri=intent('rotate',rotate);const rotated=(await call({op:'commit',intent:ri,request:rotate})).data;assert.equal(rotated.response.status,201);const rotationBody=JSON.parse(Buffer.from(rotated.response.body,'base64')), successor=rotationBody.issued_api_key.key_id;
 const ev='a'.repeat(64);assert.deepEqual((await call({op:'verify',project:'proj_a',token:ev,credential:rotationBody.secret})).data,{decision:'allow'});assert.equal((await call({op:'verify',project:'proj_a',token:ev,credential:payload.secret})).data.decision,'deny');assert.equal((await call({op:'detail',project:'proj_a',token:ev,id:key})).data.status,2);assert.equal((await call({op:'audit',project:'proj_a',token:ev,id:key})).data.rotate,1);assert.equal((await call({op:'detail',project:'proj_b',token:ev,id:key})).data,null);assert.equal((await call({op:'detail',project:'proj_a',token:'bad',id:key})).status,400);
 const receipt=request(`/v2alpha1/admin/issuedApiKeys/${key}:rotationReceipt`,'','GET');const r=(await call({op:'commit',intent:intent('rotationReceipt',receipt),request:receipt})).data;assert.equal(r.response.status,200);assert.equal(JSON.parse(Buffer.from(r.response.body,'base64')).successor,successor);assert.equal((await call({op:'receipt',project:'proj_a',id:key})).data,null);
 const revoke=request(`/v2alpha1/admin/issuedApiKeys/${successor}:revoke`,Buffer.from('{}').toString('base64'));assert.equal((await call({op:'commit',intent:intent('revoke',revoke),request:revoke})).data.response.status,204);
 const rejected=intent('revoke',revoke);const rejectedResult=(await call({op:'commit',intent:rejected,request:revoke})).data;assert.equal(rejectedResult.response.status,409);assert.deepEqual((await call({op:'resolve',intent:rejected})).data,{state:'committed',status:409});
 const journalRequest=request('/v2alpha1/admin/issuedApiKeys',Buffer.from(JSON.stringify({name:'rollback-journal',actor_id:'actor',ttl:'3600s',request_id:randomUUID()})).toString('base64'));const journalIntent=intent('issue',journalRequest), journalBefore=(await call({op:'snapshot'})).data;await call({op:'injectJournal'});assert.equal((await call({op:'commit',intent:journalIntent,request:journalRequest})).status,400);assert.deepEqual((await call({op:'snapshot'})).data,journalBefore);assert.equal((await call({op:'resolve',intent:journalIntent})).data.state,'cancelled');
 const bad=intent('issue',issue);bad.requestHash='0'.repeat(64);assert.equal((await call({op:'commit',intent:bad,request:issue})).status,400);
 const expired=intent('issue',issue);expired.expiresAt=1;assert.equal((await call({op:'commit',intent:expired,request:issue})).status,400);assert.equal((await call({op:'resolve',intent:expired})).data.state,'cancelled');
 const failing=request('/v2alpha1/admin/issuedApiKeys',Buffer.from(JSON.stringify({name:'rollback',actor_id:'actor',ttl:'3600s',request_id:randomUUID()})).toString('base64'));const failIntent=intent('issue',failing), prior=(await call({op:'snapshot'})).data;await call({op:'inject'});assert.equal((await call({op:'commit',intent:failIntent,request:failing})).status,400);assert.deepEqual((await call({op:'snapshot'})).data,prior);assert.equal((await call({op:'resolve',intent:failIntent})).data.state,'cancelled');
 child.kill('SIGTERM');await once(child,'exit');child=start();
 for(let n=0;;n++){try{await call({op:'snapshot'});break;}catch{if(n>150||child.exitCode!==null)throw Error('local workerd restart failed');await delay(100);}}
 assert.deepEqual((await call({op:'resolve',intent:cancelled})).data,{state:'cancelled'});
 assert.deepEqual((await call({op:'commit',intent:i,request:issue})).data,{state:'committed',status:201});
 await call({op:'disableFence'});assert.equal((await call({op:'legacy',request:issue})).data.status,403);assert.equal((await call({op:'handle',request:issue})).data.status,403);assert.equal((await call({op:'receipt',project:'proj_a',id:key})).data,null);
 console.log('Local workerd lifecycle fence checks passed.');
} finally {child.kill('SIGTERM');await once(child,'exit').catch(()=>{});await rm(dir,{recursive:true,force:true});}
