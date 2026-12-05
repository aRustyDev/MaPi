import ordinary from './smoke-proxy.js';

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname !== '127.0.0.1') return new Response(null, { status: 404 });
    if (url.pathname === '/c3-fixture' && request.method === 'POST') {
      return env.C3_CONTROL.fetch(new Request('https://c3-control.invalid/fixture' + url.search, request),
        { redirect: 'manual', signal: request.signal });
    }
    return ordinary.fetch(request, env);
  },
};
