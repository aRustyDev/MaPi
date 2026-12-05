import ordinary from './smoke-proxy.js';

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname !== '127.0.0.1') return new Response(null, { status: 404 });
    if (url.pathname === '/receipt-lifecycle' && request.method === 'POST') {
      return env.RECEIPT_CONTROL.fetch(new Request('https://receipt-control.invalid/receipt-lifecycle', request),
        { redirect: 'manual', signal: request.signal });
    }
    return ordinary.fetch(request, env);
  },
};
