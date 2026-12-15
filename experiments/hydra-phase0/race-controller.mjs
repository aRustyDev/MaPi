// Orchestration-only prototype. Every dependency is a private, fixed-case
// adapter supplied by the embedding environment; no HTTP or credential handling.
const hex=/^[0-9a-f]{64}$/;
const id=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const exact=(a,b)=>a && b && a.caseDigest===b.caseDigest && a.hydraVersion===b.hydraVersion && a.kratosVersion===b.kratosVersion && a.bindingDigest===b.bindingDigest;
const valid=p=>p && ['caseDigest','bindingDigest','hydraVersion','kratosVersion'].every(k=>typeof p[k]==='string') && hex.test(p.caseDigest) && hex.test(p.bindingDigest) && id.test(p.hydraVersion) && id.test(p.kratosVersion);
const timeout=async (call, ms)=>{let timer;try{return await Promise.race([Promise.resolve().then(call),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('deadline')),ms);})]);}finally{clearTimeout(timer);}};

// This API cannot provision a case, select a grant or session, or expose a
// remote control endpoint. The embedding adapter must verify those bindings.
export async function runFixedRace(deps,pin,{stepMs=1500,totalMs=8000,intervalMs=100}={}) {
  if(!valid(pin) || !Number.isSafeInteger(stepMs) || stepMs<100 || stepMs>2000 || !Number.isSafeInteger(totalMs) || totalMs<stepMs || totalMs>10000 || !Number.isSafeInteger(intervalMs) || intervalMs<10 || intervalMs>500) return {status:'unavailable'};
  const required=['inspect','arm','refresh','holdState','revoke','observe','release','cleanupState','control'];
  if(!deps || required.some(k=>typeof deps[k]!=='function')) return {status:'unavailable'};
  const expected=Object.freeze({caseDigest:pin.caseDigest,bindingDigest:pin.bindingDigest,hydraVersion:pin.hydraVersion,kratosVersion:pin.kratosVersion});
  let firstPin=false, lastPin=false, refresh, failure=false, refreshPending=false;
  const end=Date.now()+totalMs;
  const call=async fn=>{const remaining=end-Date.now();if(remaining<=0)throw Error('deadline');const value=await timeout(()=>{if(Date.now()>=end)throw Error('deadline');return fn();},Math.min(stepMs,remaining));if(Date.now()>=end)throw Error('deadline');return value;};
  const poll=async(fn,want)=>{while(Date.now()<end){const value=await call(fn);if(value===want)return true;await new Promise(r=>setTimeout(r,intervalMs));}return false;};
  try {
    firstPin=exact(await call(deps.inspect),expected); if(!firstPin) throw Error('pin');
    if(!exact(await call(deps.inspect),expected)) throw Error('pin');
    if(await call(deps.arm)!=='armed') throw Error('arm');
    if(!exact(await call(deps.inspect),expected)) throw Error('pin');
    // A held refresh may outlive a step; still check the global deadline
    // immediately before invoking it and observe completion continuously.
    if(Date.now()>=end) throw Error('deadline');
    refreshPending=true;
    refresh=Promise.resolve().then(()=>{if(Date.now()>=end)throw Error('deadline');return deps.refresh();}).then(value=>{refreshPending=false;return {value};},()=>{refreshPending=false;return {failed:true};});
    if(!await poll(deps.holdState,'arrived') || !refreshPending) throw Error('hold');
    if(!exact(await call(deps.inspect),expected)) throw Error('pin');
    if(!refreshPending) throw Error('refresh completed');
    if(await call(()=>{if(!refreshPending)throw Error('refresh completed');return deps.revoke();})!=='revoked') throw Error('revoke');
    if(await call(deps.observe)!=='unauthenticated' || !refreshPending) throw Error('authority');
    if(!exact(await call(deps.inspect),expected)) throw Error('pin');
    if(!refreshPending) throw Error('refresh completed');
    if(await call(()=>{if(!refreshPending)throw Error('refresh completed');return deps.release();})!=='released') throw Error('release');
    const outcome=await call(()=>refresh);
    if(outcome.failed || outcome.value?.status!==400 || outcome.value?.error!=='invalid_grant' || outcome.value?.tokenFree!==true) throw Error('refresh');
    if(!await poll(deps.cleanupState,'pending')) throw Error('pending');
    if(!await poll(deps.cleanupState,'complete')) throw Error('cleanup');
    if(await call(deps.control)!=='active') throw Error('control');
  } catch {failure=true;}
  finally {
    // On any failure, leave an unreleased hold to expire closed. Never
    // release buffered tokens merely to clean up a failed orchestration.
    // Without an initial pin no mutation was admitted. A timed-out adapter
    // can still be running, so do not start another inspection alongside it.
    if (firstPin) {
      try {lastPin=exact(await call(deps.inspect),expected);} catch {}
    }
  }
  return {status:!failure && firstPin && lastPin ? 'ok':'unavailable'};
}
