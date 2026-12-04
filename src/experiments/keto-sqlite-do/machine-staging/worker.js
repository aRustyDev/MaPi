import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';
import wasm from '../../../../.mapi/keto-sqlite-do/reactor.wasm';
import policy from './policy.js';
import { instantiateReactor } from '../wasi.js';
import { tupleReader } from '../tuple-reader.js';
import { fixtures, validDecisionInput } from './scope.js';
const encoder = new TextEncoder();
const graphName = scope => JSON.stringify([scope.tenantId, scope.projectId]);
const tuple = (scope, principalId, relation) => ({ namespace: 'Project', object: scope.projectId, relation, subject_set: { namespace: 'User', object: principalId } });

// Separate namespace for the synthetic machine policy. Fresh reads do not write.
export class MachineGraph extends DurableObject {
  async setReader(scope, grant) {
    try {
      this.ctx.storage.transactionSync(() => {
        const sql = this.ctx.storage.sql;
        sql.exec('CREATE TABLE IF NOT EXISTS tuples (key TEXT PRIMARY KEY, tuple TEXT NOT NULL)');
        sql.exec("CREATE INDEX IF NOT EXISTS tuples_lookup ON tuples (json_extract(tuple, '$.namespace'), json_extract(tuple, '$.object'), json_extract(tuple, '$.relation'))");
        sql.exec("CREATE INDEX IF NOT EXISTS tuples_subject_id ON tuples (json_extract(tuple, '$.namespace'), json_extract(tuple, '$.object'), json_extract(tuple, '$.relation'), json_extract(tuple, '$.subject_id'))");
        sql.exec("CREATE INDEX IF NOT EXISTS tuples_subject_set ON tuples (json_extract(tuple, '$.namespace'), json_extract(tuple, '$.object'), json_extract(tuple, '$.relation'), json_extract(tuple, '$.subject_set.namespace'), json_extract(tuple, '$.subject_set.object'), coalesce(json_extract(tuple, '$.subject_set.relation'), ''))");
        const key = JSON.stringify(tuple(scope, scope.principalId, 'readers'));
        if (grant) sql.exec('INSERT OR IGNORE INTO tuples (key, tuple) VALUES (?, ?)', key, key);
        else sql.exec('DELETE FROM tuples WHERE key = ?', key);
      });
      await this.ctx.storage.sync();
      return 'ok';
    } catch { return 'unavailable'; }
  }
  check(scope) {
    try {
      const sql = this.ctx.storage.sql;
      if (!sql.exec("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'tuples'").toArray().length) return 'deny';
      const input = encoder.encode(JSON.stringify({ policy, check: tuple(scope, scope.principalId, 'read') }));
      let reader;
      const reactor = instantiateReactor(wasm, memory => { reader = tupleReader(sql, memory); return { read_tuples: reader.read }; });
      const pointer = reactor.keto_alloc(input.length);
      new Uint8Array(reactor.memory.buffer, pointer, input.length).set(input);
      const result = reactor.keto_check();
      if (reader.failed() || result > 1) return 'unavailable';
      return result === 1 ? 'allow' : 'deny';
    } catch { return 'unavailable'; }
  }
}
// Trusted ingress owns the verified principal and resolved tenant/project.
export class MachinePermission extends WorkerEntrypoint {
  async decide(input) {
    const allowed = fixtures(this.env.MAPI_KETO_FIXTURES);
    if (!validDecisionInput(input, allowed)) return 'unavailable';
    try { return await this.env.GRAPH.getByName(graphName(input)).check(input); } catch { return 'unavailable'; }
  }
}
// Bind only a separate private fixture client, never the MaPi ingress.
export class FixtureControl extends WorkerEntrypoint {
  async setGrant(index, grant) {
    const allowed = fixtures(this.env.MAPI_KETO_FIXTURES);
    if (!allowed || !Number.isSafeInteger(index) || index < 0 || index >= allowed.length || typeof grant !== 'boolean') return 'unavailable';
    const scope = allowed[index];
    try { return await this.env.GRAPH.getByName(graphName(scope)).setReader(scope, grant); } catch { return 'unavailable'; }
  }
}
export default { fetch() { return new Response(null, { status: 404 }); } };
