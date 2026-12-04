const encoder = new TextEncoder();

async function authorized(request, secret) {
  if (!secret) return false;
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(secret));
  return crypto.subtle.verify('HMAC', key, signature, encoder.encode(request.headers.get('x-mapi-fixture-gate') || ''));
}

const escape = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

export default {
  async fetch(request, env) {
    if (!await authorized(request, env.FIXTURE_GATE)) return new Response(null, { status: 404 });
    const url = new URL(request.url);
    if (url.pathname === '/__fixture/init' && request.method === 'POST') {
      await env.FIXTURE.initialize(await request.json());
      return new Response(null, { status: 204 });
    }
    if (url.pathname === '/__fixture/counts') return Response.json(await env.FIXTURE.counts());
    if (url.pathname === '/__fixture/sessions' && request.method === 'POST') return Response.json(await env.FIXTURE.sessionStates(await request.json()));
    if (url.pathname === '/__fixture/instance') return Response.json(await env.FIXTURE.instance());
    if (url.pathname === '/__fixture/restart' && request.method === 'POST') {
      try { await env.FIXTURE.restart(); } catch {}
      return new Response(null, { status: 204 });
    }
    if (url.pathname.startsWith('/__admin/')) {
      url.pathname = url.pathname.slice('/__admin'.length);
      return env.ADMIN.fetch(new Request(url, request));
    }
    if (url.pathname === '/login' && url.searchParams.has('flow')) {
      const flowURL = new URL('/self-service/login/flows', url);
      flowURL.searchParams.set('id', url.searchParams.get('flow'));
      const response = await env.KRATOS.fetch(new Request(flowURL, { headers: { cookie: request.headers.get('cookie') || '' } }));
      if (!response.ok) return new Response('flow unavailable', { status: 502 });
      const flow = await response.json();
      const inputs = flow.ui.nodes.filter(node => node.type === 'input').map(({ attributes: a }) => {
        if (!a.name || a.type === 'submit') return '';
        return `<input name="${escape(a.name)}" type="${escape(a.type)}" value="${escape(a.value)}">`;
      }).join('');
      return new Response(`<form method="${escape(flow.ui.method)}" action="${escape(flow.ui.action)}">${inputs}<button name="method" value="password">Sign in</button></form>`, { headers: { 'content-type': 'text/html' } });
    }
    if (['/welcome', '/error', '/login'].includes(url.pathname)) return new Response('<html><body>Fixture</body></html>', { headers: { 'content-type': 'text/html' } });
    return env.KRATOS.fetch(request, { signal: AbortSignal.any([request.signal]) });
  },
};
