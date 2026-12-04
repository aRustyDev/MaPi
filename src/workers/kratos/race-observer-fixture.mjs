// Local-only fixture: no authentication or setup routes are packaged for hosting.
import { WorkerEntrypoint, DurableObject } from 'cloudflare:workers';
import { SessionAuthority, SessionStore } from './session-authority.mjs';
export { SessionStore };
export { KratosRaceObserver } from './race-observer.mjs';
export { KratosRaceCase } from './race-case.mjs';
let handle, mode = 'active', recordReads = 0;
const scope = { projectId: 'project_a', orgId: 'org_a', generation: 1, origin: 'https://fixture.invalid', objectName: 'browser_a', schemaId: 'default', schemaVersion: '1', database: 'db_a' };
const session = () => ({ active: true, id: 'session_a', identity: { id: 'identity_a', state: 'active' }, expires_at: new Date(Date.now() + 60000).toISOString() });
export class SyntheticCaseStore extends DurableObject {
  async register(record) { await this.ctx.storage.put('case', record); }
  async read() { return await this.ctx.storage.get('case') ?? null; }
}
export class CaseRecord extends WorkerEntrypoint {
  async read() { recordReads++; if (mode === 'case-outage') throw Error('synthetic'); if (mode === 'case-missing') return null; const value = await this.env.CASE_DB.getByName('one-case').read(); return mode === 'nonsynthetic' ? { ...value, synthetic: false } : value; }
}
export class CaseAuth extends WorkerEntrypoint {
  authorize(proof, operation) { return mode !== 'auth-outage' && proof === 'synthetic-proof' && operation === 'match'; }
}
export class KratosService extends WorkerEntrypoint {
  async fetch(request) {
    if (new URL(request.url).pathname !== '/sessions/whoami' || request.headers.get('cookie') !== 'synthetic-cookie') return new Response(null, { status: 400 });
    if (mode === 'changed') { const store = this.env.CASE_DB.getByName('one-case'); await store.register({ ...await store.read(), identityId: 'identity_b' }); }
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
      handle = await authority.consume(scope, continuation);
      const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(handle))), n => n.toString(16).padStart(2, '0')).join('');
      await env.CASE_DB.getByName('one-case').register({ scope, handleDigest: digest, synthetic: true, sessionId: 'session_a', identityId: 'identity_a' });
      return Response.json({ ok: true });
    }
    mode = body.action;
    if (body.action === 'direct') {
      const before = recordReads;
      const value = await env.CASE_BINDING.match(scope, handle, body.badProof ? 'wrong' : 'synthetic-proof');
      return Response.json({ value, recordRead: recordReads !== before });
    }
    if (body.action === 'disabled') return Response.json({ value: await env.DISABLED.match(scope, handle, 'synthetic-proof') });
    const inputScope = body.foreign ? { ...scope, database: 'db_b' } : scope;
    const result = await env.OBSERVER.authenticate(inputScope, body.badHandle ? 'f'.repeat(64) : handle);
    return Response.json({ status: result.status });
  },
};
