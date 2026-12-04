// Test-only in-process RPC shim. Never deploy or bind this to public ingress.
import { SessionAuthority, SessionStore } from './session-authority.mjs';
export { SessionStore };
let whoamiCalls = 0;
export default {
  async fetch(request, env) {
    if (request.method !== 'POST' || new URL(request.url).origin !== 'http://browser-session.test') return new Response(null, { status: 404 });
    const authority = new SessionAuthority(env.SESSIONS, (_scope, jar) => { whoamiCalls++; return fetch((env.KRATOS_ORIGINS?.[_scope.database] || env.KRATOS_ORIGIN) + '/sessions/whoami', { headers: { cookie: jar, 'cache-control': 'no-store' }, cache: 'no-store' }); });
    try {
      const { operation, scope, value, options } = await request.json();
      if (operation === 'whoamiCalls') return Response.json({ value: whoamiCalls });
      if (operation === 'issue') return Response.json({ value: await authority.issue(scope, value) });
      if (operation === 'consume') return Response.json({ value: await authority.consume(scope, value) });
      if (operation === 'listIdentity') return Response.json({ value: await authority.listIdentity(scope, value, options) });
      if (operation === 'listSelf') return Response.json({ value: await authority.listSelf(scope, value, options) });
      if (operation === 'authenticate') return Response.json({ value: await authority.authenticate(scope, value) });
      return new Response(null, { status: 404 });
    } catch { return new Response(null, { status: 503 }); }
  },
};
