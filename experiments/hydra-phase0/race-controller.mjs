// Orchestration-only prototype. Every dependency is a private, fixed-case
// adapter supplied by the embedding environment; no HTTP or credential handling.
const hex=/^[0-9a-f]{64}$/;
const id=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const exact=(a,b)=>a && b && a.caseDigest===b.caseDigest && a.hydraVersion===b.hydraVersion && a.kratosVersion===b.kratosVersion && a.bindingDigest===b.bindingDigest;
const valid=p=>p && hex.test(p.caseDigest||'') && hex.test(p.bindingDigest||'') && id.test(p.hydraVersion||'') && id.test(p.kratosVersion||'');
const timeout=async (call, ms)=>{let timer;try{return await Promise.race([Promise.resolve().then(call),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('deadline')),ms);})]);}finally{clearTimeout(timer);}};

// This API cannot provision a case, select a grant or session, or expose a
// remote control endpoint. The embedding adapter must verify those bindings.
export async function runFixedRace(deps,pin,{stepMs=1500,totalMs=8000,intervalMs=100}={}) {
  if(!valid(pin) || !Number.isSafeInteger(stepMs) || stepMs<100 || stepMs>2000 || !Number.isSafeInteger(totalMs) || totalMs<stepMs || totalMs>10000 || !Number.isSafeInteger(intervalMs) || intervalMs<10 || intervalMs>500) return {status:'unavailable'};
  const required=['inspect','arm','refresh','holdState','revoke','observe','release','cleanupState','control'];
  if(!deps || required.some(k=>typeof deps[k]!=='function')) return {status:'unavailable'};
  let firstPin=false, lastPin=false, refresh, failure=false;
  const end=Date.now()+totalMs;
  const call=fn=>timeout(fn,Math.max(1,Math.min(stepMs,end-Date.now())));
  const poll=async(fn,want)=>{while(Date.now()<end){const value=await call(fn);if(value===want)return true;await new Promise(r=>setTimeout(r,intervalMs));}return false;};
  try {
    firstPin=exact(await call(deps.inspect),pin); if(!firstPin) throw Error('pin');
    if(!exact(await call(deps.inspect),pin)) throw Error('pin');
    if(await call(deps.arm)!=='armed') throw Error('arm');
    // Convert rejection immediately so a held request cannot become unhandled.
    refresh=Promise.resolve().then(deps.refresh).then(value=>({value}),()=>({failed:true}));
    if(!await poll(deps.holdState,'arrived')) throw Error('hold');
    if(!exact(await call(deps.inspect),pin)) throw Error('pin');
    if(await call(deps.revoke)!=='revoked') throw Error('revoke');
    if(await call(deps.observe)!=='unauthenticated') throw Error('authority');
    if(!exact(await call(deps.inspect),pin)) throw Error('pin');
    if(await call(deps.release)!=='released') throw Error('release');
    const outcome=await call(()=>refresh);
    if(outcome.failed || outcome.value?.status!==400 || outcome.value?.error!=='invalid_grant' || outcome.value?.tokenFree!==true) throw Error('refresh');
    if(!await poll(deps.cleanupState,'pending')) throw Error('pending');
    if(!await poll(deps.cleanupState,'complete')) throw Error('cleanup');
    if(await call(deps.control)!=='active') throw Error('control');
  } catch {failure=true;}
  finally {
    // On any failure, leave an unreleased hold to expire closed. Never
    // release buffered tokens merely to clean up a failed orchestration.
    try {lastPin=exact(await timeout(deps.inspect,stepMs),pin);} catch {}
  }
  return {status:!failure && firstPin && lastPin ? 'ok':'unavailable'};
}
