import { WorkerEntrypoint } from 'cloudflare:workers';
import { readEvidence } from './evidence.js';
export { default, NextgenApplication, ProjectRegistry, RelocationCoordinator } from '../../../worker/app.js';

// Available only to a caller with this named private service binding.
export class MachineEvidence extends WorkerEntrypoint {
  read(projectId) { return readEvidence(this.env, projectId); }
}
