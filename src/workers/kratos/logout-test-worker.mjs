import { SessionAuthority } from './session-authority.mjs';
import { LogoutAuthority, LogoutStore } from './logout-authority.mjs';
export { LogoutStore };
export default { async fetch(request, env) {
  const b = await request.json();
  if (b.action === 'race') {
    const scope = {...b.scope, projectId: crypto.randomUUID()};
    let hold = false;
    const entered = Promise.withResolvers(), resume = Promise.withResolvers();
    const sessions = new SessionAuthority(env.SESSIONS, async (_scope, cookie) => {
      if (hold) { entered.resolve(); await resume.promise; }
      return Response.json({active:true, id:cookie, identity:{id:'identity'}, expires_at:'2099-01-01T00:00:00Z'});
    });
    const handle = await sessions.consume(scope, await sessions.issue(scope, 'race'));
    hold = true;
    const read = sessions.authenticate(scope, handle);
    await entered.promise;
    const slowEntered = Promise.withResolvers(), slowResume = Promise.withResolvers();
    const slow = new LogoutAuthority(env.SESSIONS, async () => { slowEntered.resolve(); await slowResume.promise; return false; });
    const fast = new LogoutAuthority(env.SESSIONS, async () => true);
    const pending = slow.logout(scope, handle);
    await slowEntered.promise;
    const completed = await fast.logout(scope, handle);
    resume.resolve(); slowResume.resolve();
    return Response.json({completed, read:await read, pending:await pending});
  }
  const sessions = new SessionAuthority(env.SESSIONS, async (_scope, cookie) => Response.json({active:true, id:cookie, identity:{id:'identity'}, expires_at:'2099-01-01T00:00:00Z'}));
  const logout = new LogoutAuthority(env.SESSIONS, async () => !b.cleanupFailure);
  if (b.action === 'issue') return Response.json(await sessions.consume(b.scope, await sessions.issue(b.scope, b.cookie)));
  if (b.action === 'authenticate') return Response.json(await sessions.authenticate(b.scope, b.handle));
  if (b.action === 'logout') return Response.json(await logout.logout(b.scope, b.handle));
  return new Response(null, {status:400});
}};
