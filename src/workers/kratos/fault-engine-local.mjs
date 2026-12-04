// Local-only synthetic adapter for a private fault engine. Never deploy it.
import {DurableObject} from 'cloudflare:workers';
import {BrowserAdapter} from './browser-adapter.mjs';
import {SessionAuthority,SessionStore} from './session-authority.mjs';
export {SessionStore};
const local='http://127.0.0.1:18882', internal='https://localhost:18478', engine='http://127.0.0.1:8788';
export class OutageBrowser extends DurableObject {
  constructor(ctx,env) {
    super(ctx,env);this.scope={projectId:env.PROJECT,orgId:env.PROJECT,generation:1,origin:env.ORIGIN};
    this.authority=new SessionAuthority(env.SESSIONS,(_scope,cookie)=>env.ENGINE.fetch(new Request(engine+'/sessions/whoami',{headers:{cookie,'cache-control':'no-store'}})));
    this.adapter=new BrowserAdapter({storage:ctx.storage,service:env.ENGINE,baseURL:engine,authority:this.authority,admit:async({identifier})=>identifier==='fixture@example.invalid'});
  }
  async fetch(request) {
    if(new URL(request.url).pathname==='/session') {
      const handle=(request.headers.get('cookie')||'').match(/(?:^|;\s*)__Host-mapi_session=([0-9a-f]{64})(?:;|$)/)?.[1]||'';
      return Response.json({status:(await this.authority.authenticate(this.scope,handle)).status});
    }
    return this.adapter.fetch(request,this.scope);
  }
}
export default {async fetch(request,env){
  const url=new URL(request.url);
  if(url.origin!==local || !/^\/(?!\/)[^\x00-\x20#\\]*$/.test(url.pathname) || env.ORIGIN!==internal || !/^proj_fault_[a-f0-9]{24}$/.test(env.PROJECT||''))return new Response(null,{status:404});
  const origin=request.headers.get('origin');if(origin && origin!==local)return new Response(null,{status:403});
  const headers=new Headers(request.headers);if(origin)headers.set('origin',internal);
  const target=new URL(url.pathname+url.search,internal);
  return env.BROWSER.getByName('browser').fetch(new Request(target,{method:request.method,headers,redirect:'manual',...(request.body?{body:request.body}: {})}));
}};
