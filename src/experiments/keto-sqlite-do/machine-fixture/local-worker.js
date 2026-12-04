// Local-only fixture, never deploy. HTTP selectors are synthetic test inputs.
import { decideProjectRead } from './adapter.js';
export { KetoGraph } from '../worker.js';
const caller = { tenantId: 'tenant-a', projectId: 'project-a', principalId: 'alice', action: 'project.read', resourceType: 'project', resourceId: 'project-a' };
const name = x => JSON.stringify([x.tenantId, x.projectId]);
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === '/health') return new Response('ok');
    const input = await request.json();
    if (path === '/grant' || path === '/revoke') {
      const graph = env.GRAPH.getByName(name(caller));
      const result = await graph.patch([{ action: path === '/grant' ? 'insert' : 'delete', relation_tuple: { namespace: 'Project', object: caller.projectId, relation: 'readers', subject_set: { namespace: 'User', object: caller.principalId } } }]);
      return new Response(null, { status: result.status });
    }
    return Response.json({ decision: await decideProjectRead(env.GRAPH, { ...caller, ...input }) });
  },
};
