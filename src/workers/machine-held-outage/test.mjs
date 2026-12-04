import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Miniflare,convertV4MiniflareOptions } from 'miniflare';
const code=await readFile('src/workers/machine-held-outage/worker.mjs','utf8');
const caller=`export default {async fetch(r,e){const {op,input}=await r.json();try{const v=op==='arm'?await e.CONTROL.arm(input.project,input.kind):op==='clear'?await e.CONTROL.clear(input.project,input.receipt):op==='observe'?await e.CONTROL.observe(input.project,input.receipt):op==='verify'?await e.TALOS.verifyMachine(input):await e.KETO.decide(input);return Response.json(v);}catch{return new Response(null,{status:503});}}}`;
const backend=`import {WorkerEntrypoint} from 'cloudflare:workers';export class Talos extends WorkerEntrypoint{verifyMachine(){return {decision:'allow'};}checkMachineGeneration(){return {decision:'allow'};}} export class Keto extends WorkerEntrypoint{decide(){return 'allow';}}`;
let mf;
try{
 mf=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,telemetry:{enabled:false},workers:[
  {name:'caller',compatibilityDate:'2026-11-18',modules:[{type:'ESModule',path:'caller.js',contents:caller}],serviceBindings:{CONTROL:{name:'outage',entrypoint:'OutageControl'},TALOS:{name:'outage',entrypoint:'OutageTalos'},KETO:{name:'outage',entrypoint:'OutagePermission'}}},
  {name:'outage',compatibilityDate:'2026-11-18',modules:[{type:'ESModule',path:'outage.mjs',contents:code}],bindings:{SYNTHETIC_PROJECTS:JSON.stringify(['p-a','p-b'])},durableObjects:{OUTAGES:{className:'OutageState',useSQLite:true}},serviceBindings:{TALOS_MACHINE:{name:'backend',entrypoint:'Talos'},KETO_PERMISSION:{name:'backend',entrypoint:'Keto'}}},
  {name:'backend',compatibilityDate:'2026-11-18',modules:[{type:'ESModule',path:'backend.mjs',contents:backend}]},
 ]}));
 const call=(op,input)=>mf.dispatchFetch('http://localhost/',{method:'POST',body:JSON.stringify({op,input})});
 const a={project:'p-a'},b={project:'p-b'};
 assert.equal((await call('verify',a)).status,200);
 assert.equal((await call('arm',{project:'other',kind:'talos'})).status,503);
 const t=await (await call('arm',{...a,kind:'talos'})).json();
 assert.deepEqual(await (await call('observe',{...a,receipt:t.receipt})).json(),{hits:0});
 assert.equal((await call('verify',a)).status,503);assert.equal((await call('verify',b)).status,200);
 assert.deepEqual(await (await call('observe',{...a,receipt:t.receipt})).json(),{hits:1});
 assert.equal((await call('observe',{...b,receipt:t.receipt})).status,503);
 assert.equal((await call('clear',{...a,receipt:crypto.randomUUID()})).status,503);
 assert.equal((await call('clear',{...a,receipt:t.receipt})).status,200);
 const k=await (await call('arm',{...a,kind:'keto'})).json();
 assert.equal((await call('keto',{projectId:'p-a'})).status,503);assert.equal((await call('keto',{projectId:'p-b'})).status,200);
 assert.deepEqual(await (await call('observe',{...a,receipt:k.receipt})).json(),{hits:1});
 assert.equal((await call('clear',{...a,receipt:k.receipt})).status,200);
 assert.equal((await call('keto',{projectId:'p-a'})).status,200);
 await call('arm',{...a,kind:'talos'});
 await new Promise(resolve=>setTimeout(resolve,10100));
 assert.equal((await call('verify',a)).status,200);
 console.log('Scoped transient Talos and Keto binding failures passed.');
}finally{if(mf)await mf.dispose();}
