import { WorkerEntrypoint } from 'cloudflare:workers';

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
    const project = input?.project;
    if (typeof project !== 'string' || !project || project.length > 512) return { decision: 'deny' };
    try {
      return await this.env.PROJECTS.getByName(project)[method](input);
    } catch {
      return { decision: 'unavailable' };
    }
  }
}
