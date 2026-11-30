import { readJSON } from './recovery-bootstrap-http.js';

const id = /^[A-Za-z0-9_-]{1,128}$/;
const signaturePattern = /^[A-Za-z0-9_-]{86}$/;
const maxBytes = 32768;
const specs = {
  bootstrap: { audience: 'MAPI_BOOTSTRAP_REGISTER_ACCESS_AUD', binding: 'RECOVERY_BOOTSTRAP_AUTHORITY', token: 'MAPI_BOOTSTRAP_AUTHORITY_CONTROL_TOKEN' },
  client: { audience: 'MAPI_CLIENT_SOURCE_REGISTER_ACCESS_AUD', binding: 'RECOVERY_BOOTSTRAP_SOURCE_AUTHORITY', token: 'MAPI_BOOTSTRAP_SOURCE_CONTROL_TOKEN' },
  replay: { audience: 'MAPI_REPLAY_SOURCE_REGISTER_ACCESS_AUD', binding: 'RECOVERY_BOOTSTRAP_SOURCE_AUTHORITY', token: 'MAPI_BOOTSTRAP_SOURCE_CONTROL_TOKEN' },
  rp: { audience: 'MAPI_RP_REGISTER_ACCESS_AUD', binding: 'RECOVERY_BOOTSTRAP_RP_AUTHORITY', token: 'MAPI_BOOTSTRAP_RP_CONTROL_TOKEN' },
};
const exact = (value, keys) => value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k));
const project = value => typeof value === 'string' && id.test(value);
async function bodyDigest(body) {
  const bytes = new TextEncoder().encode(JSON.stringify(body));
  if (bytes.byteLength > maxBytes) throw Error('Bootstrap administration body too large');
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), value => value.toString(16).padStart(2, '0')).join('');
}

function authorized(actual, expected) {
  if (typeof actual !== 'string' || typeof expected !== 'string' || !expected || actual.length !== expected.length) return false;
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}

export function bootstrapAdminHTTPNamespace({ origin, clientId, clientSecret, controlToken, role, action = 'register', fetcher = fetch }) {
  const spec = Object.hasOwn(specs, role) ? specs[role] : undefined;
  let url;
  try { url = new URL(origin); } catch { throw Error('Invalid bootstrap administration origin'); }
  if (!spec || (action !== 'register' && !(role === 'rp' && ['advance', 'status'].includes(action))) || url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash ||
      typeof clientId !== 'string' || !clientId || typeof clientSecret !== 'string' || !clientSecret || typeof controlToken !== 'string' || !controlToken) throw Error('Invalid bootstrap administration configuration');
  return { getByName(projectId) {
    if (!project(projectId)) throw Error('Invalid bootstrap project');
    const send = async (operation, body) => {
      try {
        const requestDigest = await bodyDigest(body);
        const response = await fetcher(new URL(`/v1/inventory/authority/${role}/${operation}`, url), {
          method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000),
          headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'cf-access-client-id': clientId, 'cf-access-client-secret': clientSecret },
          body: JSON.stringify(body),
        });
        if (response.status !== 200 || !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') || '') || response.headers.get('cache-control') !== 'no-store') throw Error('Bootstrap administration failed');
        const envelope = await readJSON(response.body);
        if (!exact(envelope, ['projectId', 'role', 'operation', 'requestDigest', 'value']) || envelope.projectId !== projectId || envelope.role !== role || envelope.operation !== operation || envelope.requestDigest !== requestDigest || !envelope.value || typeof envelope.value !== 'object' || Array.isArray(envelope.value)) throw Error('Invalid bootstrap administration response');
        if ((operation === 'advance' || operation === 'status') && (!exact(envelope.value, ['cursor', 'done']) || !Number.isSafeInteger(envelope.value.cursor) || envelope.value.cursor < 0 || envelope.value.cursor > 128 || typeof envelope.value.done !== 'boolean')) throw Error('Invalid RP audit checkpoint');
        return envelope.value;
      } catch { throw Error('Bootstrap administration unavailable or operation uncertain'); }
    };
    if (action === 'register') return { register: async (secret, evidence, signature) => {
      if (!authorized(secret, controlToken) || !evidence || evidence.projectId !== projectId || ((role === 'client' || role === 'replay') && evidence.kind !== role) || typeof signature !== 'string' || !signaturePattern.test(signature)) throw Error('Invalid bootstrap administration request');
      return send('register', { projectId, evidence, signature });
    } };
    return { [action === 'status' ? 'auditStatus' : 'advance']: async (secret, request) => {
      if (!authorized(secret, controlToken) || !request || request.projectId !== projectId) throw Error('Invalid bootstrap administration request');
      return send(action, { projectId, request });
    } };
  } };
}

export async function handleBootstrapAdmin(request, env, ctx) {
  const headers = { 'cache-control': 'no-store' };
  if (env.MAPI_LOCAL_TEST !== '1' || env.MAPI_RECOVERY_AUTHORITY_HTTP_STAGING_ENABLED !== '1') return new Response(null, { status: 404, headers });
  const url = new URL(request.url), match = /^\/v1\/inventory\/authority\/(bootstrap|client|replay|rp)\/(register|advance|status)$/.exec(url.pathname);
  if (!match || request.method !== 'POST' || url.search || (match[2] !== 'register' && match[1] !== 'rp')) return new Response(null, { status: 404, headers });
  const [, role, operation] = match, spec = specs[role];
  const audience = operation === 'advance' ? env.MAPI_RP_ADVANCE_ACCESS_AUD : operation === 'status' ? env.MAPI_RP_STATUS_ACCESS_AUD : env[spec.audience];
  if (!audience || ctx.access?.aud !== audience) return new Response(null, { status: 403, headers });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) return new Response(null, { status: 415, headers });
  try {
    const body = await readJSON(request.body, maxBytes);
    if (!exact(body, operation === 'register' ? ['projectId', 'evidence', 'signature'] : ['projectId', 'request']) || !project(body.projectId)) return new Response(null, { status: 400, headers });
    if (operation === 'register' && (!body.evidence || typeof body.evidence !== 'object' || Array.isArray(body.evidence) || body.evidence.projectId !== body.projectId || ((role === 'client' || role === 'replay') && body.evidence.kind !== role) || typeof body.signature !== 'string' || !signaturePattern.test(body.signature))) return new Response(null, { status: 400, headers });
    if (operation !== 'register' && (!body.request || typeof body.request !== 'object' || Array.isArray(body.request) || body.request.projectId !== body.projectId)) return new Response(null, { status: 400, headers });
    const namespace = env[spec.binding], token = env[spec.token];
    if (!namespace || typeof namespace.getByName !== 'function' || typeof token !== 'string' || !token) return new Response(null, { status: 503, headers });
    const requestDigest = await bodyDigest(body);
    const authority = namespace.getByName(role === 'client' || role === 'replay' ? JSON.stringify([body.projectId, role]) : body.projectId);
    const value = operation === 'register' ? await authority.register(token, body.evidence, body.signature) : operation === 'status' ? await authority.auditStatus(token, body.request) : await authority.advance(token, body.request);
    return Response.json({ projectId: body.projectId, role, operation, requestDigest, value }, { headers });
  } catch { return new Response(null, { status: 503, headers }); }
}

export default { fetch: handleBootstrapAdmin };
