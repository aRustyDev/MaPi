// Local-only caller. All identities, origins and database bindings are synthetic.
import { DurableObject } from 'cloudflare:workers';
import { BrowserAdapter } from './browser-adapter.mjs';
import { SessionAuthority, SessionStore } from './session-authority.mjs';
export { SessionStore };
export class OutageBrowser extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.scope = {projectId:env.PROJECT, orgId:env.PROJECT, generation:1, origin:env.ORIGIN};
    this.authority = new SessionAuthority(env.SESSIONS, (_scope, cookie) => env.ENGINE.fetch(new Request('http://127.0.0.1:4456/sessions/whoami', {headers:{cookie,'cache-control':'no-store'}})));
    this.adapter = new BrowserAdapter({storage:ctx.storage, service:env.ENGINE, baseURL:'http://127.0.0.1:4456', authority:this.authority, admit:async ({identifier}) => identifier === 'fixture@example.invalid'});
  }
  async fetch(request) {
    if (new URL(request.url).pathname === '/session') {
      const handle = (request.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-mapi_session=([0-9a-f]{64})(?:;|$)/)?.[1] || '';
      const {status} = await this.authority.authenticate(this.scope, handle);
      return Response.json({status});
    }
    return this.adapter.fetch(request, this.scope);
  }
}
export default { fetch(request, env) { return env.BROWSER.getByName('browser').fetch(request); } };
