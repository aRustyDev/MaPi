const path = '/v1/inventory/bootstrap/verify';
const keys = ['version', 'nonce', 'projectId', 'snapshotDigest', 'replayThrough', 'clients', 'replays'];
const sourceKeys = ['version', 'nonce', 'projectId', 'snapshotDigest', 'clients', 'replays', 'replayThrough', 'holdId', 'clientEvidence', 'custodyEvidence', 'replayEvidence', 'rpEvidence'];
const limit = 16384;

export async function readJSON(stream, maxBytes = limit) {
  if (!stream) throw Error('Missing authority body');
  const reader = stream.getReader();
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) throw Error('Authority body too large');
      chunks.push(value);
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
}

function validRequest(value) {
  return value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key)) &&
    value.version === 1 && typeof value.nonce === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value.nonce) &&
    typeof value.projectId === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value.projectId) &&
    typeof value.snapshotDigest === 'string' && /^[a-f0-9]{64}$/.test(value.snapshotDigest) &&
    [value.replayThrough, value.clients, value.replays].every(n => Number.isSafeInteger(n) && n >= 0);
}

function validSourceRequest(value) {
  const ids = ['nonce', 'projectId', 'holdId'];
  const digests = ['snapshotDigest', 'clientEvidence', 'custodyEvidence', 'replayEvidence', 'rpEvidence'];
  return value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === sourceKeys.length && sourceKeys.every(key => Object.hasOwn(value, key)) &&
    value.version === 1 && ids.every(key => typeof value[key] === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value[key])) &&
    digests.every(key => typeof value[key] === 'string' && /^[a-f0-9]{64}$/.test(value[key])) &&
    [value.replayThrough, value.clients, value.replays].every(n => Number.isSafeInteger(n) && n >= 0);
}

export function bootstrapHTTPAuthority({ origin, clientId, clientSecret, fetcher = fetch }) {
  let url;
  try { url = new URL(origin); } catch { throw Error('Invalid authority origin'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash ||
      typeof clientId !== 'string' || !clientId || typeof clientSecret !== 'string' || !clientSecret) {
    throw Error('Invalid authority configuration');
  }
  return {
    async verifyBootstrap(request) {
      if (!validRequest(request)) throw Error('Invalid authority request');
      let response;
      try {
        response = await fetcher(new URL(path, url), {
          method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000),
          headers: { 'content-type': 'application/json', 'cf-access-client-id': clientId, 'cf-access-client-secret': clientSecret },
          body: JSON.stringify(request),
        });
        if (response.status !== 200 || !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') || '')) throw Error('Authority request failed');
        const proof = await readJSON(response.body);
        if (!proof || typeof proof !== 'object' || Array.isArray(proof) || keys.some(key => proof[key] !== request[key])) throw Error('Authority response mismatch');
        return proof;
      } catch {
        throw Error('Bootstrap authority unavailable or invalid');
      }
    },
  };
}

export function bootstrapSourceHTTPAuthority({ origin, clientId, clientSecret, kind, fetcher = fetch }) {
  if (!['client', 'replay'].includes(kind)) throw Error('Invalid authority kind');
  let url;
  try { url = new URL(origin); } catch { throw Error('Invalid authority origin'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash ||
      typeof clientId !== 'string' || !clientId || typeof clientSecret !== 'string' || !clientSecret) throw Error('Invalid authority configuration');
  const verify = async request => {
    if (!validSourceRequest(request)) throw Error('Invalid authority request');
    try {
      const response = await fetcher(new URL(`/v1/inventory/source/${kind}/verify`, url), {
        method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000),
        headers: { 'content-type': 'application/json', 'cf-access-client-id': clientId, 'cf-access-client-secret': clientSecret },
        body: JSON.stringify(request),
      });
      if (response.status !== 200 || !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') || '')) throw Error('Authority request failed');
      const proof = await readJSON(response.body);
      if (!proof || typeof proof !== 'object' || Array.isArray(proof) || sourceKeys.some(key => proof[key] !== request[key])) throw Error('Authority response mismatch');
      return proof;
    } catch {
      throw Error('Bootstrap source unavailable or invalid');
    }
  };
  return kind === 'client' ? { verifyClientInventory: verify } : { verifyReplayHistory: verify };
}

export async function handleBootstrapSourceVerification(request, env, ctx) {
  const url = new URL(request.url);
  const kind = url.pathname === '/v1/inventory/source/client/verify' ? 'client' : url.pathname === '/v1/inventory/source/replay/verify' ? 'replay' : null;
  if (!kind || request.method !== 'POST' || url.search) return new Response(null, { status: 404 });
  const audience = kind === 'client' ? env.MAPI_CLIENT_SOURCE_ACCESS_AUD : env.MAPI_REPLAY_SOURCE_ACCESS_AUD;
  if (!audience || ctx.access?.aud !== audience) return new Response(null, { status: 403 });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) return new Response(null, { status: 415 });
  try {
    const challenge = await readJSON(request.body);
    if (!validSourceRequest(challenge)) return new Response(null, { status: 400 });
    const authority = env.RECOVERY_BOOTSTRAP_SOURCE_AUTHORITY;
    if (!authority) return new Response(null, { status: 503 });
    const source = authority.getByName(JSON.stringify([challenge.projectId, kind]));
    const proof = kind === 'client' ? await source.verifyClientInventory(challenge) : await source.verifyReplayHistory(challenge);
    return Response.json(proof, { headers: { 'cache-control': 'no-store' } });
  } catch {
    return new Response(null, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}

export async function handleBootstrapVerification(request, env, ctx) {
  if (!env.MAPI_BOOTSTRAP_ACCESS_AUD || ctx.access?.aud !== env.MAPI_BOOTSTRAP_ACCESS_AUD) return new Response(null, { status: 403 });
  const url = new URL(request.url);
  if (request.method !== 'POST' || url.pathname !== path || url.search) return new Response(null, { status: 404 });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) return new Response(null, { status: 415 });
  try {
    const challenge = await readJSON(request.body);
    if (!validRequest(challenge)) return new Response(null, { status: 400 });
    const authority = env.RECOVERY_BOOTSTRAP_AUTHORITY;
    if (!authority) return new Response(null, { status: 503 });
    const proof = await authority.getByName(challenge.projectId).verifyBootstrap(challenge);
    return Response.json(proof, { headers: { 'cache-control': 'no-store' } });
  } catch {
    return new Response(null, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}

export default {
  fetch(request, env, ctx) {
    if (new URL(request.url).pathname.startsWith('/v1/inventory/source/')) return handleBootstrapSourceVerification(request, env, ctx);
    return handleBootstrapVerification(request, env, ctx);
  },
};
