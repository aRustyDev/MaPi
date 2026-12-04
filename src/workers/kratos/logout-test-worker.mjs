import { SessionAuthority } from './session-authority.mjs';
import { LogoutAuthority, LogoutStore } from './logout-authority.mjs';
export { LogoutStore };
export default { async fetch(request, env) {
  const b = await request.json();
  const sessions = new SessionAuthority(env.SESSIONS, async (_scope, cookie) => Response.json({active:true, id:cookie, identity:{id:'identity'}, expires_at:'2099-01-01T00:00:00Z'}));
  const logout = new LogoutAuthority(env.SESSIONS, async () => !b.cleanupFailure);
  if (b.action === 'issue') return Response.json(await sessions.consume(b.scope, await sessions.issue(b.scope, b.cookie)));
  if (b.action === 'authenticate') return Response.json(await sessions.authenticate(b.scope, b.handle));
  if (b.action === 'logout') return Response.json(await logout.logout(b.scope, b.handle));
  return new Response(null, {status:400});
}};
