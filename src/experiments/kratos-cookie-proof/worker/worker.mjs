import { WorkerEntrypoint } from 'cloudflare:workers';
import './wasm_exec.js';
import module from './cookie.wasm';
const requests=globalThis.mapiCookieRequests ??= new Map();
const text=v=>typeof v==='string' && v.length>0 && v.length<=512;
const fields=['projectId','orgId','database','origin','objectName','generation','schemaId','schemaVersion'];
const validScope=s=>s && ['projectId','orgId','database','origin','objectName','schemaId'].every(k=>text(s[k])) && ['generation','schemaVersion'].every(k=>Number.isSafeInteger(s[k]) && s[k]>0);
// Private callers must supply scope already resolved and authorized by MaPi.
// This service verifies only a cookie credential, not session/AAL state.
export class KratosCookieDigest extends WorkerEntrypoint {
  async verify(scope,cookie) {
    const e=this.env;
    if (e.KRATOS_COOKIE_PROFILE !== 'stage-nonpersistent-v1' || e.KRATOS_COOKIE_NAME !== 'ory_kratos_session' || !validScope(e.COOKIE_SCOPE)) return {status:'unavailable'};
    if (!validScope(scope) || !fields.every(k=>scope[k]===e.COOKIE_SCOPE[k])) return {status:'unavailable'};
    if (typeof cookie!=='string' || cookie.length===0 || cookie.length>8192) return {status:'invalid'};
    let keys;
    try { keys=JSON.parse(e.KRATOS_COOKIE_KEYS); } catch { return {status:'unavailable'}; }
    if (!Array.isArray(keys) || keys.length<1 || keys.length>8 || keys.some(k=>typeof k!=='string' || k.length<32 || k.length>1024)) return {status:'unavailable'};
    const id=crypto.randomUUID(); const host={cookie,keys}; requests.set(id,host);
    try {
      const go=new globalThis.Go(); go.env={MAPI_COOKIE_REQUEST:id};
      let code=0; go.exit=value=>{code=value;for(const timer of go._scheduledTimeouts.values())clearTimeout(timer);go._scheduledTimeouts.clear();};
      const instance=await WebAssembly.instantiate(module,go.importObject); await go.run(instance);
      if(code!==0) return {status:'unavailable'};
      return /^[0-9a-f]{64}$/.test(host.digest || '') ? {status:'verified',digest:host.digest} : {status:'invalid'};
    } catch { return {status:'unavailable'}; }
    finally { requests.delete(id); }
  }
}
export default { fetch() {return new Response(null,{status:404});} };
