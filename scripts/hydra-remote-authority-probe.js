// Local-only test caller. The service binding deliberately targets the
// existing remote synthetic bootstrap; no user-supplied identity is accepted.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== 'POST' || url.pathname !== '/probe' || url.search ||
        !env.PROBE_KEY || request.headers.get('authorization') !== `Bearer ${env.PROBE_KEY}`) return new Response(null, { status: 404 });
    const identity = { issuer: `${env.TEST_ORIGIN}/oauth/${env.TEST_PROJECT_ID}`, projectId: env.TEST_PROJECT_ID,
      userId: 'user_probe', sessionId: 'session_probe', routeGeneration: 1 };
    try {
      const matching = await env.AUTHORITY.verify(identity);
      const stale = await env.AUTHORITY.verify({ ...identity, routeGeneration: 2 });
      const foreign = await env.AUTHORITY.verify({ ...identity, issuer: `https://not-registered.invalid/oauth/${identity.projectId}` });
      const malformed = await env.AUTHORITY.verify({ ...identity, sessionId: '' });
      return Response.json({ matching, stale, foreign, malformed }, { headers: { 'cache-control': 'no-store' } });
    } catch { return new Response(null, { status: 503 }); }
  },
};
