import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { build } from 'esbuild';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { verifierObservation, verifierSnapshot } from './verifier-queue.mjs';
const binary=process.argv[2]; if (!binary) throw Error('usage: node verifier-queue.test.mjs <native-verifier>');
const server=createServer(); await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const port=server.address().port; await new Promise(resolve=>server.close(resolve));
const origin=`http://127.0.0.1:${port}`; let child, mf;
async function start(enabled) {
  child=spawn(binary,[],{env:{PATH:process.env.PATH,VERIFIER_ADDRESS:`127.0.0.1:${port}`,VERIFIER_TIMINGS:String(enabled)},stdio:'ignore'});
  for(let i=0;i<100;i++) { try {if((await fetch(origin+'/health')).ok)return;} catch {} await delay(25); }
  throw Error('native verifier failed to start');
}
async function stop(){ if(child && child.exitCode===null){ const exited=new Promise(resolve=>child.once('exit',resolve)); child.kill('SIGTERM'); await exited; } child=null; }
const post=(endpoint,body)=>fetch(origin+endpoint,{method:'POST',body:JSON.stringify(body)});
try {
 await start(true);
 const generated=await post('/generate',{password:'synthetic-password'}); assert.equal(generated.status,200); const hash=await generated.text(); assert.match(hash,/^\$argon2id\$/);
 const pending=Array.from({length:8},()=>post('/compare',{password:'synthetic-password',hash}));
 let live;
 for(let i=0;i<100;i++){ const response=await fetch(origin+'/telemetry'); live=verifierSnapshot(await response.json()); if(live?.pendingVerification>0)break; await delay(10); }
 assert(live?.pendingVerification>0); assert(live.pendingVerificationPeak>=live.pendingVerification);
 const results=await Promise.all(pending);
 for(const response of results){ assert.equal(response.status,204); const sample=verifierObservation(response.headers); assert.equal(sample.observed,1); assert(sample.wait_ms>=0); }
 const final=verifierSnapshot(await (await fetch(origin+'/telemetry')).json()); assert.equal(final.pendingVerification,0); assert(final.pendingVerificationPeak>0);
 // Issue two abortable calls with each batch. With one active slot and all
 // other calls observed waiting, at least one canceled caller is queued.
 // Check the live count again with a smaller batch, not a historical peak.
 const waitForPending=async count=>{
   for(let i=0;i<100;i++){
     const sample=verifierSnapshot(await (await fetch(origin+'/telemetry')).json());
     if(sample?.pendingVerification===count) return sample;
     await delay(5);
   }
   assert.fail('expected live verifier queue depth '+count);
 };
 for (const count of [8,4]) {
   const neighbors=Array.from({length:count},()=>post('/compare',{password:'synthetic-password',hash}));
   const aborter=new AbortController();
   const cancelled=Array.from({length:2},()=>fetch(origin+'/compare',{
     method:'POST',body:JSON.stringify({password:'synthetic-password',hash}),signal:aborter.signal,
   }));
   await waitForPending(count+1);
   aborter.abort();
   await Promise.all(cancelled.map(call=>assert.rejects(call,error=>error.name==='AbortError')));
   for(const response of await Promise.all(neighbors)) assert.equal(response.status,204);
   const drained=await waitForPending(0);
   assert.ok(drained.pendingVerificationPeak>=count+1);
   assert.equal((await post('/compare',{password:'synthetic-password',hash})).status,204);
 }
 const wrong=await post('/compare',{password:'synthetic-wrong',hash}); assert.equal(wrong.status,401); assert.equal(verifierObservation(wrong.headers).observed,1);
 assert.equal(verifierObservation(new Headers({'x-mapi-verifier-wait-ns':'synthetic-secret','x-mapi-verifier-peak':'2'})).observed,0);
 assert.equal(verifierSnapshot({pendingVerification:0,pendingVerificationPeak:0,secret:'synthetic-secret'}),null);
 const bundle=await build({entryPoints:[new URL('./verifier-queue-fixture.mjs',import.meta.url).pathname],bundle:true,write:false,format:'esm',platform:'browser',external:['cloudflare:workers']});
 mf=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,telemetry:{enabled:false},workers:[{name:'verifier-queue-fixture',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'fixture.mjs',contents:bundle.outputFiles[0].text}],bindings:{NATIVE_ORIGIN:origin,KRATOS_TIMINGS:'true'}}]}));
 const via=await mf.dispatchFetch('http://fixture/compare',{method:'POST',body:JSON.stringify({password:'synthetic-password',hash})}); assert.equal(via.status,204); assert.equal(via.headers.get('x-mapi-verifier-wait-ns'),null); assert.equal(via.headers.get('x-mapi-verifier-peak'),null);
 const denied=await mf.dispatchFetch('http://fixture/compare',{method:'POST',body:JSON.stringify({password:'synthetic-wrong',hash})}); assert.equal(denied.status,401); assert.equal(denied.headers.get('x-mapi-verifier-peak'),null);
 const snapshot=await mf.dispatchFetch('http://fixture/telemetry'); assert.equal(snapshot.status,200); assert((await snapshot.json()).pendingVerificationPeak>0);
 await mf.dispose(); mf=null; await stop();
 await start(false);
 assert.equal((await fetch(origin+'/telemetry')).status,404);
 const off=await post('/compare',{password:'synthetic-password',hash}); assert.equal(off.status,204); assert.equal(off.headers.get('x-mapi-verifier-wait-ns'),null); assert.equal(off.headers.get('x-mapi-verifier-peak'),null);
 mf=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,telemetry:{enabled:false},workers:[{name:'verifier-off-fixture',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'fixture.mjs',contents:bundle.outputFiles[0].text}],bindings:{NATIVE_ORIGIN:origin,KRATOS_TIMINGS:'false'}}]}));
 assert.equal((await mf.dispatchFetch('http://fixture/telemetry')).status,404);
 assert.equal((await mf.dispatchFetch('http://fixture/compare',{method:'POST',body:JSON.stringify({password:'synthetic-password',hash})})).status,204);
 console.log('PASS native single-slot Argon2 queue, private Worker observations, and off path');
} finally { await mf?.dispose(); await stop(); }
