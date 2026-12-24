// Local-only harness: fixture identities stand in for verified caller/routing state.
import { createPermissionAdapter } from '../../../worker/permission-adapter.js';
import { KetoGraph as Graph } from './worker.js';
import { emitScopedObservation, persistScopedWitness } from './scoped-observation.js';
import { FRAME } from './scoped-record-parser.mjs';
import { receiptDigest, settleWitness, syncWitness } from './scoped-settlement.js';

const emit = record => emitScopedObservation(value => console.log(FRAME + JSON.stringify(value)), record);

// This witness is confined to the synthetic local fixture.
export class KetoGraph extends Graph {
  async observedCheck(tuple, fault, trace) {
    // Separate graph-owned journal, read directly after shutdown by the test
    // process. The journal contains only an opaque reference and counts.
    const sql = this.ctx.storage.sql;
    const started = persistScopedWitness(async () => {
      sql.exec('CREATE TABLE IF NOT EXISTS local_access_witness (trace TEXT PRIMARY KEY, completed INTEGER NOT NULL, callbacks INTEGER NOT NULL, queries INTEGER NOT NULL)');
      sql.exec('INSERT INTO local_access_witness VALUES (?, 0, 0, 0)', trace);
      await syncWitness(this.ctx.storage, this.env.KETO_OBSERVER_CONTROL, 'graph');
    });
    emit({ event: 'keto.fixture.graph', trace, phase: 'dispatch' });
    const counts = { queries: 0, rows: 0, requestBytes: 0, callbacks: 0, memory: 0, initMs: 0, invokeMs: 0 };
    const result = await super.check(tuple, fault, undefined, counts);
    const finished = persistScopedWitness(async () => {
      sql.exec('UPDATE local_access_witness SET completed = 1, callbacks = ?, queries = ? WHERE trace = ?', counts.callbacks, counts.queries, trace);
      await syncWitness(this.ctx.storage, this.env.KETO_OBSERVER_CONTROL, 'graph');
    });
    settleWitness(this.ctx, 'graph', trace, async () => {
      const success = await Promise.all([started, finished]);
      if (!success.every(Boolean)) throw Error('incomplete graph write');
      return receiptDigest([trace, 1, counts.callbacks, counts.queries, this.ctx.id.toString()]);
    });
    emit({ event: 'keto.fixture.graph', trace, phase: 'return',
      outcome: result.status === 200 ? 'completed' : 'unavailable' });
    return result;
  }
}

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
    const stub = () => env.GRAPH.getByName(graphName(caller));
    if (url.pathname === '/fixture/seed-policy' && request.method === 'POST') {
      const tuples = [
        owner('design', 'alice'),
        { ...owner('design', 'alice'), relation: 'viewers' },
        { ...owner('design', 'bob'), relation: 'viewers' },
      ];
      const result = await stub().patch(tuples.map(relation_tuple => ({ action: 'insert', relation_tuple })), null);
      return new Response(null, { status: result.status });
    }
    if (url.pathname === '/fixture/seed-opl' && request.method === 'POST') {
      // Fixed synthetic data only; this fixture entry point is never deployed.
      const tuples = [
        { namespace: 'File', object: 'design', relation: 'parents', subject_set: { namespace: 'Folder', object: 'root' } },
        { namespace: 'Folder', object: 'root', relation: 'viewers', subject_set: { namespace: 'Group', object: 'staff', relation: 'members' } },
        { namespace: 'Group', object: 'staff', relation: 'members', subject_set: { namespace: 'User', object: 'alice' } },
      ];
      const result = await stub().patch(tuples.map(relation_tuple => ({ action: 'insert', relation_tuple })), null);
      return new Response(null, { status: result.status });
    }
    if (url.pathname === '/fixture/grant' && request.method === 'POST') {
      const action = input.grant ? 'insert' : 'delete';
      const result = await stub().patch([{ action, relation_tuple: owner('design', caller.principalId) }], null);
      return new Response(null, { status: result.status });
    }
    if (url.pathname !== '/fixture/check' || request.method !== 'POST') return new Response(null, { status: 404 });
    const observing = env.KETO_INGRESS_OBSERVE === '1';
    const trace = observing ? crypto.randomUUID() : '';
    let lookups = 0, dispatches = 0, observation;
    const check = createPermissionAdapter({
      actions: ['read'],
      observe: value => { observation = value; },
      decide: async ({ resourceType, resourceId, principalId, action }) => {
        if (resourceType !== 'file' || action !== 'read') return 'unavailable';
        const tuple = { ...owner(resourceId, principalId), relation: 'view' };
        lookups++;
        const graph = stub();
        dispatches++;
        const result = observing ? await graph.observedCheck(tuple, input.fault ? 'read' : null, trace)
          : await graph.check(tuple, input.fault ? 'read' : null);
        if (result.status !== 200 || typeof result.allowed !== 'boolean') return 'unavailable';
        return result.allowed ? 'allow' : 'deny';
      },
    });
    const decision = await check(caller, input.target, { signal: request.signal });
    if (observing) {
      emit({ event: 'keto.fixture.ingress', trace,
        outcome: observation.outcome, stage: observation.stage, durationMs: observation.durationMs,
        lookups, dispatches });
      // The metric sample deliberately excludes the per-attempt reference.
      emit({ event: 'keto.fixture.metric', outcome: observation.outcome, stage: observation.stage });
    }
    return Response.json({ decision }, { status: decision === 'unavailable' ? 503 : 200,
      headers: observing ? { 'x-keto-local-trace': trace } : {} });
  },
};
