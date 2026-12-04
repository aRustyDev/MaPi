import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {runMachineAudit} from '../machine-held-app/run-machine-audit.mjs';
const server=createServer().listen(0,'127.0.0.1'); await once(server,'listening'); const port=server.address().port; await new Promise(r=>server.close(r));
const dir=await mkdtemp(resolve(tmpdir(),'talos-machine-evidence-'));
const child=spawn('node_modules/.bin/wrangler',['dev','--local','--config','src/workers/talos/machine-evidence-test.wrangler.jsonc','--ip','127.0.0.1','--port',String(port),'--inspector-port','0','--persist-to',dir],{stdio:['ignore','ignore','inherit'],env:{...process.env,XDG_CONFIG_HOME:dir}});
const url=`http://127.0.0.1:${port}`, token='b'.repeat(64);
const call=async body=>{const r=await fetch(url,{method:'POST',headers:{authorization:'Bearer local-harness-only'},body:JSON.stringify(body)});return {status:r.status,data:await r.json()};};
const request=(url,body)=>({project:'proj_a',method:'POST',url,body:Buffer.from(JSON.stringify(body)).toString('base64')});
const audit=id=>call({op:'audit',project:'proj_a',token,id});
try {
 for(let n=0;;n++){try{await call({op:'snapshot'});break;}catch{if(n>150||child.exitCode!==null)throw Error('local workerd failed');await delay(100);}}
 assert.equal((await fetch(url,{method:'POST',body:'{}'})).status,401);
 const i=(await call({op:'issue',request:request('/v2alpha1/admin/issuedApiKeys',{name:'synthetic',actor_id:'actor',ttl:'3600s',request_id:randomUUID()})})).data;
 assert.equal(i.status,201); const key=JSON.parse(Buffer.from(i.body,'base64')).issued_api_key.key_id;
 assert.deepEqual((await audit(key)).data,{issue:1,rotate:0,revoke:0});
 const rotated=(await call({op:'rotate',request:request(`/v2alpha1/admin/issuedApiKeys/${key}:rotate`,{})})).data;
 assert.equal(rotated.status,201); const successor=JSON.parse(Buffer.from(rotated.body,'base64')).issued_api_key.key_id;
 assert.deepEqual((await audit(key)).data,{issue:1,rotate:1,revoke:0});
 assert.equal((await call({op:'revoke',request:request(`/v2alpha1/admin/issuedApiKeys/${successor}:revoke`,{})})).data.status,204);
 assert.deepEqual((await audit(successor)).data,{issue:0,rotate:1,revoke:1});
 const before=(await call({op:'snapshot'})).data;
 assert.equal((await call({op:'audit',project:'proj_a',token:'bad',id:key})).status,400);
 assert.equal((await call({op:'audit',project:'proj_a',token:'b'.repeat(65),id:key})).status,400);
 assert.equal((await call({op:'audit',project:'proj_b',token,id:key})).status,400);
 assert.equal((await call({op:'audit',object:'proj_b',project:'proj_a',token,id:key})).status,400);
 assert.equal((await call({op:'adminAudit',project:'proj_a',token,id:key})).status,400);
 await call({op:'toggle',value:'0'}); assert.equal((await audit(key)).status,400); await call({op:'toggle',value:'1'});
 for(let n=0;n<3;n++) assert.deepEqual((await audit(key)).data,{issue:1,rotate:1,revoke:0});
 assert.deepEqual((await call({op:'snapshot'})).data,before);
 const relay = async (operation, input, gate = 'a'.repeat(64)) => {
  const reply = await fetch(`${url}/${operation}`, {method:'POST', headers:{authorization:`Bearer ${gate}`}, body:JSON.stringify(input)});
  const body = await reply.text();
  return {status:reply.status, body:body ? JSON.parse(body) : undefined};
 };
 assert.equal((await relay('audit',{fixture:0,keyId:key},token)).status,404);
 assert.deepEqual((await relay('audit',{fixture:0,keyId:key})).body,{status:200,counts:{issue:1,rotate:1,revoke:0}});
 const events = [];
 assert.deepEqual(await runMachineAudit(relay, async e => events.push(e)), {auditCounts:{issue:1,rotate:1,revoke:1},redactedIssueReplays:1,rejectedAuditReads:2,retired:true});
 assert.equal(events.at(-1).event,'retirement-confirmed');
 const interrupted = [];
 await assert.rejects(runMachineAudit(async (op, input) => {
  const result = await relay(op, input);
  if (op==='rotate') { assert.equal(result.status,201); throw Error('synthetic lost rotation reply'); }
  return result;
 }, async e => interrupted.push(e)), /synthetic lost rotation reply/);
 assert.equal(interrupted.at(-1).event,'retirement-confirmed');
 const recovered = interrupted.find(entry=>entry.event==='rotated').successor;
 assert.deepEqual((await relay('audit',{fixture:0,keyId:recovered})).body,{status:200,counts:{issue:0,rotate:1,revoke:1}});
 let droppedSuccessor;
 const failedReceiptEvents = [];
 await assert.rejects(runMachineAudit(async (op, input) => {
  if (op==='rotationReceipt') return {status:404};
  const result = await relay(op, input);
  if (op==='rotate') { droppedSuccessor = result.body.keyId; throw Error('synthetic lost rotation reply'); }
  return result;
 }, async e => failedReceiptEvents.push(e)), /cleanup incomplete/);
 assert.ok(failedReceiptEvents.every(entry=>entry.event!=='retirement-confirmed'));
 assert.equal((await relay('revoke',{fixture:0,keyId:droppedSuccessor})).status,204);
 let journalSuccessor;
 await assert.rejects(runMachineAudit(relay, async e => {
  if (e.event==='rotated') { journalSuccessor=e.successor; throw Error('synthetic journal failure'); }
 }), /synthetic journal failure/);
 assert.deepEqual((await relay('audit',{fixture:0,keyId:journalSuccessor})).body,{status:200,counts:{issue:0,rotate:1,revoke:1}});
 console.log('Local machine evidence and private key control lifecycle checks passed.');
} finally {
 if (child.exitCode === null && child.signalCode === null) { const exited = once(child,'exit'); child.kill('SIGTERM'); await exited.catch(()=>{}); }
 await rm(dir,{recursive:true,force:true});
}
