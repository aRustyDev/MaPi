// Local synthetic fixture. This Worker must never be deployed.
import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';
import app, { NextgenApplication as Application, ProjectRegistry } from '../../../worker/app.js';
import { handleMachineIngress } from '../../../worker/machine-ingress.js';
import { TalosProject } from '../../workers/talos/runtime.mjs';
import { TalosMachine } from '../../workers/talos/machine.mjs';
import MachinePermission from '../keto-sqlite-do/machine-fixture/worker.js';
import { KetoGraph } from '../keto-sqlite-do/worker.js';
export { ProjectRegistry, TalosProject, TalosMachine, MachinePermission, KetoGraph };

export class Control extends DurableObject {
  tenants = new Map(); armed = false; waiting = false; release = null; reads = 0;
  set(project, tenant) { this.tenants.set(project, tenant); }
  resolve(projectId) { const tenantId = this.tenants.get(projectId); return tenantId ? { projectId, tenantId } : null; }
  arm() { this.armed = true; }
  state() { return { waiting: this.waiting, reads: this.reads }; }
  async beforeCheck() {
    if (!this.armed) return;
    this.armed = false; this.waiting = true;
    await new Promise(resolve => { this.release = resolve; });
    this.waiting = false;
  }
  unblock() { this.release?.(); this.release = null; }
  read() { this.reads++; }
}
export class TenantFixture extends WorkerEntrypoint {
  resolve(projectId) { return this.env.CONTROL.getByName('fixture').resolve(projectId); }
}
export class NextgenApplication extends Application {
  async machineProjectStatus(route, eligibility) {
    const control = this.env.CONTROL.getByName('fixture');
    await control.beforeCheck();
    const result = await super.machineProjectStatus(route, eligibility);
    if (result.decision === 'allow') await control.read();
    return result;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), path = url.pathname;
    const control = env.CONTROL.getByName('fixture');
    if (path === '/__fixture/health') return new Response('ok');
    if (path.startsWith('/__fixture/')) {
      const body = request.method === 'POST' ? await request.json() : {};
      if (path === '/__fixture/map') { await control.set(body.project, body.tenant); return new Response(null, { status: 204 }); }
      if (path === '/__fixture/arm') { await control.arm(); return new Response(null, { status: 204 }); }
      if (path === '/__fixture/release') { await control.unblock(); return new Response(null, { status: 204 }); }
      if (path === '/__fixture/state') return Response.json(await control.state());
      if (path === '/__fixture/grant') {
        const graph = env.GRAPH.getByName(JSON.stringify([body.tenant, body.project]));
        const result = await graph.patch([{ action: 'insert', relation_tuple: { namespace: 'Project', object: body.project, relation: 'readers', subject_set: { namespace: 'User', object: body.actor } } }]);
        return new Response(null, { status: result.status });
      }
      if (path === '/__fixture/talos') {
        const project = env.TALOS_PROJECTS.getByName(body.project);
        const result = await project.handle({ project: body.project, method: 'POST', url: body.path, body: btoa(JSON.stringify(body.payload ?? {})) });
        return new Response(result.status === 204 ? null : Uint8Array.fromBase64(result.body), { status: result.status, headers: result.headers ?? {} });
      }
      return new Response(null, { status: 404 });
    }
    if (path === '/_mapi/machine/project/status') return handleMachineIngress(request, env);
    return app.fetch(request, env);
  },
};
