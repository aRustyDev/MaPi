import { readBoundedBody } from '../../../worker/request-body.js';
import { TalosProject } from './runtime.mjs';
export { TalosMachine } from './machine.mjs';
export { TalosProject };
const encoder = new TextEncoder();
const routes = new Set(['/v2alpha1/admin/issuedApiKeys', '/v2alpha1/admin/apiKeys:verify']);

export default {
  async fetch(request, env) {
    if (!env.PROJECT_A_TOKEN || !env.PROJECT_B_TOKEN || !env.TALOS_HMAC) {
      return new Response('Missing staging configuration', { status: 503 });
    }
    const authorization = request.headers.get('authorization') || '';
    const matches = async (token) => {
      const key = await crypto.subtle.importKey('raw', encoder.encode(token), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const actual = await crypto.subtle.sign('HMAC', key, encoder.encode(authorization));
      const expected = await crypto.subtle.sign('HMAC', key, encoder.encode(`Bearer ${token}`));
      return crypto.subtle.timingSafeEqual(actual, expected);
    };
    const [a, b] = await Promise.all([matches(env.PROJECT_A_TOKEN), matches(env.PROJECT_B_TOKEN)]);
    if (a === b) return new Response('Unauthorized', { status: 401 });
    const url = new URL(request.url);
    const object = env.PROJECTS.getByName(a ? 'synthetic-a' : 'synthetic-b');
    const inventory = request.method === 'GET' && (url.pathname === '/v2alpha1/admin/issuedApiKeys' || /^\/v2alpha1\/admin\/issuedApiKeys\/[a-f0-9-]+$/.test(url.pathname));
    if (!inventory && (request.method !== 'POST' || (!routes.has(url.pathname) && !/^\/v2alpha1\/admin\/issuedApiKeys\/[a-f0-9-]+:(rotate|revoke)$/.test(url.pathname)))) return new Response('Not found', { status: 404 });
    if (Number(request.headers.get('content-length') || 0) > 16384) return new Response('Request too large', { status: 413 });
    // Bound streamed input before allocating or forwarding an entire request.
    const bytes = await readBoundedBody(request, 16384);
    if (bytes === null) return new Response('Request too large', { status: 413 });
    const result = await object.handle({ project: (a ? 'synthetic-a' : 'synthetic-b'), method: request.method, url: inventory ? url.pathname + url.search : url.pathname, body: bytes.toBase64() });
    return new Response(result.status === 204 ? null : Uint8Array.fromBase64(result.body), { status: result.status, headers: result.headers ?? {} });
  },
};
