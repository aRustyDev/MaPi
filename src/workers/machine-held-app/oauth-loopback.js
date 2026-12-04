// Local-only, gated test relay. Never deploy this Worker.
import held from './loopback.js';
import { evidenceScope } from './evidence.js';
import { readBoundedBody } from '../../../worker/request-body.js';
const encoder = new TextEncoder();
const noStore = { 'cache-control': 'no-store' };
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const supplied = encoder.encode(request.headers.get('x-fixture-gate') ?? '');
    const expected = encoder.encode(typeof env.HELD_APP_LOOPBACK_TOKEN === 'string' ? env.HELD_APP_LOOPBACK_TOKEN : '');
    if (url.hostname !== '127.0.0.1' || !/^[a-f0-9]{64}$/.test(env.HELD_APP_LOOPBACK_TOKEN ?? '') || supplied.length !== expected.length || !crypto.subtle.timingSafeEqual(supplied, expected)) return new Response(null, {status:404, headers:noStore});
    const match = /^\/(a|b)(\/.*)$/.exec(url.pathname);
    if (!match) return held.fetch(request, env);
    const scope = evidenceScope(env.HELD_APP_LOOPBACK_SCOPE);
    if (!scope) return new Response(null, {status:503, headers:noStore});
    const row = scope[match[1] === 'a' ? 0 : 1], path = match[2], method = request.method;
    if (match[1] === 'a' && path === '/webhook-evidence' && method === 'GET' && !url.search) {
      try { return Response.json(await env.EVIDENCE.webhook(row.projectId), { headers: noStore }); }
      catch { return new Response(null, { status: 503, headers: noStore }); }
    }
    const exact = new Map([
      ['/_mapi/admin/oidc/init', ['POST']], ['/_mapi/admin/oidc/clients', ['POST']],
      ['/_mapi/admin/users', ['POST']], ['/_mapi/admin/status', ['GET']], ['/app', ['GET']],
      ['/webhooks/github/ping', ['POST']], ['/oauth/continue', ['GET','POST']],
      [`/oauth/${row.projectId}/authorize`, ['GET']], [`/oauth/${row.projectId}/token`, ['POST']],
      [`/oauth/${row.projectId}/userinfo`, ['GET','POST']], [`/oauth/${row.projectId}/jwks`, ['GET']],
      ['/__nextgen/flows', ['POST']], ['/__nextgen/sessions/exchange', ['POST']],
    ]);
    const flow = /^\/__nextgen\/flows\/flow_[A-Za-z0-9_-]+(?:\/submit)?$/.test(path) && (path.endsWith('/submit') ? method === 'POST' : method === 'GET');
    if (!(exact.get(path)?.includes(method) || flow)) return held.fetch(request, env);
    const queryAllowed = path.startsWith('/oauth/') || path === '/__nextgen/sessions/exchange';
    if ((!queryAllowed && url.search) || url.search.length > 8192) return new Response(null, {status:404, headers:noStore});
    let body;
    if (method === 'POST') { body = await readBoundedBody(request, 65536); if (body === null) return new Response(null, {status:413, headers:noStore}); }
    const headers = new Headers(request.headers); headers.delete('x-fixture-gate'); headers.delete('host');
    const target = new Request(row.origin + path + url.search, {method, headers, body, signal:request.signal});
    return env.APP.fetch(target, {redirect:'manual', signal:request.signal});
  },
};
