import { WorkerEntrypoint } from 'cloudflare:workers';
const hex=/^[0-9a-f]{64}$/;
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const fields=['caseDigest','bindingDigest','hydraVersion','kratosVersion'];
const valid=p=>p && fields.every(k=>typeof p[k]==='string') && hex.test(p.caseDigest) && hex.test(p.bindingDigest) && uuid.test(p.hydraVersion) && uuid.test(p.kratosVersion);
const equal=(a,b)=>valid(a) && valid(b) && fields.every(k=>a[k]===b[k]);
const unavailable=()=>({status:'unavailable'});
async function bounded(stream,limit) {
  if(!stream) return '';
  const reader=stream.getReader(), chunks=[]; let total=0;
  try {for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit)throw Error();chunks.push(value);}}
  finally {await reader.cancel().catch(()=>{});}
  const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
}

// The caller cannot select a grant, token, URL or session. AUTH, CASE, INPUT
// and HYDRA are private trusted bindings; no deployment is supplied here.
export class FixedRefreshDenial extends WorkerEntrypoint {
  async refresh(proof) {
    const e=this.env, pin=e.RACE_PIN;
    if(e.RACE_MODE!=='synthetic' || !valid(pin) || typeof proof!=='string' || !/^[0-9a-f]{64}$/.test(proof)) return unavailable();
    try {
      const origin=new URL(e.HYDRA_ORIGIN);
      if(origin.protocol!=='https:' || origin.origin!==e.HYDRA_ORIGIN || origin.username || origin.password) return unavailable();
      if(await e.AUTH.authorize(proof,'refresh')!==true || !equal(await e.CASE.current(),pin)) return unavailable();
      const request=await e.INPUT.current();
      if(!(request instanceof Request) || request.method!=='POST') return unavailable();
      const url=new URL(request.url);
      if(url.origin!==origin.origin || url.pathname!=='/oauth2/token' || url.search || url.hash) return unavailable();
      const form=new URLSearchParams(await bounded(request.clone().body,16384));
      if(form.getAll('grant_type').length!==1 || form.get('grant_type')!=='refresh_token' || form.getAll('refresh_token').length!==1 || !form.get('refresh_token')) return unavailable();
      const response=await e.HYDRA.fetch(request);
      if(response.status!==400) return unavailable();
      const value=JSON.parse(await bounded(response.body,4096));
      if(!value || typeof value!=='object' || Array.isArray(value) || value.error!=='invalid_grant' || Object.keys(value).some(k=>!['error','error_description','error_hint'].includes(k)) || Object.values(value).some(v=>typeof v!=='string')) return unavailable();
      if(!equal(await e.CASE.current(),pin) || await e.AUTH.authorize(proof,'refresh')!==true) return unavailable();
      return {status:400,error:'invalid_grant',tokenFree:true};
    } catch { return unavailable(); }
  }
}
export default {fetch(){return new Response(null,{status:404});}};
