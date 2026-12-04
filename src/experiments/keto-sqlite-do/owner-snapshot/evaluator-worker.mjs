// Private service binding only. It has no route and no authorization storage.
import wasm from '../../../../.mapi/keto-sqlite-do/reactor.wasm';
import { evaluateSnapshot } from './keto-profile.mjs';
const enc=new TextEncoder();
export default {
  async fetch(request) {
    try {
      if(request.method!=='POST')return new Response(null,{status:405});
      const text=await request.text(); if(enc.encode(text).length>70*1024)throw Error('oversize');
      const body=JSON.parse(text);
      if(Object.keys(body).length!==3 || typeof body.nonce!=='string' || !/^[0-9a-f-]{36}$/.test(body.nonce) || !body.binding || typeof body.snapshot!=='string')throw Error('invalid request');
      const input=JSON.stringify({nonce:body.nonce,binding:body.binding,snapshot:body.snapshot});
      const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(input))).toHex();
      const p=JSON.parse(body.snapshot);
      if(p.principal!==body.binding.principal || JSON.stringify(p.route)!==JSON.stringify(body.binding.route) || p.route.projectId!==body.binding.project || body.binding.principalType!=='user' || !['create','delete'].includes(body.binding.action))throw Error('binding mismatch');
      return Response.json({digest,allowed:evaluateSnapshot(wasm,body.snapshot)});
    } catch {return new Response(null,{status:503});}
  }
};
