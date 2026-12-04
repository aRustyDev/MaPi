import { WorkerEntrypoint } from 'cloudflare:workers';
import { resolvePrototypeScope } from '../prototype-scope.mjs';

// Project ID is only a selector. The stored binding supplies the origin and
// the registry independently verifies the active route and its generation.
export class OperatorRoutes extends WorkerEntrypoint {
  async resolve(projectId) {
    if (typeof projectId !== 'string' || !projectId || projectId.length > 512) return null;
    try {
      const bindings = this.env.BINDINGS.getByName('private');
      const row = await bindings.lookup(projectId);
      if (!row || row.project_id !== projectId || typeof row.origin !== 'string') return null;
      const scope = await resolvePrototypeScope(new Request(row.origin), this.env.REGISTRY.getByName('projects'), bindings);
      return scope.projectId === projectId ? scope : null;
    } catch { return null; }
  }
}
export default { fetch() { return new Response(null,{status:404}); } };
