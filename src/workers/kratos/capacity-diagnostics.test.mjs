import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createServer } from 'node:http';
import { observedSession } from './capacity-diagnostics.mjs';
test('real local unavailable response emits only fixed labels',async()=>{
 const server=createServer((_req,res)=>{res.writeHead(503,{'x-private':'synthetic-secret'});res.end('synthetic-secret');});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try {const rows=[];const signal=new AbortController().signal;const result=await observedSession(async()=>(await fetch(`http://127.0.0.1:${server.address().port}/synthetic-secret`)).status,signal,row=>rows.push(row));assert.deepEqual(result,{status:'unavailable'});assert.deepEqual(rows,[{phase:'session',status:'unavailable'}]);assert(!JSON.stringify(rows).includes('synthetic-secret'));} finally {await new Promise(resolve=>server.close(resolve));}
});

test('aborted successful response records a single aborted diagnostic',async()=>{const controller=new AbortController(); const rows=[];const result=await observedSession(async()=>{controller.abort();return 200;},controller.signal,row=>rows.push(row));assert.deepEqual(result,{status:'active'});assert.deepEqual(rows,[{phase:'session',status:'aborted'}]);});
test('asynchronously rejected sinks cannot affect traffic',async()=>{const result=await observedSession(async()=>503,new AbortController().signal,async()=>{throw Error('synthetic-secret');});assert.deepEqual(result,{status:'unavailable'});await new Promise(resolve=>setTimeout(resolve,0));});
test('invalid diagnostic sink is rejected before browser startup',async()=>{const {createCapacityTraffic}=await import('./capacity-traffic.mjs');await assert.rejects(createCapacityTraffic({onDiagnostic:'invalid'}),{message:'Private capacity traffic failed'});});
