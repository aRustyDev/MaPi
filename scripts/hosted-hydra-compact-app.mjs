import app, { NextgenApplication, ProjectRegistry, HydraSessionAuthority } from './hosted-hydra-isolation-app.mjs';
export { NextgenApplication, ProjectRegistry, HydraSessionAuthority };
// Fixture-only classifications omit exception text and request data.
function category(error){const s=String(error).toLowerCase();if(s.includes('not implemented')||s.includes('not a function')||s.includes('no such method'))return 'rpc_method';if(s.includes('binding'))return 'binding';if(s.includes('timeout')||s.includes('deadline'))return 'timeout';if(s.includes('overload')||s.includes('limit'))return 'capacity';if(s.includes('internal'))return 'internal';return 'other';}
export default {async fetch(request,env){
  if(new URL(request.url).pathname!=='/_proof/build'){
    try{return await app.fetch(request,env)}catch(error){return Response.json({fixtureFailure:category(error)},{status:500});}
  }
  if(request.method!=='POST'||!env.PROOF_SECRET||request.headers.get('authorization')!==`Bearer ${env.PROOF_SECRET}`)return new Response(null,{status:404});
  try{return Response.json(await env.HYDRA_ISSUER_WORKER.proofBuild())}catch(error){return Response.json({fixtureFailure:category(error),deploymentStage:env.MAPI_PROOF_DEPLOYMENT_STAGE==='engine_bound'?'engine_bound':'initial',bindingPresent:!!env.HYDRA_ISSUER_WORKER,methodPresent:typeof env.HYDRA_ISSUER_WORKER?.proofBuild==='function'},{status:503})}
}};
