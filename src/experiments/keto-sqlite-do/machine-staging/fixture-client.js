// Loopback-only remote-binding proxy for synthetic tests. Never deploy.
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
    if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || request.method !== 'POST' || url.pathname !== '/fixture/grant' || url.search) return new Response(null, { status: 404 });
    if (!sameGate(env.KETO_FIXTURE_GATE, request.headers.get('x-fixture-gate'))) return new Response(null, { status: 403 });
    try {
      const bytes = await readBoundedBody(request, 256);
      if (!bytes) return new Response(null, { status: 400 });
      const body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      if (!body || Array.isArray(body) || Object.keys(body).sort().join(',') !== 'grant,index' || !Number.isSafeInteger(body.index) || typeof body.grant !== 'boolean') return new Response(null, { status: 400 });
      return new Response(null, { status: await env.FIXTURE_CONTROL.setGrant(body.index, body.grant) === 'ok' ? 204 : 503 });
    } catch { return new Response(null, { status: 503 }); }
  }
};
