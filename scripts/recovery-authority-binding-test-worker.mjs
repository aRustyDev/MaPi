export default {
  async fetch(request, env, ctx) {
    if (new URL(request.url).pathname === '/ready') return new Response(null, { status: 204 });
    const response = await env.AUTHORITY.fetch(new Request('https://authority.invalid/v1/inventory/bootstrap/verify', {
      method: 'POST', headers: { 'content-type': 'application/json', 'cf-access-jwt-assertion': 'forged', 'x-proof-audience': 'test-audience' },
      body: JSON.stringify({ version: 1, nonce: 'nonce', projectId: 'project', snapshotDigest: 'a'.repeat(64), replayThrough: 0, clients: 0, replays: 0 }),
    }));
    return Response.json({ sourceAud: ctx.access?.aud ?? null, downstreamStatus: response.status });
  },
};
