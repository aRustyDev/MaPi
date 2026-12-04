// Isolated synthetic qualification package. No public fetch route is provided.
import { WorkerEntrypoint } from 'cloudflare:workers';
import { SessionAuthority } from './session-authority.mjs';
import { projectVerifiedSyntheticReceipt } from './race-case-register.mjs';
export { SyntheticRaceCaseStore } from './race-case-register.mjs';
export { KratosRaceCase } from './race-case.mjs';
export { KratosRaceObserver } from './race-observer.mjs';

const capability = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
const digest = async value => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
async function equalSecret(a, b) {
  if (!capability(a) || !capability(b)) return false;
  const left = await digest(a), right = await digest(b);
  let diff = 0; for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}

// Distinct separately provisioned capabilities; disabled without both secrets.
export class QualificationAuth extends WorkerEntrypoint {
  async authorize(proof, action) {
    if (this.env.CASE_MODE !== 'synthetic' || !['register', 'match'].includes(action)) return false;
    const register = this.env.CASE_REGISTER_TOKEN, match = this.env.CASE_MATCH_TOKEN;
    if (!capability(register) || !capability(match) || await equalSecret(register, match)) return false;
    return equalSecret(proof, action === 'register' ? register : match);
  }
}
export class QualificationReceipt extends WorkerEntrypoint {
  async current() {
    if (this.env.CASE_MODE !== 'synthetic') return null;
    const whoami = (_scope, cookie) => this.env.KRATOS.fetch(new Request('http://127.0.0.1:8788/sessions/whoami', { headers: { cookie, 'cache-control': 'no-store' } }));
    return projectVerifiedSyntheticReceipt({ input: this.env.CASE_INPUT, scopes: this.env.CASE_SCOPE, authority: new SessionAuthority(this.env.SESSIONS, whoami) });
  }
}
export class QualificationRegistration extends WorkerEntrypoint {
  async register(proof) {
    if (this.env.CASE_MODE !== 'synthetic') return false;
    return this.env.CASE_STORE.getByName('qualification-case').register(proof);
  }
}
// The readback binding is private and exclusively granted to KratosRaceCase.
export class QualificationRecord extends WorkerEntrypoint {
  async read() {
    if (this.env.CASE_MODE !== 'synthetic') return null;
    return this.env.CASE_STORE.getByName('qualification-case').read();
  }
}
export default { fetch() { return new Response(null, { status: 404 }); } };
