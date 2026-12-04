// Private service-binding entry point. The caller must preserve the trusted
// original HTTPS request URL; no forwarded host or request scope is accepted.
import { DurableObject } from 'cloudflare:workers';
import { ScopedBrowser } from './scoped-browser.mjs';
import { SessionAuthority, SessionStore } from './session-authority.mjs';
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
  const owners = env.IDENTITY_OWNERS.getByName('private');
  const service = env.KRATOS;
  const baseURL = 'http://127.0.0.1:8788';
  const whoami = (_scope, cookie) => service.fetch(new Request(baseURL + '/sessions/whoami', {headers: {cookie, 'cache-control':'no-store'}}));
  return {registry, bindings, owners, service, baseURL, sessions:env.SESSIONS, whoami};
}
export class PrivateBrowser extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.dependencies = browserDependencies(env);
    this.browser = new ScopedBrowser({storage:ctx.storage, ...this.dependencies});
    this.authority = new SessionAuthority(env.SESSIONS, this.dependencies.whoami);
  }
  async dispatch(request) {
    const url = new URL(request.url);
    let scope;
    try { scope = await resolvePrototypeScope(request, this.dependencies.registry, this.dependencies.bindings); }
    catch { return new Response(null, {status:403, headers:{'cache-control':'no-store'}}); }
    if (!this.env.KRATOS_DATABASE || scope.database !== this.env.KRATOS_DATABASE) return new Response(null, {status:403, headers:{'cache-control':'no-store'}});
    if (url.pathname === '/app/session' && request.method === 'GET' && !url.search) {
      const result = await this.authority.authenticate(scope, handle(request));
      return new Response(null, {status: result.status === 'active' ? 200 : result.status === 'unauthenticated' ? 401 : 503, headers:{'cache-control':'no-store'}});
    }
    return this.browser.fetch(request);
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
    try { return await env.BROWSER.getByName(scope.projectId).dispatch(request); }
    catch { return unavailable(); }
  },
};
