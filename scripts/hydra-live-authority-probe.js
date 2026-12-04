// Loopback-only test caller. It receives synthetic session identifiers, never
// a session token or cookie, and fixes project and issuer in its local config.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== 'POST' || url.pathname !== '/probe' || url.search || !env.PROBE_KEY ||
        request.headers.get('authorization') !== `Bearer ${env.PROBE_KEY}`) return new Response(null, { status: 404 });
    try {
      const text = await request.text(); if (text.length > 512) return new Response(null, { status: 400 });
      const value = JSON.parse(text), id = /^[A-Za-z0-9_-]{1,128}$/;
      if (!value || Object.keys(value).sort().join(',') !== 'sessionId,userId' || !id.test(value.userId ?? '') || !id.test(value.sessionId ?? '')) return new Response(null, { status: 400 });
      const identity = { issuer: `${env.TEST_ORIGIN}/oauth/${env.TEST_PROJECT_ID}`, projectId: env.TEST_PROJECT_ID,
        userId: value.userId, sessionId: value.sessionId, routeGeneration: 1 };
      const current = await env.AUTHORITY.verify(identity), stale = await env.AUTHORITY.verify({ ...identity, routeGeneration: 2 });
      return Response.json({ current, stale }, { headers: { 'cache-control': 'no-store' } });
    } catch { return new Response(null, { status: 503 }); }
  },
};
