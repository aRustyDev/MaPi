// Local-only relay for a trusted remote service binding. Never deploy.
import { readBoundedBody } from '../../../../worker/request-body.js';
function sameGate(expected, actual) {
  if (typeof expected !== 'string' || !/^[a-f0-9]{64}$/.test(expected) || typeof actual !== 'string' || !/^[a-f0-9]{64}$/.test(actual)) return false;
  let diff = 0;
  for (let i = 0; i < 64; i++) diff |= expected.charCodeAt(i) ^ actual.charCodeAt(i);
  return diff === 0;
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || request.method !== 'POST' || url.pathname !== '/qualification' || url.search) return new Response(null, { status: 404 });
    if (!sameGate(env.KETO_QUALIFICATION_GATE, request.headers.get('x-fixture-gate'))) return new Response(null, { status: 403 });
    try {
      const bytes = await readBoundedBody(request, 512);
      if (!bytes) return new Response(null, { status: 400 });
      const body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      if (!body || Array.isArray(body) || Object.keys(body).sort().join(',') !== 'args,method' || !Array.isArray(body.args)) return new Response(null, { status: 400 });
      let result;
      if (body.method === 'reset' && body.args.length === 0) result = await env.QUALIFICATION.reset();
      else if (body.method === 'seed' && body.args.length === 1 && ['opl', 'policy', 'cycle', 'budget100', 'budget101'].includes(body.args[0])) result = await env.QUALIFICATION.seed(body.args[0]);
      else if (body.method === 'grant' && body.args.length === 1 && typeof body.args[0] === 'boolean') result = await env.QUALIFICATION.grant(body.args[0]);
      else if (body.method === 'check' && body.args.length === 3 && body.args.slice(0, 2).every(x => ['alpha', 'bob', 'beta', 'gamma'].includes(x)) && ['normal', 'unknown', 'fault'].includes(body.args[2])) result = await env.QUALIFICATION.check(...body.args);
      else return new Response(null, { status: 400 });
      if (!['ok', 'allow', 'deny', 'unavailable'].includes(result)) return new Response(null, { status: 503 });
      return Response.json(result);
    } catch { return new Response(null, { status: 503 }); }
  },
};
