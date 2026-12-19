import { readBoundedBody } from '../../../worker/request-body.js';
const origins = ['https://a.talos-admin.invalid','https://b.talos-admin.invalid'];
const prefix = '/v2alpha1/admin/issuedApiKeys';
const key = '[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}';
const actionRoute = new RegExp(`^${prefix}/${key}:(rotate|revoke|rotationReceipt)$`);
export function lifecyclePath(path) { return path === prefix || path.startsWith(prefix + '/'); }
function scope(raw) {
  try { const rows=JSON.parse(raw); return Array.isArray(rows) && rows.length===2 && rows.every(x=>typeof x==='string' && /^proj_[A-Za-z0-9_-]{1,120}$/.test(x)) && rows[0]!==rows[1] ? rows : null; } catch { return null; }
}
export async function scopedRoute(env, fixture) {
  const projects=scope(env.MAPI_TALOS_ADMIN_PROJECTS);
  if (!projects || ![0,1].includes(fixture)) throw Error('Scope unavailable');
  const origin=origins[fixture];
  const row=await env.PROJECT_REGISTRY.getByName('projects').resolveMachine(origin);
  if (!row || row.origin!==origin || row.project_id!==projects[fixture] || row.state!=='active' || typeof row.object_name!=='string' || !row.object_name || !Number.isSafeInteger(row.generation) || row.generation<1) throw Error('Route unavailable');
  return {projectId:row.project_id,origin,objectName:row.object_name,generation:row.generation};
}
// The observer receives only fixed labels, never request or owner data. It is
// best effort: an unavailable telemetry sink cannot change admission.
export async function handleLifecycle(request,env,ctx) {
  const start=Date.now(); let stage='validation';
  const finish=(response)=>{
    const outcome=response.status<400?'success':response.status>=500?'unavailable':'denied';
    const ms=Math.min(3600000,Math.max(0,Date.now()-start));
    try { const span=ctx?.tracing?.getActiveSpan(); span?.setAttribute('talos.admin.stage',stage); span?.setAttribute('talos.admin.outcome',outcome); span?.setAttribute('talos.admin.duration_ms',ms); } catch {}
    if (env.MAPI_TALOS_ADMIN_OBSERVE==='1') {
      try { console.log(JSON.stringify({event:'talos.admin.lifecycle',stage,outcome,duration_ms:ms})); } catch {}
    }
    return response;
  };
  const url=new URL(request.url), fixture=origins.indexOf(url.origin);
  const match=actionRoute.exec(url.pathname);
  const method = url.pathname===prefix || ['rotate','revoke'].includes(match?.[1]) ? 'POST' : 'GET';
  if (fixture<0 || (url.pathname!==prefix && !match) || url.search || request.method!==method) return finish(new Response(null,{status:404}));
  if (method==='POST' && request.headers.get('origin')!==url.origin) return finish(new Response(null,{status:403}));
  let bytes; try { bytes=await readBoundedBody(request,16384); } catch { return finish(new Response(null,{status:400})); }
  if (bytes===null) return finish(new Response(null,{status:413}));
  if (method==='GET' && bytes.length) return finish(new Response(null,{status:400}));
  try {
    stage='route';
    const route=await scopedRoute(env,fixture);
    stage='owner';
    const owner=env.NEXTGEN_APPLICATION.getByName(route.objectName);
    const result=await owner.talosLifecycle(route,{project:route.projectId,method,url:url.pathname,body:bytes.toBase64()},request.headers.get('cookie'),request.headers.get('x-zitadel-csrf'));
    if (!result || !Number.isInteger(result.status) || result.status<200 || result.status>599 || (result.body != null && typeof result.body!=='string')) throw Error('Invalid response');
    const headers=new Headers(result.headers ?? {}); headers.set('cache-control','no-store');
    return finish(new Response(result.status===204 || result.body == null ? null : Uint8Array.fromBase64(result.body),{status:result.status,headers}));
  } catch { return finish(new Response(null,{status:503,headers:{'cache-control':'no-store'}})); }
}
export async function control(env,fixture,token,principal,action,allowed) {
  const route=await scopedRoute(env,fixture);
  return env.NEXTGEN_APPLICATION.getByName(route.objectName).setTalosLifecycleGrant(route,token,principal,action,allowed);
}
export async function reconcile(env,fixture,token) {
  const route=await scopedRoute(env,fixture);
  return env.NEXTGEN_APPLICATION.getByName(route.objectName).reconcileTalosLifecycle(route,token);
}
