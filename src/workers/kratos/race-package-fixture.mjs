// Local-only synthetic sources and driver; never include this Worker in hosting.
import { WorkerEntrypoint } from 'cloudflare:workers';
import { SessionAuthority, SessionStore } from './session-authority.mjs';
export { SessionStore };
let handle, mode = 'active';
const scope = {projectId:'project_a',orgId:'org_a',generation:1,origin:'https://fixture.invalid',objectName:'browser_a',schemaId:'default',schemaVersion:'1',database:'db_a'};
const session = () => ({active:true,id:'session_a',identity:{id:'identity_a',state:'active'},expires_at:new Date(Date.now()+60000).toISOString()});
export class FixedInput extends WorkerEntrypoint { current() { return {scope,handle}; } }
export class FixedScope extends WorkerEntrypoint { current() { return {synthetic:mode !== 'nonsynthetic',scope}; } }
export class KratosService extends WorkerEntrypoint {
  fetch(req) {
    if (new URL(req.url).pathname !== '/sessions/whoami' || req.headers.get('cookie') !== 'synthetic-cookie') return new Response(null,{status:400});
    return mode === 'revoked' ? new Response(null,{status:401}) : mode === 'outage' ? new Response(null,{status:503}) : Response.json(session());
  }
}
export default {
  async fetch(request,env) {
    const {action,proof,foreign,operation} = await request.json();
    if (action === 'setup') {
      mode = 'active';
      const authority = new SessionAuthority(env.SESSIONS, () => Promise.resolve(Response.json(session())));
      handle = await authority.consume(scope, await authority.issue(scope,'synthetic-cookie'));
      return Response.json({ok:true});
    }
    if (action === 'auth') return Response.json({allowed:await env.AUTH.authorize(proof,operation)});
    if (action === 'bad-auth') return Response.json({allowed:await env.BAD_AUTH.authorize(proof,operation)});
    if (action === 'route') return Response.json({status:(await env.PACKAGE.fetch('http://private.invalid/')).status});
    if (action === 'disabled') return Response.json({registered:await env.DISABLED.register(proof)});
    mode = action;
    if (action === 'register' || action === 'nonsynthetic') return Response.json({registered:await env.REGISTER.register(proof)});
    const actual = foreign ? {...scope,database:'db_b'} : scope;
    return Response.json({status:(await env.OBSERVER.authenticate(actual,handle)).status});
  }
};
