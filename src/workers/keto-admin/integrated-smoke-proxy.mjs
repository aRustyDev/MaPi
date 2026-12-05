import c3 from './c3-smoke-proxy.mjs';
import race from './race-proxy.mjs';
import receipts from './receipt-smoke-proxy.mjs';

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname !== '127.0.0.1') return new Response(null, { status: 404 });
    if (url.pathname === '/integrated-storage' && request.method === 'POST' && !url.search) {
      return env.C3_CONTROL.fetch(new Request('https://integrated-control.invalid/integrated-storage', request),
        { redirect: 'manual', signal: request.signal });
    }
    if (url.pathname.startsWith('/race/')) return race.fetch(request, env);
    if (url.pathname === '/receipt-lifecycle') return receipts.fetch(request, { ...env, RECEIPT_CONTROL: env.C3_CONTROL });
    return c3.fetch(request, env);
  },
};
