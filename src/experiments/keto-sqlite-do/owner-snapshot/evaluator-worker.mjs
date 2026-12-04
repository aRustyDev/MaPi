// Private service binding only. It has no route and no authorization storage.
import wasm from '../../../../.mapi/keto-sqlite-do/reactor.wasm';
import { evaluateSnapshot } from './keto-profile.mjs';
import { listPolicyDigest } from './keto-policy.mjs';
import { readBoundedBody } from '../../../../worker/request-body.js';
const enc=new TextEncoder();
export default {
  async fetch(request) {
    try {
      if(new URL(request.url).pathname !== '/check') return new Response(null,{status:404});
      if(request.method!=='POST')return new Response(null,{status:405});
      const bytes=await readBoundedBody(request,70*1024); if(bytes===null)throw Error('oversize');
      const text=new TextDecoder().decode(bytes);
      const body=JSON.parse(text);
      if(Object.keys(body).length!==3 || typeof body.nonce!=='string' || !/^[0-9a-f-]{36}$/.test(body.nonce) || !body.binding || typeof body.snapshot!=='string')throw Error('invalid request');
      const input=JSON.stringify({nonce:body.nonce,binding:body.binding,snapshot:body.snapshot});
      const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(input))).toHex();
      const p=JSON.parse(body.snapshot);
      if(p.principal!==body.binding.principal || JSON.stringify(p.route)!==JSON.stringify(body.binding.route) || p.route.projectId!==body.binding.project || body.binding.principalType!=='user' || !['create','delete','list'].includes(body.binding.action))throw Error('binding mismatch');
      const { action, policyDigest } = body.binding;
      // Existing C1 owners can keep serving while the evaluator is upgraded.
      // C2 owners require a matching pin in the response before replay.
      const pinnedList = action === 'list' && policyDigest !== undefined;
      if (action === 'list' && (p.policyDigest !== policyDigest ||
          (pinnedList ? policyDigest !== await listPolicyDigest() : p.adminRevision !== undefined))) {
        throw Error('list policy mismatch');
      }
      const allowed = evaluateSnapshot(wasm, body.snapshot, action);
      return Response.json(pinnedList ? {digest, allowed, policyDigest} : {digest, allowed});
    } catch {return new Response(null,{status:503});}
  }
};
