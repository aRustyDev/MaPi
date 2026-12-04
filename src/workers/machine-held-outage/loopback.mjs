// Protected local-only client; never deploy.
import { readBoundedText } from '../../../worker/request-body.js';
const enc=new TextEncoder();
export default {async fetch(request,env){
  const url=new URL(request.url), token=env.OUTAGE_LOOPBACK_TOKEN, supplied=request.headers.get('authorization')??'';
  if(url.hostname!=='127.0.0.1'||request.method!=='POST'||url.search||!['/arm','/observe','/clear'].includes(url.pathname)||typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return new Response(null,{status:404});
  const a=enc.encode(supplied),b=enc.encode(`Bearer ${token}`);if(a.length!==b.length||!crypto.subtle.timingSafeEqual(a,b))return new Response(null,{status:404});
  try{
    const rows=JSON.parse(env.OUTAGE_LOOPBACK_PROJECTS);
    if(!Array.isArray(rows)||rows.length!==2||rows.some(x=>typeof x!=='string'||!x||x.length>512)||rows[0]===rows[1])throw Error('Invalid scope');
    const input=JSON.parse(await readBoundedText(request,1024));
    if(!input||![0,1].includes(input.fixture))return new Response(null,{status:400});
    if(url.pathname==='/arm'&&Object.keys(input).sort().join(',')==='fixture,kind'&&['talos','keto'].includes(input.kind))return Response.json(await env.CONTROL.arm(rows[input.fixture],input.kind));
    if(['/observe','/clear'].includes(url.pathname)&&Object.keys(input).sort().join(',')==='fixture,receipt'&&typeof input.receipt==='string'&&/^[a-f0-9-]{36}$/.test(input.receipt))return Response.json(await env.CONTROL[url.pathname.slice(1)](rows[input.fixture],input.receipt));
    return new Response(null,{status:400});
  }catch{return new Response(null,{status:503});}
}};
