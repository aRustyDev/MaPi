// Local test Worker only. Never deploy this caller: it accepts fixture inputs
// and invokes private services without an operator authentication boundary.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const issuer = request.headers.get('x-fixture-issuer');
    if (url.origin !== 'https://issuer-a.example' || request.method !== 'POST' || url.search ||
        !/^https:\/\/issuer-a\.example\/oauth\/[A-Za-z0-9_-]+$/.test(issuer ?? '')) return new Response(null, { status: 404 });
    if (url.pathname === '/fixture/authority') {
      const identity = await request.json();
      return Response.json({ status: await env.AUTHORITY.verify(identity) });
    }
    if (url.pathname !== '/fixture/token') return new Response(null, { status: 404 });
    const headers = new Headers({ 'content-type': request.headers.get('content-type') ?? '', authorization: request.headers.get('authorization') ?? '' });
    const tokenRequest = new Request('https://issuer-a.example/oauth2/token', { method: 'POST', headers, body: await request.text() });
    return env.ISSUER.handle(tokenRequest, issuer, null);
  },
};
