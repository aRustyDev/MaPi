import assert from 'node:assert/strict';
import { runHydra } from '../experiments/hydra-phase0/runtime.mjs';
const originalInstantiate=WebAssembly.instantiate, originalGo=globalThis.Go, originalLog=console.log;
const events=[]; let scenario;
WebAssembly.instantiate=async()=>({exports:{mem:{buffer:new ArrayBuffer(65536)}}});
console.log=message=>events.push(JSON.parse(message));
globalThis.Go=class {
  _scheduledTimeouts=new Map(); _makeFuncWrapper(){return ()=>{};}
  async run(){
    const host=globalThis.mapiHydraRequests.get(this.env.MAPI_HYDRA_REQUEST);
    try {
      if(scenario==='target_denied') await host.dial('wrong.invalid','5432',1000);
      else if(scenario==='connect') await host.dial('db.invalid','5432',1000);
      else if(scenario==='read') await (await host.dial('db.invalid','5432',1000)).read(1000);
      else if(scenario==='write') await (await host.dial('db.invalid','5432',1000)).write(new Uint8Array([1]),1000);
      else host.response=JSON.stringify({status:200});
    } catch(error) { host.failure=String(error); }
  }
};
const marker='sensitive_marker_42';
const dial=()=>{
  if(scenario==='connect') throw Error(marker);
  return {opened:Promise.resolve(),close(){},readable:{getReader:()=>({read:()=>Promise.reject(Error(marker))})},writable:{getWriter:()=>({write:()=>Promise.reject(Error(marker))})}};
};
try {
  for(scenario of ['success','target_denied','connect','read','write']) {
    const options={module:{},dsn:`postgres://user:${marker}@db.invalid:5432/db`,issuer:'https://issuer.invalid',systemSecret:marker,dial,input:{path:`/${marker}?token=${marker}`,body:`grant_type=${marker}`}};
    try { await runHydra(options); if(scenario!=='success') throw Error('expected failure'); }
    catch(error) { if(scenario==='success') throw error; }
    const event=events.at(-1);
    assert.equal(event.path,'other'); assert.equal(event.grantType,null);
    assert.equal(event.transportFailure,scenario==='success'?null:scenario);
    assert.equal(event.completed,scenario==='success');
    assert(!JSON.stringify(event).includes(marker),'diagnostics exposed input or error text');
  }
  originalLog('Hydra diagnostics classify synthetic transport failures without logging input or error text.');
} finally { WebAssembly.instantiate=originalInstantiate; globalThis.Go=originalGo; console.log=originalLog; }
