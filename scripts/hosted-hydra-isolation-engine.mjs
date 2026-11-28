import engine, { HydraIssuer as BaseIssuer, HydraSessionFence as BaseFence } from '../worker/hydra.js';
import { hydraFenceName } from '../worker/hydra-fence-key.js';
// Disposable proof namespace only. The controlling app keeps this binding private.
export class HydraSessionFence extends BaseFence {
  async cleanupProof() {
    const state=this.state();
    if(!state.closed || !state.cleanup_done) throw Error('cleanup still pending');
    await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); return true;
  }
}
export class HydraIssuer extends BaseIssuer {
  async proofFence({identity,operation,grant}) {
    if(!identity || identity.issuer!==this.env.HYDRA_ISSUER || !/^[A-Za-z0-9_-]{1,128}$/.test(identity.projectId) || !/^[A-Za-z0-9_-]{1,128}$/.test(identity.userId) || !/^[A-Za-z0-9_-]{1,128}$/.test(identity.sessionId)) throw Error('invalid synthetic identity');
    const fence=this.env.HYDRA_FENCES.getByName(hydraFenceName(identity));
    if(operation==='link' && /^sess_big_[a-f0-9]{32}_[0-9]{4}$/.test(identity.sessionId) && /^grant_big_[a-f0-9]{32}_[0-9]{4}$/.test(grant)) return fence.linkGrant(grant);
    if(operation==='close') return fence.close(identity.sessionId);
    if(operation==='state') return fence.state();
    if(operation==='purge') return fence.cleanupProof();
    throw Error('invalid proof operation');
  }
}
export default engine;
