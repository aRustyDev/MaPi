import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

async function port(){const server=createServer().listen(0,'127.0.0.1');await once(server,'listening');const value=server.address().port;await new Promise(done=>server.close(done));return value;}
const dir=await mkdtemp(resolve(tmpdir(),'mapi-trace-receiver-test-')),address=await port(),inspector=await port(),config=resolve(dir,'wrangler.json');
await writeFile(config,JSON.stringify({name:'mapi-trace-receiver-local',main:resolve('scripts/hosted-authority-trace-receiver.mjs'),compatibility_date:'2026-11-25',workers_dev:false,durable_objects:{bindings:[{name:'TRACE_RECEIVER',class_name:'TraceReceiver'}]},migrations:[{tag:'v1',new_sqlite_classes:['TraceReceiver']}],vars:{RECEIVER_TOKEN:'test-token',CUSTODY_MARKER:'synthetic-custody-secret',AUTH_MARKER:'synthetic-auth',ACCESS_MARKER:'synthetic-access',QUERY_MARKER:'synthetic-query'}}));
const server=spawn(process.execPath,[resolve('node_modules/wrangler/bin/wrangler.js'),'dev','--local','--config',config,'--ip','127.0.0.1','--port',String(address),'--inspector-port',String(inspector),'--persist-to',dir],{stdio:['ignore','ignore','inherit'],env:{...process.env,WRANGLER_LOG_PATH:resolve(dir,'wrangler.log'),WRANGLER_SEND_METRICS:'false'}});
const root=`http://127.0.0.1:${address}`,headers={authorization:'Bearer test-token','content-type':'application/json'};
try{
 let ready=false;for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('local workerd exited');try{const r=await fetch(`${root}/status`,{headers,signal:AbortSignal.timeout(1000)});if(r.ok){ready=true;break;}}catch{}await new Promise(done=>setTimeout(done,100));}assert(ready,'receiver unavailable');
 const payload=marker=>({resourceSpans:[{scopeSpans:[{spans:[{traceId:'a'.repeat(32),spanId:'c'.repeat(16),name:'mapi-custody-probe',endTimeUnixNano:String(BigInt(Date.now()-1000)*1000000n),attributes:[{key:'test',value:{stringValue:marker}}]}]}]}]});
 let result=await fetch(`${root}/v1/traces`,{method:'POST',headers,body:JSON.stringify(payload('safe'))});assert.equal(result.status,200);
 let status=await(await fetch(`${root}/status`,{headers})).json();assert.equal(status.spans,1);assert.equal(status.custody,1);assert.equal(status.named,1);assert.equal(status.secret_hit,0);
 result=await fetch(`${root}/v1/traces`,{method:'POST',headers,body:JSON.stringify(payload('synthetic-custody-secret synthetic-auth synthetic-access synthetic-query'))});assert.equal(result.status,200);
 status=await(await fetch(`${root}/status`,{headers})).json();assert.equal(status.spans,2);assert.equal(status.custody,2);assert.equal(status.secret_hit,1);assert.equal(status.auth_hit,1);assert.equal(status.access_hit,1);assert.equal(status.query_hit,1);
 result=await fetch(`${root}/v1/traces`,{method:'POST',headers:{...headers,'content-encoding':'gzip'},body:gzipSync(JSON.stringify(payload('safe')))});assert.equal(result.status,200,'gzip trace ingestion');
 status=await(await fetch(`${root}/status`,{headers})).json();assert.equal(status.named,3);
 let coverage=await(await fetch(`${root}/coverage`,{method:'POST',headers,body:JSON.stringify([{name:'mapi-custody-probe',traceId:'a'.repeat(32),spanId:'c'.repeat(16)},{name:'mapi-custody-read',traceId:'a'.repeat(32),spanId:'c'.repeat(16)},{name:'mapi-custody-probe',traceId:'a'.repeat(32),spanId:'d'.repeat(16)},{name:'mapi-custody-probe',traceId:'b'.repeat(32),spanId:'c'.repeat(16)}])})).json();assert.deepEqual(coverage.map(x=>[x.tracePresent,x.spanPresent,x.named]),[[3,true,true],[3,true,false],[3,false,false],[0,false,false]]);
 const multiple=await fetch(`${root}/coverage`,{method:'POST',headers,body:JSON.stringify(Array.from({length:17},()=>({name:'mapi-custody-probe',traceId:'a'.repeat(32),spanId:'c'.repeat(16)})))});assert.equal(multiple.status,200);assert.equal((await multiple.json()).length,17);
 const snapshot=await(await fetch(`${root}/snapshot`,{method:'POST',headers,body:JSON.stringify([{name:'mapi-custody-probe',traceId:'a'.repeat(32),spanId:'c'.repeat(16)}])})).json();assert.equal(snapshot.status.spans,3);assert.equal(snapshot.status.secret_hit,1);assert.equal(snapshot.coverage[0].named,true);assert.equal(snapshot.coverage[0].deliveryBatch,1);assert(snapshot.coverage[0].deliveryLagMs>=0&&snapshot.coverage[0].deliveryLagMs<10000);
 const malformed={resourceSpans:[{scopeSpans:[{spans:[{traceId:'d'.repeat(32),spanId:'e'.repeat(16),name:'mapi-custody-store'},null]}]}]};result=await fetch(`${root}/v1/traces`,{method:'POST',headers,body:JSON.stringify(malformed)});assert.equal(result.status,400);const rejected=await(await fetch(`${root}/snapshot`,{method:'POST',headers,body:JSON.stringify([{name:'mapi-custody-store',traceId:'d'.repeat(32),spanId:'e'.repeat(16)}])})).json();assert.equal(rejected.coverage[0].spanPresent,false);assert.equal(rejected.status.spans,3);
 result=await fetch(`${root}/v1/traces`,{method:'POST',headers:{...headers,'content-encoding':'gzip'},body:'invalid gzip'});assert.equal(result.status,400);
 status=await(await fetch(`${root}/status`,{headers})).json();assert.equal(status.invalid,2);assert.equal(status.last_error,'parse');assert.equal(status.encoding,'gzip');
 result=await fetch(`${root}/v1/traces`,{method:'POST',headers:{...headers,'content-encoding':'br'},body:'unsupported'});assert.equal(result.status,415);
 result=await fetch(`${root}/v1/traces`,{method:'POST',body:'unauthorized'});assert.equal(result.status,403);
 status=await(await fetch(`${root}/status`,{headers})).json();assert.equal(status.denied,1);assert.equal(status.named,3);
 assert.equal((await fetch(`${root}/status`)).status,403);console.log('Trace receiver detects a custody span and a synthetic secret marker.');
}finally{if(server.exitCode===null&&server.signalCode===null){const stopped=once(server,'exit');server.kill('SIGTERM');await stopped;}await rm(dir,{recursive:true,force:true});}
