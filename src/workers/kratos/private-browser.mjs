// Private service-binding entry point. The caller must preserve the trusted
// original HTTPS request URL; no forwarded host or request scope is accepted.
import { DurableObject } from 'cloudflare:workers';
import { ScopedBrowser, sameScope } from './scoped-browser.mjs';
import { SessionAuthority, SessionStore } from './session-authority.mjs';
import { browserSessionProof } from './browser-session-projection.mjs';
import { LogoutAuthority } from './logout-authority.mjs';
import { kratosBrowserReceiptCleanup } from './logout-kratos.mjs';
import { resolvePrototypeScope } from './prototype-scope.mjs';
import { renderLogin } from '../../../worker/login-ui.js';
export { SessionStore };

const unavailable = () => new Response(null, {status: 503, headers: {'cache-control':'no-store'}});
const handle = request => {
  const values = (request.headers.get('cookie') || '').split(';').map(v => v.trim()).filter(v => v.startsWith('__Host-mapi_session='));
  return values.length === 1 ? values[0].slice('__Host-mapi_session='.length) : '';
};
export function browserDependencies(env) {
  const registry = env.REGISTRY.getByName('projects');
  const bindings = env.BINDINGS.getByName('private');
  const owners = { async lookup(scope, identifier) {
    const identityId = await env.IDENTITY_OWNERS.lookup(scope, identifier);
    return identityId ? {orgId:scope.orgId, database:scope.database, identityId} : null;
  } };
  const service = env.KRATOS;
  const baseURL = 'http://127.0.0.1:8788';
  const whoami = (_scope, cookie) => service.fetch(new Request(baseURL + '/sessions/whoami', {headers: {cookie, 'cache-control':'no-store'}}));
  return {registry, bindings, owners, service, baseURL, sessions:env.SESSIONS, whoami, timings:env.KRATOS_TIMINGS === 'true'};
}
export class PrivateBrowser extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.dependencies = browserDependencies(env);
    this.browser = new ScopedBrowser({
      storage:ctx.storage, ...this.dependencies, parallelFlows:env.KRATOS_BROWSER_PARALLEL_FLOWS === 'true',
    });
    this.authority = new SessionAuthority(env.SESSIONS, this.dependencies.whoami, {
      timings:this.dependencies.timings, browserProof:browserSessionProof(env),
    });
    this.logout = new LogoutAuthority(env.SESSIONS, kratosBrowserReceiptCleanup(this.dependencies.service, this.dependencies.baseURL));
  }
  async dispatch(request, expectedScope) {
    const url = new URL(request.url);
    let scope;
    try { scope = await resolvePrototypeScope(request, this.dependencies.registry, this.dependencies.bindings); }
    catch { return new Response(null, {status:403, headers:{'cache-control':'no-store'}}); }
    if (!expectedScope || !sameScope(scope, expectedScope) || !this.env.KRATOS_DATABASE || scope.database !== this.env.KRATOS_DATABASE) return new Response(null, {status:403, headers:{'cache-control':'no-store'}});
    if (url.pathname === '/app/logout' && request.method === 'POST' && !url.search) {
      if (request.headers.get('origin') !== scope.origin) return new Response(null, {status:403, headers:{'cache-control':'no-store'}});
      const result = await this.logout.logout(scope, handle(request));
      if (result.status === 'complete') return new Response(null, {status:303, headers:{location:'/login', 'cache-control':'no-store', 'set-cookie':'__Host-mapi_session=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0'}});
      return new Response(null, {status:result.status === 'unauthenticated' ? 401 : 503, headers:{'cache-control':'no-store'}});
    }
    if ((url.pathname === '/app/session' || url.pathname === '/app') && request.method === 'GET' && !url.search) {
      const result = await this.authority.authenticateBrowser(scope, handle(request));
      if (result.status === 'active') {
        try {
          const current = await resolvePrototypeScope(request, this.dependencies.registry, this.dependencies.bindings);
          if (!sameScope(scope, current)) return new Response(null, {status:403, headers:{'cache-control':'no-store'}});
        } catch { return new Response(null, {status:403, headers:{'cache-control':'no-store'}}); }
        return url.pathname === '/app' ? new Response('<!doctype html><title>Signed in</title><p>Signed in.</p><form method="post" action="/app/logout"><button type="submit">Sign out</button></form>', {headers:{'content-type':'text/html; charset=utf-8', 'cache-control':'no-store', 'content-security-policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'"}}) : new Response(null, {status:200, headers:{'cache-control':'no-store'}});
      }
      return new Response(null, {status:result.status === 'unauthenticated' ? 401 : 503, headers:{'cache-control':'no-store'}});
    }
    return this.browser.fetch(request, scope);
  }
}
export default {
  async fetch(request, env) {
    let scope;
    try { scope = await resolvePrototypeScope(request, env.REGISTRY.getByName('projects'), env.BINDINGS.getByName('private')); }
    catch { return new Response(null, {status:403, headers:{'cache-control':'no-store'}}); }
    if (!env.KRATOS_DATABASE || scope.database !== env.KRATOS_DATABASE) return new Response(null, {status:403, headers:{'cache-control':'no-store'}});
    const url = new URL(request.url);
    if (url.pathname === '/login' && request.method === 'GET' && !url.search) return renderLogin(scope.projectId);
    if (url.pathname === '/zitadel-login.mjs' && request.method === 'GET' && !url.search) return env.ASSETS.fetch(request);
    try { return await env.BROWSER.getByName(scope.projectId).dispatch(request, scope); }
    catch { return unavailable(); }
  },
};
