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
  try {for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){void reader.cancel().catch(()=>{});throw Error();}chunks.push(value);}}
  finally {reader.releaseLock();}
  const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
}

// Only flat string-valued JSON objects are valid here. Parse each JSON string
// independently so escaped spellings of the same key cannot hide duplicates.
function denial(text) {
  let i=0; const seen=new Set(), value=Object.create(null);
  const ws=()=>{while(/[\x20\t\r\n]/.test(text[i] || '\0')) i++;};
  const string=()=>{const start=i;if(text[i++]!=='"') throw Error();let escaped=false;
    while(i<text.length){const c=text[i++];if(!escaped && c==='"') return JSON.parse(text.slice(start,i));if(!escaped && c==='\\') escaped=true;else escaped=false;}throw Error();};
  ws();if(text[i++]!=='{') throw Error();ws();
  if(text[i]!=='}') for(;;){ws();const key=string();if(seen.has(key)) throw Error();seen.add(key);ws();if(text[i++]!==':') throw Error();ws();value[key]=string();ws();if(text[i]!==',') break;i++;}
  if(text[i++]!=='}') throw Error();ws();if(i!==text.length) throw Error();
  return value.error==='invalid_grant' && [...seen].every(k=>['error','error_description'].includes(k));
}
const jsonType=/^application\/json(?:\s*;\s*charset\s*=\s*(?:utf-8|"utf-8"))?\s*$/i;
const formType=/^application\/x-www-form-urlencoded(?:\s*;\s*charset\s*=\s*(?:utf-8|"utf-8"))?\s*$/i;
// Restrictive response allowlist: credentials, redirects, cookies and unknown
// headers all cause rejection, rather than being copied or silently ignored.
const responseHeaders=new Set(['content-type','cache-control','pragma','content-length','date','vary','x-content-type-options']);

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
      if(!formType.test(request.headers.get('content-type') || '')) return unavailable();
      const form=new URLSearchParams(await bounded(request.body,16384));
      if(form.getAll('grant_type').length!==1 || form.get('grant_type')!=='refresh_token' || form.getAll('refresh_token').length!==1 || !form.get('refresh_token')) return unavailable();
      const headers=new Headers({'content-type':'application/x-www-form-urlencoded'});
      if(request.headers.has('authorization')) headers.set('authorization',request.headers.get('authorization'));
      const rebuilt=new Request(url.href,{method:'POST',headers,body:form.toString(),redirect:'manual'});
      if(!equal(await e.CASE.current(),pin)) return unavailable();
      const response=await e.HYDRA.fetch(rebuilt);
      if(response.status!==400 || !jsonType.test(response.headers.get('content-type') || '') || [...response.headers.keys()].some(k=>!responseHeaders.has(k))) return unavailable();
      if(!denial(await bounded(response.body,4096))) return unavailable();
      if(!equal(await e.CASE.current(),pin) || await e.AUTH.authorize(proof,'refresh')!==true) return unavailable();
      return {status:400,error:'invalid_grant',tokenFree:true};
    } catch { return unavailable(); }
  }
}
export default {fetch(){return new Response(null,{status:404});}};
