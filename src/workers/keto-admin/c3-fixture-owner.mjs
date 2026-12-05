// This class can also be used as the base of another private fixture subclass.
import app, { NextgenApplication as ProductOwner, ProjectRegistry } from '../../../worker/phase1-owner.js';
import { seedC3Users, activateC3EarlierPolicy } from './c3-fixture.mjs';
export { ProjectRegistry };
export default app;
const encoder = new TextEncoder();
function authorize(env, supplied) {
  const expected = env.MAPI_C3_FIXTURE_TOKEN;
  const a = encoder.encode(typeof supplied === 'string' ? supplied : '');
  const b = encoder.encode(typeof expected === 'string' ? expected : '');
  if (typeof expected !== 'string' || expected.length < 32 || a.length !== b.length || !crypto.subtle.timingSafeEqual(a,b)) throw Error('C3 fixture denied');
}
export class NextgenApplication extends ProductOwner {
  c3SeedUsers(token, route) { authorize(this.env, token); return seedC3Users(this.ctx.storage, this.env, route); }
  c3EarlierPolicy(token, route) { authorize(this.env, token); return activateC3EarlierPolicy(this.ctx.storage, this.env, route); }
}
