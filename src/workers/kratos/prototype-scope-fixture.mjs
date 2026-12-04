// LOCAL TEST FIXTURE ONLY. It has unauthenticated test-only provisioning RPCs.
import { DurableObject } from 'cloudflare:workers';
import { ProjectRegistry } from '../../../worker/registry.js';
import { PrototypeScopeBindings, resolvePrototypeScope, ScopeUnavailable } from './prototype-scope.mjs';

export class FixtureRegistry extends ProjectRegistry {
  resetGeneration(origin) { this.ctx.storage.sql.exec('UPDATE project_routes SET generation = 1 WHERE origin = ?', origin); }
  bump(origin) { this.ctx.storage.sql.exec('UPDATE project_routes SET generation = generation + 1 WHERE origin = ?', origin); }
}
export class FixtureOwner extends DurableObject {
  prepare(projectId) { this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS fixture_identity (project_id TEXT NOT NULL)'); this.ctx.storage.sql.exec('DELETE FROM fixture_identity'); this.ctx.storage.sql.exec('INSERT INTO fixture_identity VALUES (?)', projectId); }
  provisioningAttestation(origin, objectName, generation) { return { projectId: this.ctx.storage.sql.exec('SELECT project_id FROM fixture_identity').one().project_id, origin, objectName, generation, objectId: this.ctx.id.toString() }; }
  activateProvisioning() {}
}
export class FixtureBindings extends PrototypeScopeBindings {
  seed(projects, organizations) {
    this.ctx.storage.transactionSync(() => {
      for (const row of organizations) this.ctx.storage.sql.exec('INSERT INTO scope_organizations VALUES (?, ?, ?, ?)', ...row);
      for (const row of projects) this.ctx.storage.sql.exec('INSERT INTO scope_projects VALUES (?, ?, ?, ?, ?)', ...row);
    });
  }
}
function check(value, label) { if (!value) throw new Error(label); }
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path !== '/run' && path !== '/verify') return new Response(null, {status: 404});
    try {
      const registry = env.REGISTRY.getByName('projects'), binding = env.BINDINGS.getByName('private');
      if (path === '/verify') {
        const scope = await resolvePrototypeScope(new Request('https://a.example.invalid/login'), registry, binding);
        check(scope.projectId === 'proj_a' && scope.orgId === 'org-a' && scope.database === 'db-a', 'persisted scope');
        return Response.json({ok:true});
      }
      const items = [
        ['https://a.example.invalid','proj_a','owner-a'],
        ['https://sibling.example.invalid','proj_sibling','owner-sibling'],
        ['https://foreign.example.invalid','proj_foreign','owner-foreign'],
        ['https://unconfigured.example.invalid','proj_unconfigured','owner-unconfigured'],
        ['https://stale.example.invalid','proj_stale','owner-stale'],
        ['https://race.example.invalid','proj_race','owner-race'],
      ];
      for (const [origin,project,owner] of items) {
        await registry.reserve(origin,owner);
        await env.NEXTGEN_APPLICATION.getByName(owner).prepare(project);
        await registry.activate(origin,owner,project);
      }
      await registry.reserve('https://pending.example.invalid','owner-pending');
      await binding.seed([
        ['proj_a','org-a',items[0][0],'owner-a',1], ['proj_sibling','org-a',items[1][0],'owner-sibling',1],
        ['proj_foreign','org-b',items[2][0],'owner-foreign',1], ['proj_stale','org-a',items[4][0],'owner-stale',2],
        ['proj_race','org-a',items[5][0],'owner-race',1],
      ], [['org-a','db-a','default',1], ['org-b','db-b','default',1]]);
      const req = origin => new Request(origin + '/login?org=org-b', {method:'POST', headers:{'x-project-id':'proj_foreign','x-org-id':'org-b','x-forwarded-host':'foreign.example.invalid'}, body:'{"org":"org-b","project":"proj_foreign"}'});
      const a = await resolvePrototypeScope(req(items[0][0]),registry,binding);
      const sibling = await resolvePrototypeScope(req(items[1][0]),registry,binding);
      const foreign = await resolvePrototypeScope(req(items[2][0]),registry,binding);
      check(a.projectId === 'proj_a' && a.orgId === 'org-a' && a.database === 'db-a' && a.origin === items[0][0] && a.objectName === 'owner-a' && a.generation === 1 && a.schemaId === 'default' && a.schemaVersion === 1, 'route or body scope');
      check(sibling.orgId === a.orgId && sibling.database === a.database && sibling.projectId !== a.projectId, 'sibling scope');
      check(foreign.orgId === 'org-b' && foreign.database === 'db-b', 'foreign scope');
      const denied = async (origin, bindings = binding) => { try { await resolvePrototypeScope(req(origin),registry,bindings); throw new Error('unexpected allow'); } catch (error) { if (!(error instanceof ScopeUnavailable)) throw error; } };
      await denied('https://missing.example.invalid'); await denied('https://pending.example.invalid');
      await denied(items[3][0]); await denied(items[4][0]);
      const racing = { async lookup(projectId) { const row = await binding.lookup(projectId); await registry.bump(items[5][0]); return row; } };
      await denied(items[5][0], racing);
      return Response.json({ok:true, cases:['sibling','foreign','spoofed request','missing','pending','unconfigured','stale binding','route changed during lookup']});
    } catch (error) { return Response.json({error: error.message}, {status:500}); }
  }
};
