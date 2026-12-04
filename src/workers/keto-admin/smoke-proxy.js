const origins = { a: 'https://a.keto-admin.invalid', b: 'https://b.keto-admin.invalid' };

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/ready') return new Response(null, { status: 204 });
    if (request.method === 'POST' && url.pathname === '/control') {
      return env.CONTROL.fetch(new Request('https://control.invalid/', request), { redirect: 'manual', signal: request.signal });
    }
    const match = /^\/([ab])(\/.*)$/.exec(url.pathname);
    if (!match) return new Response(null, { status: 404 });
    const [, project, path] = match;
    const target = new URL(origins[project]);
    target.pathname = path;
    target.search = url.search;
    const forwarded = new Request(target, request);
    forwarded.headers.delete('host');
    return env.ADMIN.fetch(forwarded, { redirect: 'manual', signal: request.signal });
  },
};
