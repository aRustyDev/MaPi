// Loopback-only fixture: never bind this test wrapper to a deployed Worker.
import core from '../../experiments/keto-sqlite-do/owner-snapshot/evaluator-worker.mjs';
let armed=null, seen=false, release;
export default {
  async fetch(req,env) {
    if (env.MAPI_SYNTHETIC_HELD_TEST !== '1') return new Response(null,{status:404});
    const url=new URL(req.url);
    if (url.pathname==='/arm' && req.method==='POST') {const x=await req.json();armed=x.principal;seen=false;return new Response(null,{status:204});}
    if (url.pathname==='/state' && req.method==='GET') return Response.json({seen});
    if (url.pathname==='/release' && req.method==='POST') {if(release)release();return new Response(null,{status:204});}
    const x=await req.clone().json();
    if (armed && x.binding?.principal===armed) {
      armed=null;
      const result=await core.fetch(req,env);
      seen=true;
      await Promise.race([new Promise(resolve=>release=resolve),new Promise(resolve=>setTimeout(resolve,60000))]);
      release=null;
      return result;
    }
    return core.fetch(req,env);
  }
};
