// Local synthetic fixture. This Worker must never be deployed.
import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';
import app, { NextgenApplication as Application, ProjectRegistry } from '../../../worker/app.js';
import { TalosProject } from '../../workers/talos/runtime.mjs';
import { TalosMachine } from '../../workers/talos/machine.mjs';
import { changeFixtureKey } from '../../workers/talos/staging-keys/control.mjs';
import MachinePermission from '../keto-sqlite-do/machine-fixture/worker.js';
import { KetoGraph } from '../keto-sqlite-do/worker.js';
export { ProjectRegistry, TalosProject, MachinePermission, KetoGraph };
export { TalosMachine };

export class Control extends DurableObject {
  tenants = new Map(); reads = 0;
  set(project, tenant) { this.tenants.set(project, tenant); }
  resolve(projectId) { const tenantId = this.tenants.get(projectId); return tenantId ? { projectId, tenantId } : null; }
  state() { return { reads: this.reads }; }
  read() { this.reads++; }
}
export class TenantFixture extends WorkerEntrypoint {
  resolve(projectId) { return this.env.CONTROL.getByName('fixture').resolve(projectId); }
}
export class NextgenApplication extends Application {
  measuringIdentity = false;
  identityCalls = 0;
  projectId() { if (this.measuringIdentity) this.identityCalls++; return super.projectId(); }
  identityReadCost() {
    const sql = this.ctx.storage.sql;
    const catalog = sql.exec("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'mapi_project'");
    catalog.toArray();
    const row = sql.exec('SELECT project_id FROM mapi_project');
    row.toArray();
    return { calls: this.identityCalls, catalogRowsRead: catalog.rowsRead, projectRowsRead: row.rowsRead };
  }
  // Synthetic-only simulation of a previously moved, active owner.
  markMoved(moveId, state) {
    if (!['active', 'frozen'].includes(state)) throw Error('invalid fixture owner state');
    const result = this.ctx.storage.sql.exec("UPDATE mapi_owner_fence SET move_id = ?, state = ? WHERE singleton = 1", moveId, state);
    if (result.rowsWritten !== 1) throw Error('fixture owner missing');
  }
  async machineProjectStatus(route, eligibility) {
    const control = this.env.CONTROL.getByName('fixture');
    this.identityCalls = 0;
    this.measuringIdentity = true;
    let result;
    try { result = await super.machineProjectStatus(route, eligibility); }
    finally { this.measuringIdentity = false; }
    if (result.decision === 'allow') await control.read();
    return result;
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), path = url.pathname;
    const control = env.CONTROL.getByName('fixture');
    if (path === '/__fixture/health') return new Response('ok');
    if (path === '/__fixture/route') return Response.json(await env.PROJECT_REGISTRY.getByName('projects').resolve(url.origin));
    if (path === '/__fixture/identity-cost') {
      const route = await env.PROJECT_REGISTRY.getByName('projects').resolveMachine(url.origin);
      return Response.json(await env.NEXTGEN_APPLICATION.getByName(route.object_name).identityReadCost());
    }
    if (path === '/__fixture/evidence') {
      const registry = env.PROJECT_REGISTRY.getByName('projects');
      try {
        const registryEvidence = await registry.machineEvidence();
        const route = await registry.resolveMachine(url.origin);
        const owner = env.NEXTGEN_APPLICATION.getByName(route.object_name);
        const ownerEvidence = await owner.machineEvidence(route.project_id, url.origin);
        return Response.json({ registry: registryEvidence, owner: ownerEvidence });
      } catch { return new Response(null, { status: 503 }); }
    }
    if (path.startsWith('/__fixture/')) {
      const body = request.method === 'POST' ? await request.json() : {};
      if (path === '/__fixture/mark-moved') { await env.NEXTGEN_APPLICATION.getByName('application').markMoved(body.moveId ?? 'fixture-move', body.state ?? 'active'); return new Response(null, { status: 204 }); }
      if (path === '/__fixture/map') { await control.set(body.project, body.tenant); return new Response(null, { status: 204 }); }
      if (path === '/__fixture/arm-outage') return Response.json(await env.OUTAGE_CONTROL.arm(body.project, body.kind));
      if (path === '/__fixture/observe-outage') return Response.json(await env.OUTAGE_CONTROL.observe(body.project, body.receipt));
      if (path === '/__fixture/clear-outage') return Response.json(await env.OUTAGE_CONTROL.clear(body.project, body.receipt));
      if (path === '/__fixture/arm-generation') return Response.json(await env.HOLD_CONTROL.arm(body.project, body.keyId));
      if (path === '/__fixture/observe-generation') return Response.json(await env.HOLD_CONTROL.observe(body.project, body.receipt));
      if (path === '/__fixture/release-generation') return Response.json(await env.HOLD_CONTROL.release(body.project, body.receipt));
      if (path === '/__fixture/keys') {
        const result = await changeFixtureKey(env, body.operation, body.input);
        return result.status === 204 ? new Response(null, { status: 204 }) : Response.json(result, { status: result.status });
      }
      if (path === '/__fixture/state') return Response.json(await control.state());
      if (path === '/__fixture/grant') {
        const graph = env.GRAPH.getByName(JSON.stringify([body.tenant, body.project]));
        const result = await graph.patch([{ action: body.grant === false ? 'delete' : 'insert', relation_tuple: { namespace: 'Project', object: body.project, relation: 'readers', subject_set: { namespace: 'User', object: body.actor } } }]);
        return new Response(null, { status: result.status });
      }
      if (path === '/__fixture/talos') {
        const project = env.TALOS_PROJECTS.getByName(body.project);
        const result = await project.handle({ project: body.project, method: 'POST', url: body.path, body: btoa(JSON.stringify(body.payload ?? {})) });
        return new Response(result.status === 204 ? null : Uint8Array.fromBase64(result.body), { status: result.status, headers: result.headers ?? {} });
      }
      return new Response(null, { status: 404 });
    }
    return app.fetch(request, env, ctx);
  },
};
