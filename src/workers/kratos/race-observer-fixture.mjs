// Local-only fixture: no authentication or setup routes are packaged for hosting.
import { WorkerEntrypoint } from 'cloudflare:workers';
import { SessionAuthority, SessionStore } from './session-authority.mjs';
export { SessionStore };
export { KratosRaceObserver } from './race-observer.mjs';
let selected, mode = 'active';
const scope = { projectId: 'project_a', orgId: 'org_a', generation: 1, origin: 'https://fixture.invalid', objectName: 'browser_a', schemaId: 'default', schemaVersion: '1', database: 'db_a' };
const session = () => ({ active: true, id: 'session_a', identity: { id: 'identity_a', state: 'active' }, expires_at: new Date(Date.now() + 60000).toISOString() });
export class CaseService extends WorkerEntrypoint {
  current() { if (mode === 'case-outage') throw Error('synthetic'); if (mode === 'case-missing') return null; return selected; }
}
export class KratosService extends WorkerEntrypoint {
  fetch(request) {
    if (new URL(request.url).pathname !== '/sessions/whoami' || request.headers.get('cookie') !== 'synthetic-cookie') return new Response(null, { status: 400 });
    if (mode === 'changed') selected = { ...selected, identityId: 'identity_b' };
    if (mode === 'outage') return new Response(null, { status: 503 });
    if (mode === 'revoked') return new Response(null, { status: 401 });
    return Response.json(session());
  }
}
export default {
  async fetch(request, env) {
    const body = await request.json();
    if (body.action === 'setup') {
      mode = 'active';
      const authority = new SessionAuthority(env.SESSIONS, () => Promise.resolve(Response.json(session())));
      const continuation = await authority.issue(scope, 'synthetic-cookie');
      const handle = await authority.consume(scope, continuation);
      selected = { scope, handle, sessionId: 'session_a', identityId: 'identity_a' };
      return Response.json({ ok: true });
    }
    mode = body.action;
    const inputScope = body.foreign ? { ...scope, database: 'db_b' } : scope;
    const result = await env.OBSERVER.authenticate(inputScope, body.badHandle ? 'f'.repeat(64) : selected.handle);
    return Response.json({ status: result.status });
  },
};
