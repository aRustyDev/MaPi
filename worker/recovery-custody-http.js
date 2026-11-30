import { readJSON } from './recovery-bootstrap-http.js';

const methods = {
  putSecret: { args: 3, admin: true },
  advanceCustodyAudit: { args: 1, admin: true, request: true },
  verifyCustody: { args: 1, request: true },
  getSecret: { args: 1, request: true, returnsSecret: true },
  getWriterSecret: { args: 1, request: true, returnsSecret: true },
};
const id = /^[A-Za-z0-9_-]{1,128}$/;

function authorized(actual, expected) {
  if (typeof actual !== 'string' || typeof expected !== 'string' || !expected || actual.length !== expected.length) return false;
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}

function matchesRequest(value, request) {
  return value && typeof value === 'object' && !Array.isArray(value) && Object.keys(request).every(key => value[key] === request[key]);
}

export function custodyHTTPNamespace({ origin, clientId, clientSecret, controlToken, fetcher = fetch }) {
  let url;
  try { url = new URL(origin); } catch { throw Error('Invalid custody origin'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash ||
      typeof clientId !== 'string' || !clientId || typeof clientSecret !== 'string' || !clientSecret || typeof controlToken !== 'string' || !controlToken) throw Error('Invalid custody transport configuration');
  return {
    getByName(projectId) {
      if (typeof projectId !== 'string' || !id.test(projectId)) throw Error('Invalid custody project');
      return Object.fromEntries(Object.entries(methods).map(([method, spec]) => [method, async (...values) => {
        if (spec.admin && !authorized(values.shift(), controlToken)) throw Error('Custody request denied');
        if (method === 'putSecret' && values.shift() !== projectId) throw Error('Custody project mismatch');
        if (values.length !== spec.args || spec.request && (!values[0] || values[0].projectId !== projectId)) throw Error('Invalid custody request');
        try {
          const response = await fetcher(new URL(`/v1/recovery/custody/${method}`, url), {
            method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000),
            headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'cf-access-client-id': clientId, 'cf-access-client-secret': clientSecret },
            body: JSON.stringify({ projectId, args: values }),
          });
          if (response.status !== 200 || !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') || '') || response.headers.get('cache-control') !== 'no-store') throw Error('Custody request failed');
          const envelope = await readJSON(response.body);
          if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope) || Object.keys(envelope).length !== 1 || !Object.hasOwn(envelope, 'value')) throw Error('Invalid custody response');
          if (spec.returnsSecret && (!matchesRequest(envelope.value, values[0]) || typeof envelope.value.secret !== 'string')) throw Error('Invalid custody secret response');
          return envelope.value;
        } catch {
          throw Error('Custody authority unavailable or operation uncertain');
        }
      }]));
    },
  };
}

export async function handleCustodyRequest(request, env, ctx) {
  const url = new URL(request.url);
  const match = /^\/v1\/recovery\/custody\/([A-Za-z]+)$/.exec(url.pathname);
  const method = match?.[1], spec = method && Object.hasOwn(methods, method) ? methods[method] : undefined;
  const headers = { 'cache-control': 'no-store' };
  if (!spec || request.method !== 'POST' || url.search) return new Response(null, { status: 404, headers });
  const audience = env[`MAPI_CUSTODY_${method.toUpperCase()}_ACCESS_AUD`];
  if (!audience || ctx.access?.aud !== audience) return new Response(null, { status: 403, headers });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) return new Response(null, { status: 415, headers });
  try {
    const body = await readJSON(request.body);
    if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 2 || typeof body.projectId !== 'string' || !id.test(body.projectId) || !Array.isArray(body.args) || body.args.length !== spec.args || spec.request && (!body.args[0] || body.args[0].projectId !== body.projectId)) return new Response(null, { status: 400, headers });
    if (!env.RECOVERY_CLIENT_SECRET_AUTHORITY || !env.MAPI_SECRET_CONTROL_TOKEN) return new Response(null, { status: 503, headers });
    const vault = env.RECOVERY_CLIENT_SECRET_AUTHORITY.getByName('vault');
    const args = method === 'putSecret' ? [env.MAPI_SECRET_CONTROL_TOKEN, body.projectId, ...body.args] : spec.admin ? [env.MAPI_SECRET_CONTROL_TOKEN, ...body.args] : body.args;
    const value = await vault[method](...args);
    return Response.json({ value }, { headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}

export default { fetch: handleCustodyRequest };
