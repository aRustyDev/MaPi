import { timing } from './telemetry.mjs';

// Private browser-facing service binding. The local smoke proxy supplies the
// loopback HTTP endpoint; this Worker itself has no public route.
const escape = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

async function ingress(request, env) {
    const url = new URL(request.url);
    if (url.origin !== 'http://127.0.0.1:8788') return new Response(null, { status: 404 });
    if (url.pathname === '/login' && request.method === 'GET' && url.searchParams.has('flow')) {
      const flowURL = new URL('/self-service/login/flows', url);
      flowURL.searchParams.set('id', url.searchParams.get('flow'));
      const response = await env.KRATOS.fetch(new Request(flowURL, { headers: { cookie: request.headers.get('cookie') || '' } }));
      if (!response.ok) return new Response('flow unavailable', { status: 502 });
      const flow = await response.json();
      const action = new URL(flow.ui.action);
      if (action.origin !== url.origin || action.pathname !== '/self-service/login' || flow.ui.method.toUpperCase() !== 'POST') return new Response('invalid flow', { status: 502 });
      const inputs = flow.ui.nodes.filter(node => node.type === 'input').map(({ attributes: a }) => {
        if (!a.name || a.type === 'submit') return '';
        return `<input name="${escape(a.name)}" type="${escape(a.type)}" value="${escape(a.value)}">`;
      }).join('');
      return new Response(`<form method="post" action="${escape(action.href)}">${inputs}<button name="method" value="password">Sign in</button></form>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
    }
    if (request.method === 'GET' && ['/welcome', '/error', '/login'].includes(url.pathname)) return new Response('<html><body>Fixture</body></html>', { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
    const allowed = new Set(['GET /self-service/login/browser', 'GET /self-service/login/flows', 'POST /self-service/login', 'GET /sessions/whoami', 'GET /self-service/logout/browser', 'GET /self-service/logout']);
    if (!allowed.has(`${request.method} ${url.pathname}`)) return new Response(null, { status: 404 });
    return env.KRATOS.fetch(request, { signal: AbortSignal.any([request.signal]) });
}

export default {
  async fetch(request, env) {
    const observations = timing(env.KRATOS_TIMINGS === 'true', [1]);
    try {
      const response = await observations.measure(1, () => ingress(request, env));
      if (response.status >= 500) observations.fail(1); else if (response.status >= 400) observations.reject(1);
      return response;
    }
    finally { observations.flush(); }
  },
};
