import { WorkerEntrypoint } from 'cloudflare:workers';
import { decideProjectRead } from './adapter.js';
export { KetoGraph } from '../worker.js';

// No HTTP API: only a trusted caller may use this service binding.
export default class MachinePermissionFixture extends WorkerEntrypoint {
  decide(input) { return decideProjectRead(this.env.GRAPH, input); }
}
