import app, { NextgenApplication as BaseOwner, ProjectRegistry as BaseRegistry } from '../worker/app.js';
// Disposable proof Worker only; never bind these test controls to production.
export { HydraSessionAuthority } from '../worker/hydra-session-authority.js';
export class NextgenApplication extends BaseOwner { async cleanupProof() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); } }
export class ProjectRegistry extends BaseRegistry { async cleanupProof() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); } }
export default { async fetch(request,env) {
  const url=new URL(request.url);
  if(url.pathname !== '/_proof/cleanup' && url.pathname !== '/_proof/fence') return app.fetch(request,env);
  if(request.method!=='POST' || !env.PROOF_SECRET || request.headers.get('authorization')!==`Bearer ${env.PROOF_SECRET}`) return new Response(null,{status:404,headers:{'x-proof-ready':'1'}});
  try {
    if(url.pathname==='/_proof/cleanup') {
      const registry=env.PROJECT_REGISTRY.getByName('projects');
      const route=await registry.resolve(env.MAPI_APP_ORIGIN);
      if(route) await env.NEXTGEN_APPLICATION.getByName(route.object_name).cleanupProof();
      await registry.cleanupProof(); return Response.json({ok:true});
    }
    const body=await request.json();
    return Response.json(await env.HYDRA_ISSUER_WORKER.proofFence(body));
  } catch { return new Response(null,{status:503}); }
} };
