// Local test-only service boundary. Never included in either release Worker.
import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';

export class AuthorityGate extends DurableObject {
  armPostCommitGate(outcome) {
    if (this.gate || !['pass', 'unavailable', 'throw', 'timeout'].includes(outcome)) throw new Error('invalid or already armed gate');
    let release;
    const promise = new Promise(resolve => { release = resolve; });
    this.gate = { outcome, checks: 0, arrived: false, observed: null, promise, release };
  }
  gateArrived() { return this.gate?.arrived === true; }
  gateObserved() { return this.gate?.observed ?? null; }
  releasePostCommitGate() { const gate = this.gate; this.gate = null; gate?.release(); return gate?.startedAt ? Date.now() - gate.startedAt : null; }
  async afterAuthority(result, startedAt) {
    const gate = this.gate;
    if (!gate || ++gate.checks !== 2) return result;
    gate.arrived = true; gate.observed = result; gate.startedAt = startedAt;
    await gate.promise;
    if (gate.outcome === 'throw') throw new Error('synthetic authority binding exception');
    if (gate.outcome === 'unavailable') return 'unavailable';
    return result;
  }
}

export class AuthorityProxy extends WorkerEntrypoint {
  async verify(identity) {
    const startedAt = Date.now();
    const result = await this.env.REAL_AUTHORITY.verify(identity);
    return await this.env.GATE.getByName('qualification').afterAuthority(result, startedAt);
  }
}
export default { fetch() { return new Response(null, { status: 404 }); } };
