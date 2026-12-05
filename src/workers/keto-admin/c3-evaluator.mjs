// Private service-binding proxy, enabled only for one synthetic project.
import { readBoundedText } from '../../../worker/request-body.js';
export async function c3Evaluate(request, env) {
  const url = new URL(request.url);
  if (url.hostname !== 'keto-evaluator.internal' || url.pathname !== '/check' || url.search || request.method !== 'POST') return new Response(null,{status:404});
  try {
    const body = JSON.parse(await readBoundedText(request.clone(), 70 * 1024));
    const origin = env.MAPI_C3_FAILURE_ORIGIN;
    const project = env.MAPI_C3_FAILURE_PROJECT;
    const enabled = env.MAPI_C3_FAILURE_ENABLED === '1' &&
      /^https:\/\/(?:a|b)-[a-f0-9]{32}\.keto-admin\.invalid$/.test(origin ?? '') &&
      /^proj_[A-Za-z0-9_-]{1,128}$/.test(project ?? '');
    if (enabled && body.binding?.project === project && body.binding?.route?.projectId === project &&
        body.binding?.route?.origin === origin && body.binding?.action === 'list') return new Response(null,{status:503});
    return await env.EVALUATOR.fetch(request);
  } catch { return new Response(null,{status:503}); }
}
export default { fetch: c3Evaluate };
