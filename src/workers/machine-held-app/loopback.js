// Local-only caller. Never deploy; bind to loopback and use an independent gate.
import stage from '../machine-stage/loopback.js';
import { evidenceScope } from './evidence.js';
const encoder = new TextEncoder();
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const token = env.HELD_APP_LOOPBACK_TOKEN;
    const supplied = encoder.encode(request.headers.get('x-fixture-gate') ?? '');
    const expected = encoder.encode(typeof token === 'string' ? token : '');
    if (url.hostname !== '127.0.0.1' || url.search || !/^[a-f0-9]{64}$/.test(token ?? '') || supplied.length !== expected.length || !crypto.subtle.timingSafeEqual(supplied, expected)) return new Response(null, {status: 404});
    if (url.pathname === '/identity' && request.method === 'GET') return Response.json({service:'mapi-machine-held-private-staging'}, {headers:{'cache-control':'no-store'}});
    if (url.pathname === '/ready') return new Response(null, {status:404});
    const evidence = /^\/(a|b)\/evidence$/.exec(url.pathname);
    const machine = /^\/(a|b)\/_mapi\/machine\/project\/status$/.exec(url.pathname);
    if (evidence || machine) {
      const scope = evidenceScope(env.HELD_APP_LOOPBACK_SCOPE);
      if (!scope) return new Response(null, {status: 503});
      if (request.method !== 'GET') return new Response(null, {status: 404});
      if (evidence) {
        try { return Response.json(await env.EVIDENCE.read(scope[evidence[1] === 'a' ? 0 : 1].projectId), {headers: {'cache-control':'no-store'}}); }
        catch { return new Response(null, {status: 503, headers: {'cache-control':'no-store'}}); }
      }
    }
    const headers = new Headers(request.headers); headers.delete('x-fixture-gate');
    return stage.fetch(new Request(request, {headers}), env);
  },
};
