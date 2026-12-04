// Local-only harness: fixture identities stand in for verified caller/routing state.
import { createPermissionAdapter } from '../../../worker/permission-adapter.js';
export { KetoGraph } from './worker.js';

const identities = {
  alpha: { tenantId: 'tenant-a', projectId: 'project-a', principalId: 'alice' },
  bob: { tenantId: 'tenant-a', projectId: 'project-a', principalId: 'bob' },
  beta: { tenantId: 'tenant-a', projectId: 'project-b', principalId: 'alice' },
  gamma: { tenantId: 'tenant-b', projectId: 'project-a', principalId: 'alice' },
  delta: { tenantId: 'a:b', projectId: 'c', principalId: 'alice' },
  epsilon: { tenantId: 'a', projectId: 'b:c', principalId: 'alice' },
};
const graphName = ({ tenantId, projectId }) => JSON.stringify([tenantId, projectId]);
const owner = (resourceId, principalId) => ({ namespace: 'File', object: resourceId, relation: 'owners', subject_set: { namespace: 'User', object: principalId } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/health' && request.method === 'GET') return new Response('ok');
    const caller = identities[request.headers.get('x-test-identity')];
    if (!caller) return new Response(null, { status: 400 });
    let input;
    try { input = await request.json(); } catch { return new Response(null, { status: 400 }); }
    const stub = env.GRAPH.getByName(graphName(caller));
    if (url.pathname === '/fixture/seed-policy' && request.method === 'POST') {
      const tuples = [
        owner('design', 'alice'),
        { ...owner('design', 'alice'), relation: 'viewers' },
        { ...owner('design', 'bob'), relation: 'viewers' },
      ];
      const result = await stub.patch(tuples.map(relation_tuple => ({ action: 'insert', relation_tuple })), null);
      return new Response(null, { status: result.status });
    }
    if (url.pathname === '/fixture/seed-opl' && request.method === 'POST') {
      // Fixed synthetic data only; this fixture entry point is never deployed.
      const tuples = [
        { namespace: 'File', object: 'design', relation: 'parents', subject_set: { namespace: 'Folder', object: 'root' } },
        { namespace: 'Folder', object: 'root', relation: 'viewers', subject_set: { namespace: 'Group', object: 'staff', relation: 'members' } },
        { namespace: 'Group', object: 'staff', relation: 'members', subject_set: { namespace: 'User', object: 'alice' } },
      ];
      const result = await stub.patch(tuples.map(relation_tuple => ({ action: 'insert', relation_tuple })), null);
      return new Response(null, { status: result.status });
    }
    if (url.pathname === '/fixture/grant' && request.method === 'POST') {
      const action = input.grant ? 'insert' : 'delete';
      const result = await stub.patch([{ action, relation_tuple: owner('design', caller.principalId) }], null);
      return new Response(null, { status: result.status });
    }
    if (url.pathname !== '/fixture/check' || request.method !== 'POST') return new Response(null, { status: 404 });
    const check = createPermissionAdapter({
      actions: ['read'],
      decide: async ({ resourceType, resourceId, principalId, action }) => {
        if (resourceType !== 'file' || action !== 'read') return 'unavailable';
        const tuple = { ...owner(resourceId, principalId), relation: 'view' };
        const result = await stub.check(tuple, input.fault ? 'read' : null);
        if (result.status !== 200 || typeof result.allowed !== 'boolean') return 'unavailable';
        return result.allowed ? 'allow' : 'deny';
      },
    });
    const decision = await check(caller, input.target, { signal: request.signal });
    return Response.json({ decision }, { status: decision === 'unavailable' ? 503 : 200 });
  },
};
