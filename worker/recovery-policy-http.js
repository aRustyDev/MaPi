import { readJSON } from './recovery-bootstrap-http.js';

const methods = {
  registerOwner: { admin: true, args: 2 }, beginWriter: { admin: true, args: 3 },
  finishWriter: { admin: true, args: 2 }, freezeRecovery: { admin: true, args: 4 },
  releaseRecovery: { admin: true, args: 3 }, authorizeStore: { args: 1 },
  authorizeWriter: { args: 1 }, authorizeRevocation: { args: 1 },
  authorizeRecovery: { args: 1 }, authorizeRecoveryRevocation: { args: 1 },
};
const identity = /^[A-Za-z0-9_-]{1,128}$/;

function validArgs(values, spec) {
  if (values.length !== spec.args) return false;
  const projectId = spec.admin ? values[0] : values[0]?.projectId;
  return typeof projectId === 'string' && identity.test(projectId);
}

function authorized(actual, expected) {
  if (typeof actual !== 'string' || typeof expected !== 'string' || !expected || actual.length !== expected.length) return false;
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}

export function policyHTTPNamespace({ origin, clientId, clientSecret, controlToken, fetcher = fetch }) {
  let url;
  try { url = new URL(origin); } catch { throw Error('Invalid policy origin'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash ||
      typeof clientId !== 'string' || !clientId || typeof clientSecret !== 'string' || !clientSecret || typeof controlToken !== 'string' || !controlToken) throw Error('Invalid policy transport configuration');
  return { getByName(name) {
    if (name !== 'global') throw Error('Invalid policy identity');
    return Object.fromEntries(Object.entries(methods).map(([method, spec]) => [method, async (...values) => {
      if (spec.admin && !authorized(values.shift(), controlToken)) throw Error('Policy request denied');
      if (!validArgs(values, spec)) throw Error('Invalid policy request');
      try {
        const response = await fetcher(new URL(`/v1/recovery/policy/${method}`, url), {
          method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000),
          headers: { 'content-type': 'application/json', 'cf-access-client-id': clientId, 'cf-access-client-secret': clientSecret },
          body: JSON.stringify({ args: values }),
        });
        if (response.status !== 200 || !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') || '')) throw Error('Policy request failed');
        const envelope = await readJSON(response.body);
        if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope) || Object.keys(envelope).length !== 1 || !Object.hasOwn(envelope, 'value')) throw Error('Invalid policy response');
        if (!spec.admin && (!envelope.value || Object.keys(values[0]).some(key => envelope.value[key] !== values[0][key]))) throw Error('Policy response mismatch');
        return envelope.value;
      } catch {
        throw Error('Policy authority unavailable or operation uncertain');
      }
    }]));
  } };
}

export async function handlePolicyRequest(request, env, ctx) {
  const url = new URL(request.url);
  const match = /^\/v1\/recovery\/policy\/([A-Za-z]+)$/.exec(url.pathname);
  const method = match?.[1], spec = method && Object.hasOwn(methods, method) ? methods[method] : undefined;
  if (!spec || request.method !== 'POST' || url.search) return new Response(null, { status: 404 });
  const audience = env[`MAPI_POLICY_${method.toUpperCase()}_ACCESS_AUD`];
  if (!audience || ctx.access?.aud !== audience) return new Response(null, { status: 403 });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) return new Response(null, { status: 415 });
  try {
    const body = await readJSON(request.body);
    if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 1 || !Array.isArray(body.args) || !validArgs(body.args, spec)) return new Response(null, { status: 400 });
    if (!env.RECOVERY_SECRET_POLICY_OBJECT || !env.MAPI_SECRET_POLICY_CONTROL_TOKEN) return new Response(null, { status: 503 });
    const policy = env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global');
    const value = await policy[method](...(spec.admin ? [env.MAPI_SECRET_POLICY_CONTROL_TOKEN, ...body.args] : body.args));
    return Response.json({ value }, { headers: { 'cache-control': 'no-store' } });
  } catch {
    return new Response(null, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}

export default { fetch: handlePolicyRequest };
