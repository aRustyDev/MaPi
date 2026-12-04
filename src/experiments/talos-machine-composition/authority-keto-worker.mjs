// Local-only subclass; never deploy this Worker.
import { MachineGraph as Base } from '../keto-sqlite-do/machine-staging/worker.js';
import { authorityEvidence } from './authority-evidence.mjs';
export { MachinePermission, FixtureControl, default } from '../keto-sqlite-do/machine-staging/worker.js';
export class MachineGraph extends Base {
  #observationBoot = crypto.randomUUID();
  evidence() { return authorityEvidence(this.ctx.storage, this.#observationBoot); }
}
