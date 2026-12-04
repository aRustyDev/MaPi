// Local-only test proxy. This Worker is never deployed.
import { MachineGraph } from './worker.js';
export { MachinePermission, FixtureControl } from './worker.js';
export class TestGraph extends MachineGraph {
  logFence(label) {
    if (label !== 'before' && label !== 'after') throw Error('Invalid test fence');
    console.log(label === 'before' ? 'MAPI_KETO_TEST_FENCE_BEFORE' : 'MAPI_KETO_TEST_FENCE_AFTER');
  }
  poison() {
    const sql = this.ctx.storage.sql;
    for (const name of ['tuples_lookup', 'tuples_subject_id', 'tuples_subject_set']) sql.exec(`DROP INDEX IF EXISTS ${name}`);
    sql.exec("INSERT INTO tuples (key, tuple) VALUES ('fixture-poison', 'invalid-json')");
  }
  repair() { this.ctx.storage.sql.exec("DELETE FROM tuples WHERE key = 'fixture-poison'"); }
  snapshot() { const sql = this.ctx.storage.sql; return { schema: sql.exec("SELECT type,name,sql FROM sqlite_schema ORDER BY type,name").toArray(), changes: sql.exec('SELECT total_changes() AS n').one().n }; }
}
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === '/health') return new Response('ok');
    const data = await request.json();
    if (path === '/check') return Response.json(await env.PERMISSION.decide(data));
    if (path === '/grant') return Response.json(await env.CONTROL.setGrant(data.index, data.grant));
    if (path === '/poison' || path === '/repair') { await env.GRAPH.getByName(JSON.stringify([data.tenantId, data.projectId]))[path.slice(1)](); return Response.json('ok'); }
    if (path === '/log-fence' && ['before', 'after'].includes(data.label)) { await env.GRAPH.getByName(JSON.stringify([data.tenantId, data.projectId])).logFence(data.label); return Response.json('ok'); }
    if (path === '/snapshot') return Response.json(await env.GRAPH.getByName(JSON.stringify([data.tenantId, data.projectId])).snapshot());
    return new Response(null, { status: 404 });
  },
};
