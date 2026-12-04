import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createServer } from 'node:http';
import { observedSession } from './capacity-diagnostics.mjs';
test('real local unavailable response emits only fixed labels',async()=>{
 const server=createServer((_req,res)=>{res.writeHead(503,{'x-private':'synthetic-secret'});res.end('synthetic-secret');});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try {const rows=[];const signal=new AbortController().signal;const result=await observedSession(async()=>(await fetch(`http://127.0.0.1:${server.address().port}/synthetic-secret`)).status,signal,row=>rows.push(row));assert.deepEqual(result,{status:'unavailable'});assert.deepEqual(rows,[{phase:'session',status:'unavailable'}]);assert(!JSON.stringify(rows).includes('synthetic-secret'));} finally {await new Promise(resolve=>server.close(resolve));}
});
