// Internal service only: forwards two fixed fixture actions to one scoped owner.
import { readBoundedText } from '../../../worker/request-body.js';
const encoder = new TextEncoder();
function authorized(env, request) {
  const a = encoder.encode(request.headers.get('authorization') ?? '');
  const b = encoder.encode(env.MAPI_C3_CONTROL_TOKEN ? `Bearer ${env.MAPI_C3_CONTROL_TOKEN}` : '');
  return typeof env.MAPI_C3_CONTROL_TOKEN === 'string' && env.MAPI_C3_CONTROL_TOKEN.length >= 32 && a.length === b.length && crypto.subtle.timingSafeEqual(a,b);
}
export default { async fetch(request, env) {
  if (!authorized(env,request) || request.method !== 'POST' || new URL(request.url).pathname !== '/fixture') return new Response(null,{status:404});
  try {
    const body = JSON.parse(await readBoundedText(request, 1024));
    if (!body || Object.keys(body).length !== 1 || !['seed-users','earlier-policy'].includes(body.action)) return new Response(null,{status:400});
    const origin = env.MAPI_C3_FIXTURE_ORIGIN;
    if (!/^https:\/\/(?:a|b)-[a-f0-9]{32}\.keto-admin\.invalid$/.test(origin ?? '')) return new Response(null,{status:404});
    const row = await env.PROJECT_REGISTRY.getByName('projects').resolve(origin);
    if (!row || row.state !== 'active' || row.project_id !== env.MAPI_C3_FIXTURE_PROJECT) return new Response(null,{status:404});
    const route = {origin:row.origin,projectId:row.project_id,objectName:row.object_name,generation:row.generation};
    const owner = env.NEXTGEN_APPLICATION.getByName(row.object_name);
    const result = body.action === 'seed-users' ? await owner.c3SeedUsers(env.MAPI_C3_FIXTURE_TOKEN,route) : await owner.c3EarlierPolicy(env.MAPI_C3_FIXTURE_TOKEN,route);
    return Response.json({ok:true, ...(body.action === 'seed-users' ? {members:result} : {})},{headers:{'cache-control':'no-store'}});
  } catch { return new Response(null,{status:503}); }
} };
