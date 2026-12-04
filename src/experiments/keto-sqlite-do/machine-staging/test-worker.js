// Local-only test proxy. This Worker is never deployed.
import { MachineGraph } from './worker.js';
export { MachinePermission, FixtureControl } from './worker.js';
export class TestGraph extends MachineGraph {
  snapshot() { const sql = this.ctx.storage.sql; return { schema: sql.exec("SELECT type,name,sql FROM sqlite_schema ORDER BY type,name").toArray(), changes: sql.exec('SELECT total_changes() AS n').one().n }; }
}
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === '/health') return new Response('ok');
    const data = await request.json();
    if (path === '/check') return Response.json(await env.PERMISSION.decide(data));
    if (path === '/grant') return Response.json(await env.CONTROL.setGrant(data.index, data.grant));
    if (path === '/snapshot') return Response.json(await env.GRAPH.getByName(JSON.stringify([data.tenantId, data.projectId])).snapshot());
    return new Response(null, { status: 404 });
  },
};
