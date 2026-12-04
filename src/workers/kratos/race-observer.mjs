import { WorkerEntrypoint } from 'cloudflare:workers';
import { SessionAuthority } from './session-authority.mjs';

const scopeFields = ['projectId', 'orgId', 'generation', 'origin', 'objectName', 'schemaId', 'schemaVersion', 'database'];
const text = value => typeof value === 'string' && value.length > 0 && value.length <= 1024;
const valid = b => b && b.scope && ['projectId', 'orgId', 'origin', 'objectName', 'schemaId', 'database'].every(k => text(b.scope[k])) && Number.isSafeInteger(b.scope.generation) && b.scope.generation > 0 && (typeof b.scope.schemaVersion === 'string' || Number.isSafeInteger(b.scope.schemaVersion)) && /^[0-9a-f]{64}$/.test(b.handle || '') && text(b.sessionId) && text(b.identityId);
const sameScope = (a, b) => a && b && scopeFields.every(key => a[key] === b[key]);
const sameHandle = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== 64 || b.length !== 64) return false;
  let difference = 0;
  for (let i = 0; i < 64; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
};
const deadline = async (operation, ms) => {
  let timer;
  try { return await Promise.race([operation(), new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('observer timeout')), ms); })]); }
  finally { clearTimeout(timer); }
};
const sameCase = (a, b) => valid(a) && valid(b) && sameScope(a.scope, b.scope) && sameHandle(a.handle, b.handle) && a.sessionId === b.sessionId && a.identityId === b.identityId;

// Only a named private binding may call this entrypoint. CASE_BINDING.current()
// must be a trusted, immutable single-case authority, not caller-supplied data.
// SESSIONS must reference the browser's existing SessionStore namespace.
export class KratosRaceObserver extends WorkerEntrypoint {
  async authenticate(scope, handle) {
    try {
      const selected = await deadline(() => this.env.CASE_BINDING.current(), 1000);
      if (!valid(selected) || !sameScope(scope, selected.scope) || !sameHandle(handle, selected.handle)) return { status: 'unavailable' };
      const whoami = (_scope, cookie) => this.env.KRATOS.fetch(new Request('http://127.0.0.1:8788/sessions/whoami', { headers: { cookie, 'cache-control': 'no-store' } }));
      const observed = await deadline(() => new SessionAuthority(this.env.SESSIONS, whoami).authenticate(selected.scope, selected.handle), 2500);
      const current = await deadline(() => this.env.CASE_BINDING.current(), 1000);
      if (!sameCase(selected, current)) return { status: 'unavailable' };
      if (observed.status === 'active' && (observed.session.id !== selected.sessionId || observed.session.identity.id !== selected.identityId)) return { status: 'unavailable' };
      return observed;
    } catch { return { status: 'unavailable' }; }
  }
}
export default { fetch() { return new Response(null, { status: 404 }); } };
