import { SessionAuthority, SessionStore } from './session-authority.mjs';
export { SessionStore };
export default { async fetch(request, env) {
  const body = await request.json();
  const authority = new SessionAuthority(env.SESSIONS, async (_scope, cookie) => {
    if (body.failure) return new Response(null, {status: body.failure});
    return Response.json({active: body.active !== false, id: cookie, identity: {id: 'identity-1'}, expires_at: '2099-01-01T00:00:00Z'});
  });
  try {
    if (body.action === 'issue') return Response.json(await authority.issue(body.scope, body.credential || 'synthetic-session-1'));
    if (body.action === 'consume') return Response.json(await authority.consume(body.scope, body.token));
    if (body.action === 'listSelf') return Response.json(await authority.listSelf(body.scope, body.token, body.options));
    if (body.action === 'listIdentity') return Response.json(await authority.listIdentity(body.scope, body.identityId, body.options));
    if (body.action === 'authenticate') return Response.json(await authority.authenticate(body.scope, body.token));
    if (body.action === 'revoke') return Response.json(await authority.revoke(body.scope, body.token));
  } catch { return new Response(null, {status: 500}); }
  return new Response(null, {status: 400});
}};
