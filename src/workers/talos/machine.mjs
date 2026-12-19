import { WorkerEntrypoint } from 'cloudflare:workers';
import { observeAuthority } from './authority-observation.mjs';

// Bind only from trusted MaPi callers that resolve a globally unique project
// through the registry. These methods have no credential-selected routing.
export class TalosMachine extends WorkerEntrypoint {
  verifyMachine(input) {
    return this.#call('verifyMachine', input);
  }

  checkMachineGeneration(input) {
    return this.#call('checkMachineGeneration', input);
  }

  async #call(method, input) {
    return observeAuthority(this.env.TALOS_AUTHORITY_OBSERVATION === '1', method, async () => {
      const project = input?.project;
      if (typeof project !== 'string' || !project || project.length > 512) return { decision: 'deny' };
      try {
        return await this.env.PROJECTS.getByName(project)[method](input);
      } catch {
        return { decision: 'unavailable' };
      }
    });
  }
}
