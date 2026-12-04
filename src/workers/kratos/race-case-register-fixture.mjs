// Synthetic loopback fixture only; no setup or readback route is deployable.
import { WorkerEntrypoint } from 'cloudflare:workers';
import { SessionAuthority, SessionStore } from './session-authority.mjs';
import { projectVerifiedSyntheticReceipt } from './race-case-register.mjs';
export { SessionStore };
export { SyntheticRaceCaseStore } from './race-case-register.mjs';
export { KratosRaceCase } from './race-case.mjs';
let handle, alternateHandle, receiptReads = 0, mode = 'active';
const scope = { projectId:'project_a', orgId:'org_a', generation:1, origin:'https://fixture.invalid', objectName:'browser_a', schemaId:'default', schemaVersion:'1', database:'db_a' };
const session = () => ({ active:true, id:'session_a', identity:{ id:'identity_a', state:'active' }, expires_at:new Date(Date.now()+60000).toISOString() });
const authority = env => new SessionAuthority(env.SESSIONS, async () => mode === 'revoked' ? new Response(null, {status:401}) : mode === 'outage' ? new Response(null, {status:503}) : Response.json(session()));
export class DisabledCase extends WorkerEntrypoint { register(proof) { return this.env.CASE_STORE.getByName('qualification-case').register(proof); } }
export class CaseRecord extends WorkerEntrypoint { read() { return this.env.CASE_STORE.getByName('qualification-case').read(); } }
export class MatchAuth extends WorkerEntrypoint { authorize(proof, action) { return proof === 'synthetic-proof' && action === 'match'; } }
export class RegisterAuth extends WorkerEntrypoint { authorize(proof, action) { return mode !== 'auth-outage' && proof === 'synthetic-proof' && action === 'register'; } }
export class ReceiptService extends WorkerEntrypoint {
  current() {
    receiptReads++; let reads = 0;
    const trusted = { current: async () => ({synthetic: mode !== 'nonsynthetic', scope: mode === 'scope-changed' && ++reads > 1 ? {...scope, database:'db_b'} : scope}) };
    const input = { current: async () => ({scope: mode === 'foreign' ? {...scope, database:'db_b'} : scope, handle: mode === 'changed-handle' ? alternateHandle : handle}) };
    return projectVerifiedSyntheticReceipt({ input, scopes: trusted, authority: authority(this.env) });
  }
}
export default {
  async fetch(request, env) {
    const { action, proof = 'synthetic-proof' } = await request.json();
    if (action === 'setup') {
      mode = 'active';
      const a = authority(env);
      handle = await a.consume(scope, await a.issue(scope, 'synthetic-cookie'));
      alternateHandle = await a.consume(scope, await a.issue(scope, 'synthetic-cookie'));
      receiptReads = 0;
      return Response.json({ok:true});
    }
    if (action === 'disabled') return Response.json({registered:await env.DISABLED.register(proof)});
    if (action === 'match') return Response.json({value:await env.CASE_BINDING.match(scope, handle, proof)});
    if (action === 'stats') return Response.json({receiptReads});
    mode = action;
    const store = env.CASE_STORE.getByName('qualification-case');
    if (action === 'read') { const r = await store.read(); return Response.json({record:r}); }
    return Response.json({registered:await store.register(proof)});
  },
};
