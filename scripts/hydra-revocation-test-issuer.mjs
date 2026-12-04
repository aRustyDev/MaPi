// Test-only wrapper: pause the final real authority check after a refresh's
// synchronous Hydra transaction commits but before its response is released.
import { Issuer as ProductionIssuer, HydraIssuer } from '../src/workers/hydra-issuer/worker.js';
export { HydraIssuer };
export { default } from '../src/workers/hydra-issuer/worker.js';
export class Issuer extends ProductionIssuer {
  constructor(ctx, env) {
    // Keep the actual service binding for ordinary calls. Faults are injected
    // only into a second post-commit adapter call in this test subclass.
    const actual = env.HYDRA_SESSION_AUTHORITY;
    let fault = null;
    const authority = { async verify(identity) {
      if (fault === 'throw') throw new Error('injected authority binding exception');
      if (fault === 'unavailable') return 'unavailable';
      return actual.verify(identity);
    } };
    super(ctx, { ...env, HYDRA_SESSION_AUTHORITY: authority });
    this.setTestAuthorityFault = value => { fault = value; };
  }
  armPostCommitGate(outcome = 'pass') {
    if (!['pass', 'unavailable', 'throw'].includes(outcome)) throw new Error('unsupported fixture outcome');
    let release;
    const promise = new Promise(resolve => { release = resolve; });
    this.postCommitGate = { promise, release, checks: 0, arrived: false, outcome, observed: null };
  }
  gateArrived() { return this.postCommitGate?.arrived === true; }
  gateObserved() { return this.postCommitGate?.observed ?? null; }
  releasePostCommitGate() { this.postCommitGate?.release(); this.postCommitGate = null; }
  async verifyAuthority(identity) {
    const result = await super.verifyAuthority(identity);
    const gate = this.postCommitGate;
    if (gate && ++gate.checks === 2) {
      gate.arrived = true;
      gate.observed = result;
      await gate.promise;
      if (gate.outcome !== 'pass') {
        this.setTestAuthorityFault(gate.outcome);
        try { return await super.verifyAuthority(identity); }
        finally { this.setTestAuthorityFault(null); }
      }
    }
    return result;
  }
}
