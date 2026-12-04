import relay from './relay.js';
// Loopback-only test relay; never deploy.
export { KetoGraph, Qualification } from './worker.js';
export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === '/qualification') return relay.fetch(request, env);
    if (new URL(request.url).pathname === '/health') return new Response('ok');
    const { method, args } = await request.json();
    if (!['seed', 'grant', 'check'].includes(method) || !Array.isArray(args)) return new Response(null, { status: 400 });
    return Response.json(await env.QUALIFICATION[method](...args));
  },
};
