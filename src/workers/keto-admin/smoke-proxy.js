export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/ready') return new Response(null, { status: 204 });
    if (request.method === 'POST' && url.pathname === '/control') {
      return env.CONTROL.fetch(new Request('https://control.invalid/', request), { redirect: 'manual', signal: request.signal });
    }
    const match = /^\/([a-f0-9]{32})\/([ab])(\/.*)$/.exec(url.pathname);
    if (!match) return new Response(null, { status: 404 });
    const [, run, project, path] = match;
    const target = new URL(`https://${project}-${run}.keto-admin.invalid`);
    target.pathname = path;
    target.search = url.search;
    const forwarded = new Request(target, request);
    forwarded.headers.delete('host');
    return env.ADMIN.fetch(forwarded, { redirect: 'manual', signal: request.signal });
  },
};
