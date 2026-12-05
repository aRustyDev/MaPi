import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm, copyFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import ingress from './ingress.mjs';

const seen=[]; const originalLog=console.log; console.log = line => seen.push(String(line));
const tmp=await mkdtemp(join(tmpdir(),'kratos-timing-test-'));
const originalInstantiate=WebAssembly.instantiate; const originalGo=globalThis.Go;
try {
  const request = new Request('http://127.0.0.1:8788/sessions/whoami?secret=synthetic-private', {headers:{cookie:'synthetic-private'}});
  const env = {KRATOS: { fetch: async () => new Response('synthetic-private', {status:503}) }};
  await ingress.fetch(request, env);
  assert.equal(seen.length,0);
  await ingress.fetch(request,{...env,KRATOS_TIMINGS:'true'});
  assert.equal(JSON.parse(seen[0]).boundary,1);
  assert.equal(JSON.parse(seen[0]).failed,1);
  const raw=await readFile(new URL('../../experiments/kratos-workers-poc/runtime.mjs',import.meta.url),'utf8');
  await writeFile(join(tmp,'runtime.mjs'),raw.replace("import packedMemory from './kratos.memory.txt';", `const packedMemory = '${gzipSync(Buffer.alloc(16)).toString('base64')}';`));
  await writeFile(join(tmp,'runtime-memory.mjs'),await readFile(new URL('../../experiments/kratos-workers-poc/runtime-memory.mjs',import.meta.url)));
  await copyFile(new URL('./telemetry.mjs',import.meta.url),join(tmp,'telemetry.mjs'));
  const { invokeKratos } = await import(`file://${tmp}/runtime.mjs`);
  WebAssembly.instantiate=async()=>({exports:{mem:{buffer:new ArrayBuffer(1024)}}});
  globalThis.Go=class {
    constructor(){this.importObject={};this._scheduledTimeouts=new Map();}
    async run(){
      const host=globalThis.mapiKratosRequests.get(this.env.MAPI_KRATOS_REQUEST);
      if (host.observeSQL) { host.observeSQL(12, false); host.observeSQL(3, true); host.observeSQL('synthetic-private', true); }
      assert.equal(await host.verify('synthetic-private','synthetic-private'),false);
      try { await host.generatePassword('synthetic-private'); } catch {}
      const sock=await host.dial('postgres.invalid','5432',1000);
      await sock.write(new Uint8Array([1]),1000); await sock.read(1000); sock.close();
      host.response=JSON.stringify({status:200,body:'synthetic-private'});
    }
  };
  const dial=()=>({opened:Promise.resolve(),readable:new ReadableStream({start(c){c.enqueue(new Uint8Array([1]));c.close();}}),writable:new WritableStream(),close(){}});
  const verifier={async fetch(url){return new Response(null,{status:url.endsWith('/compare')?401:503});}};
  await invokeKratos({module:{},input:{},dsn:'postgres://synthetic-private@postgres.invalid/db',publicURL:'synthetic-private',uiURL:'synthetic-private',schema:'synthetic-private',secret:'synthetic-private',dial,verifier,telemetry:true});
  const countBeforeDisabled = seen.length;
  await invokeKratos({module:{},input:{},dsn:'postgres://synthetic-private@postgres.invalid/db',publicURL:'synthetic-private',uiURL:'synthetic-private',schema:'synthetic-private',secret:'synthetic-private',dial,verifier,telemetry:false});
  assert.equal(seen.length,countBeforeDisabled);
  const records=seen.map(JSON.parse); const byId=Object.fromEntries(records.map(x=>[x.boundary,x]));
  for (const id of [3,4,5,6,7,8,10,12]) assert.equal(byId[id].observed,1,`boundary ${id}`);
  for (const id of [9,11]) { assert.equal(byId[id].observed,0,`unavailable ${id}`); assert.equal(byId[id].supported,0); }
  assert.equal(byId[10].count,2); assert.equal(byId[10].failed,1); assert.equal(byId[10].duration_ms,15);
  assert.equal(byId[4].rejected,1); assert.equal(byId[5].failed,1);
  for (const record of records) {
    assert.deepEqual(Object.keys(record).sort(),['boundary','count','duration_ms','event','failed','observed','rejected','supported']);
    for (const [k,v] of Object.entries(record)) if (k !== 'event') assert(Number.isFinite(v));
  }
  assert(!seen.join('').includes('synthetic-private'));
} finally {
  WebAssembly.instantiate=originalInstantiate; globalThis.Go=originalGo; console.log=originalLog;
  await rm(tmp,{recursive:true,force:true});
}
console.log('PASS opt-in redacted ingress and runtime timings');
