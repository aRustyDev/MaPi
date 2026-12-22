// Local-only subclass; never deploy this Worker.
import { TalosProject as Base } from '../../workers/talos/runtime.mjs';
import { authorityEvidence } from './authority-evidence.mjs';
export { TalosMachine } from '../../workers/talos/machine.mjs';
export { default } from '../../workers/talos/worker.mjs';
export class TalosProject extends Base {
  #observationBoot = crypto.randomUUID();
  #revokeCheckpoint = null;
  handleAuthorizedRevoke(request, principal) {
    const result = super.handleAuthorizedRevoke(request, principal);
    if (result.status === 204) this.#revokeCheckpoint = this.ctx.storage.sql.exec('SELECT total_changes() AS count').one().count;
    return result;
  }
  async continuityEvidence() {
    if (this.env.MAPI_LOCAL_CONTINUITY !== '1') throw Error('Disabled');
    return { ...await authorityEvidence(this.ctx.storage, this.#observationBoot),
      project: this.ctx.id.name, alarm: await this.ctx.storage.getAlarm() };
  }
  async evidence() { return { ...await authorityEvidence(this.ctx.storage, this.#observationBoot), revokeCheckpoint: this.#revokeCheckpoint }; }
}
