import { readBoundedText } from '../../../../worker/request-body.js';

const methods = new Set(['issue', 'rotate', 'revoke', 'audit', 'rotationReceipt']);
const ascii = new TextEncoder();

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const operation = url.pathname.slice(1);
    if (url.hostname !== '127.0.0.1' || request.method !== 'POST' || url.search || !methods.has(operation)) {
      return new Response(null, { status: 404 });
    }
    const gate = env.TALOS_FIXTURE_LOOPBACK_TOKEN;
    if (typeof gate !== 'string' || !/^[a-f0-9]{64}$/.test(gate)) return new Response(null, { status: 404 });
    const supplied = ascii.encode(request.headers.get('authorization') ?? '');
    const expected = ascii.encode(`Bearer ${gate}`);
    if (supplied.length !== expected.length ||
        !crypto.subtle.timingSafeEqual(supplied, expected)) return new Response(null, { status: 404 });
    let input;
    try { input = JSON.parse(await readBoundedText(request, 2048)); }
    catch { return new Response(null, { status: 400 }); }
    try {
      const result = await env.FIXTURE_KEYS[operation](input);
      const headers = { 'cache-control': 'no-store' };
      return result?.status === 204 ? new Response(null, { status: 204, headers }) :
        Response.json(result, { status: result.status, headers });
    } catch {
      return new Response(null, { status: 503 });
    }
  },
};
