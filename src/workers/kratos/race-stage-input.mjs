import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';
import { SessionAuthority } from './session-authority.mjs';
import { resolvePrototypeScope } from './prototype-scope.mjs';
import { sameScope } from './scoped-browser.mjs';
import { stageALane } from './stage-a-lanes.mjs';

const uuid = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const handleValid = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
const deadline = async (operation, ms) => {
  let timer;
  try { return await Promise.race([operation(),new Promise((_,reject) => { timer = setTimeout(() => reject(new Error('input unavailable')),ms); })]); }
  finally { clearTimeout(timer); }
};

// Private synthetic case only. The raw handle lives in this instance's memory,
// never its SQLite storage; restart or eviction invalidates the pin.
export class StageRaceInput extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.pinValue = null; this.pinSequence = 0; }
  async scope() {
    if (this.env.CASE_MODE !== 'synthetic' || !['primary', 'secondary'].includes(this.env.CASE_LANE)) return null;
    const expected = stageALane(this.env.CASE_LANE).scope;
    const scope = await resolvePrototypeScope(new Request(expected.origin), this.env.REGISTRY.getByName('projects'), this.env.BINDINGS.getByName('private'));
    return sameScope(scope, expected) ? scope : null;
  }
  async verify(handle) {
    if (!uuid(this.env.CASE_SESSION_ID) || !uuid(this.env.CASE_IDENTITY_ID) || !handleValid(handle)) return null;
    const before = await deadline(() => this.scope(),1000);
    if (!before) return null;
    const whoami = (_scope, cookie) => this.env.KRATOS.fetch(new Request('http://127.0.0.1:8788/sessions/whoami', {headers:{cookie,'cache-control':'no-store'}}));
    const result = await deadline(() => new SessionAuthority(this.env.SESSIONS, whoami).authenticate(before, handle),2500);
    if (result.status !== 'active' || result.session?.id !== this.env.CASE_SESSION_ID || result.session.identity?.id !== this.env.CASE_IDENTITY_ID || result.session.identity.state !== 'active') return null;
    const after = await deadline(() => this.scope(),1000);
    return after && sameScope(before, after) ? after : null;
  }
  async pin(proof, handle) {
    try {
      const ttl = Number(this.env.CASE_PIN_TTL_MS);
      if (this.env.CASE_MODE !== 'synthetic' || typeof proof !== 'string' || !proof || proof.length > 1024 || !Number.isSafeInteger(ttl) || ttl < 100 || ttl > 10000 || this.pinValue) return false;
      if (await deadline(() => this.env.INPUT_AUTH.authorize(proof, 'pin'),1000) !== true) return false;
      const scope = await this.verify(handle);
      if (!scope || this.pinValue) return false;
      const identity = ++this.pinSequence;
      this.pinValue = {identity, scope, handle, expires:Date.now()+ttl};
      setTimeout(() => { if (this.pinValue?.identity === identity) this.pinValue = null; },ttl);
      return true;
    } catch { return false; }
  }
  async current() {
    const pin = this.pinValue;
    try {
      if (!pin || Date.now() >= pin.expires) { this.pinValue = null; return null; }
      const scope = await this.verify(pin.handle);
      if (!scope || this.pinValue !== pin || Date.now() >= pin.expires || !sameScope(scope,pin.scope)) { if (this.pinValue === pin) this.pinValue = null; return null; }
      return {scope,handle:pin.handle};
    } catch { if (this.pinValue === pin) this.pinValue = null; return null; }
  }
  async currentScope() {
    const current = await this.current();
    return current ? {synthetic:true,scope:current.scope} : null;
  }
}
// Named private bindings only; no fetch route or caller-selected scope.
const store = env => env.CASE_INPUT_STORE.getByName('qualification-case');
export class StageRacePin extends WorkerEntrypoint { pin(proof, handle) { return store(this.env).pin(proof, handle); } }
export class StageRaceFixedInput extends WorkerEntrypoint { current() { return store(this.env).current(); } }
export class StageRaceFixedScope extends WorkerEntrypoint { current() { return store(this.env).currentScope(); } }
export default { fetch() { return new Response(null,{status:404}); } };
