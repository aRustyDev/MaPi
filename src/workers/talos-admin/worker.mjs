import { WorkerEntrypoint } from 'cloudflare:workers';
import fallback, { ProjectRegistry } from '../../../worker/phase1-owner.js';
import { NextgenApplication } from './owner.mjs';
import { lifecyclePath, handleLifecycle, control, reconcile } from './ingress.mjs';
export { ProjectRegistry };
export { NextgenApplication };
export default { fetch(request,env,ctx) {
  const url=new URL(request.url);
  return lifecyclePath(url.pathname) ? handleLifecycle(request,env,ctx) : fallback.fetch(request,env,ctx);
} };
// Private service RPC only; the owner validates the independent control token.
export class TalosAdminControl extends WorkerEntrypoint {
  grant(fixture,token,principal,action,allowed) { return control(this.env,fixture,token,principal,action,allowed); }
  reconcile(fixture,token) { return reconcile(this.env,fixture,token); }
}
