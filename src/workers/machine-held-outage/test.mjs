import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Miniflare,convertV4MiniflareOptions } from 'miniflare';
const code = await readFile('src/workers/machine-held-outage/worker.mjs', 'utf8');
const probed = `${code}
export class ProbedOutageState extends OutageState {
  #session = crypto.randomUUID();

  testSession() { return this.#session; }

  evictTestSession() { this.ctx.abort('Local outage eviction test'); }

  storageStatus() {
    const sql = this.ctx.storage.sql;
    return {
      tables: sql.exec("PRAGMA main.table_list('outage')").toArray().length,
      changes: sql.exec('SELECT total_changes() AS count').one().count,
    };
  }
}
`;
const caller=`export default {async fetch(r,e){const {op,input}=await r.json();try{const v=op==='arm'?await e.CONTROL.arm(input.project,input.kind):op==='clear'?await e.CONTROL.clear(input.project,input.receipt):op==='observe'?await e.CONTROL.observe(input.project,input.receipt):op==='verify'?await e.TALOS.verifyMachine(input):await e.KETO.decide(input);return Response.json(v);}catch{return new Response(null,{status:503});}}}`;
const backend=`import {WorkerEntrypoint} from 'cloudflare:workers';export class Talos extends WorkerEntrypoint{verifyMachine(){return {decision:'allow'};}checkMachineGeneration(){return {decision:'allow'};}} export class Keto extends WorkerEntrypoint{decide(){return 'allow';}}`;
let mf;
try{
 mf=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,telemetry:{enabled:false},workers:[
  {name:'caller',compatibilityDate:'2026-11-18',modules:[{type:'ESModule',path:'caller.js',contents:caller}],serviceBindings:{CONTROL:{name:'outage',entrypoint:'OutageControl'},TALOS:{name:'outage',entrypoint:'OutageTalos'},KETO:{name:'outage',entrypoint:'OutagePermission'}}},
  {name:'outage',compatibilityDate:'2026-11-18',modules:[{type:'ESModule',path:'outage.mjs',contents:probed}],bindings:{SYNTHETIC_PROJECTS:JSON.stringify(['p-a','p-b'])},durableObjects:{OUTAGES:{className:'ProbedOutageState',useSQLite:true}},serviceBindings:{TALOS_MACHINE:{name:'backend',entrypoint:'Talos'},KETO_PERMISSION:{name:'backend',entrypoint:'Keto'}}},
  {name:'backend',compatibilityDate:'2026-11-18',modules:[{type:'ESModule',path:'backend.mjs',contents:backend}]},
 ]}));
 const call=(op,input)=>mf.dispatchFetch('http://localhost/',{method:'POST',body:JSON.stringify({op,input})});
 const a={project:'p-a'},b={project:'p-b'};
 const namespace = await mf.getDurableObjectNamespace('OUTAGES', 'outage');
 const state = project => namespace.get(namespace.idFromName(project));
 const storage = async project => {
  const snapshot = await state(project).storageStatus();
  return { tables: snapshot.tables, changes: snapshot.changes };
 };
 assert.deepEqual(await storage(a.project), { tables: 0, changes: 0 });
 assert.equal((await call('verify',a)).status,200);
 assert.equal((await call('keto',{projectId:a.project})).status,200);
 assert.deepEqual(await storage(a.project), { tables: 0, changes: 0 });
 assert.equal((await call('arm',{project:'other',kind:'talos'})).status,503);
 const t=await (await call('arm',{...a,kind:'talos'})).json();
 assert.deepEqual(await (await call('observe',{...a,receipt:t.receipt})).json(),{hits:0});
 assert.equal((await call('verify',a)).status,503);
 assert.equal((await call('verify',b)).status,200);
 assert.deepEqual(await storage(b.project), { tables: 0, changes: 0 });
 const armedStorage = await storage(a.project);
 assert.equal(armedStorage.tables, 1);
 assert.equal((await call('keto',{projectId:a.project})).status,200);
 assert.deepEqual(await storage(a.project), armedStorage);
 assert.deepEqual(await (await call('observe',{...a,receipt:t.receipt})).json(),{hits:1});
 const previousSession = await state(a.project).testSession();
 await assert.rejects(() => state(a.project).evictTestSession());
 assert.notEqual(await state(a.project).testSession(), previousSession);
 assert.deepEqual(await (await call('observe',{...a,receipt:t.receipt})).json(),{hits:1});
 assert.equal((await call('verify',a)).status,503);
 assert.deepEqual(await (await call('observe',{...a,receipt:t.receipt})).json(),{hits:2});
 assert.equal((await call('observe',{...b,receipt:t.receipt})).status,503);
 assert.equal((await call('clear',{...a,receipt:crypto.randomUUID()})).status,503);
 assert.equal((await call('clear',{...a,receipt:t.receipt})).status,200);
 const clearedStorage = await storage(a.project);
 assert.equal((await call('verify',a)).status,200);
 assert.deepEqual(await storage(a.project), clearedStorage);
 const k=await (await call('arm',{...a,kind:'keto'})).json();
 assert.equal((await call('keto',{projectId:'p-a'})).status,503);assert.equal((await call('keto',{projectId:'p-b'})).status,200);
 assert.deepEqual(await (await call('observe',{...a,receipt:k.receipt})).json(),{hits:1});
 assert.equal((await call('clear',{...a,receipt:k.receipt})).status,200);
 assert.equal((await call('keto',{projectId:'p-a'})).status,200);
 await call('arm',{...a,kind:'talos'});
 await new Promise(resolve=>setTimeout(resolve,10100));
 const expiredStorage = await storage(a.project);
 assert.equal((await call('verify',a)).status,200);
 assert.deepEqual(await storage(a.project), expiredStorage);
 console.log('Scoped transient Talos and Keto binding failures passed.');
}finally{if(mf)await mf.dispose();}
