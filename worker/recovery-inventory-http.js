import { readJSON } from './recovery-bootstrap-http.js';

const methods = {
  initialize: 0, status: 0, bootstrap: 3, migrateLegacy: [0, 1],
  recordClient: [5, 6], confirmClient: 3, pendingClient: 1, claimClient: 1, resolveClient: 1,
  claimReplay: 5, settleReplay: 1, replayStatus: 1, resolveReplay: 1,
  seal: 2, release: 2, client: 3, page: [3, 4],
};
const projectPattern = /^[A-Za-z0-9_-]{1,128}$/;
const maxBytes = 512 * 1024;

function validProject(value) {
  return typeof value === 'string' && projectPattern.test(value);
}

function validCount(count, expected) {
  return Array.isArray(expected) ? count >= expected[0] && count <= expected[1] : count === expected;
}

function authorized(actual, expected) {
  if (typeof actual !== 'string' || typeof expected !== 'string' || !expected || actual.length !== expected.length) return false;
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}

export function inventoryHTTPNamespace({ origin, clientId, clientSecret, controlToken, fetcher = fetch }) {
  let url;
  try { url = new URL(origin); } catch { throw Error('Invalid inventory origin'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash ||
      typeof clientId !== 'string' || !clientId || typeof clientSecret !== 'string' || !clientSecret || typeof controlToken !== 'string' || !controlToken) throw Error('Invalid inventory transport configuration');
  return {
    getByName(projectId) {
      if (!validProject(projectId)) throw Error('Invalid inventory project');
      return Object.fromEntries(Object.entries(methods).map(([method, count]) => [method, async (secret, project, ...args) => {
        if (!authorized(secret, controlToken) || project !== projectId || !validCount(args.length, count)) throw Error('Invalid inventory request');
        try {
          const response = await fetcher(new URL(`/v1/recovery/inventory/${method}`, url), {
            method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000),
            headers: { 'content-type': 'application/json', 'cf-access-client-id': clientId, 'cf-access-client-secret': clientSecret },
            body: JSON.stringify({ projectId, args }),
          });
          if (response.status !== 200 || !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') || '')) throw Error('Inventory request failed');
          const envelope = await readJSON(response.body, maxBytes);
          if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope) || Object.keys(envelope).length !== 1 || !Object.hasOwn(envelope, 'value')) throw Error('Invalid inventory response');
          return envelope.value;
        } catch {
          throw Error('Inventory authority unavailable or operation uncertain');
        }
      }]));
    },
  };
}

export async function handleInventoryRequest(request, env, ctx) {
  const url = new URL(request.url);
  const match = /^\/v1\/recovery\/inventory\/([A-Za-z]+)$/.exec(url.pathname);
  const method = match?.[1];
  if (!method || !Object.hasOwn(methods, method) || request.method !== 'POST' || url.search) return new Response(null, { status: 404 });
  const audience = env[`MAPI_INVENTORY_${method.toUpperCase()}_ACCESS_AUD`];
  if (!audience || ctx.access?.aud !== audience) return new Response(null, { status: 403 });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) return new Response(null, { status: 415 });
  try {
    const body = await readJSON(request.body, maxBytes);
    if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 2 || !validProject(body.projectId) || !Array.isArray(body.args) || !validCount(body.args.length, methods[method])) return new Response(null, { status: 400 });
    if (!env.RECOVERY_CREDENTIAL_INVENTORY || !env.MAPI_INVENTORY_CONTROL_TOKEN) return new Response(null, { status: 503 });
    const inventory = env.RECOVERY_CREDENTIAL_INVENTORY.getByName(body.projectId);
    const value = await inventory[method](env.MAPI_INVENTORY_CONTROL_TOKEN, body.projectId, ...body.args);
    return Response.json({ value }, { headers: { 'cache-control': 'no-store' } });
  } catch {
    return new Response(null, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}

export default { fetch: handleInventoryRequest };
