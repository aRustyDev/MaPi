// Loopback-only fixture: credential is an API session token, not browser input.
import { SessionAuthority, SessionStore } from './session-authority.mjs';
export { SessionStore };
export default { async fetch(request, env) {
  const body = await request.json();
  const authority = new SessionAuthority(env.SESSIONS, (_scope, credential) => fetch(`${env.KRATOS_ORIGIN}/sessions/whoami`, {headers:{'x-session-token': credential}}));
  try {
    if (body.action === 'issue') return Response.json(await authority.issue(body.scope, body.credential));
    if (body.action === 'consume') return Response.json(await authority.consume(body.scope, body.token));
    if (body.action === 'listSelf') return Response.json(await authority.listSelf(body.scope, body.token, body.options));
    if (body.action === 'listIdentity') return Response.json(await authority.listIdentity(body.scope, body.identityId, body.options));
    if (body.action === 'authenticate') return Response.json(await authority.authenticate(body.scope, body.token));
  } catch { return new Response(null, {status:500}); }
  return new Response(null, {status:400});
}};
