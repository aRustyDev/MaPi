import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';
import wasm from '../../../../.mapi/keto-sqlite-do/reactor.wasm';
import policy from './policy.js';
import { instantiateReactor } from '../wasi.js';
import { tupleReader, invocationReader } from '../tuple-reader.js';
import { fixtures, validDecisionInput } from './scope.js';
import { observeReactor } from './reactor-observation.js';
const encoder = new TextEncoder();
const graphName = scope => JSON.stringify([scope.tenantId, scope.projectId]);
const tuple = (scope, principalId, relation) => ({ namespace: 'Project', object: scope.projectId, relation, subject_set: { namespace: 'User', object: principalId } });

// Separate namespace for the synthetic machine policy. Fresh reads do not write.
export class MachineGraph extends DurableObject {
  // This object alone owns the reactor. No request or decision is retained.
  #reactor;
  #active;
  #checks = 0;
  #needsRecovery = false;
  #observe(phase, reason) { observeReactor(this.env.MAPI_KETO_LIFECYCLE_DIAGNOSTICS === '1', phase, reason, this.#reactor); }
  #reset() { this.#reactor = undefined; this.#active = undefined; this.#checks = 0; }
  #writeInput(bytes) {
    const pointer = this.#reactor.keto_alloc(bytes.length);
    new Uint8Array(this.#reactor.memory.buffer, pointer, bytes.length).set(bytes);
  }
  #prepare(reason) {
    this.#reset();
    this.#observe('start', reason);
    try {
      this.#reactor = instantiateReactor(wasm, memory => ({read_tuples: invocationReader(memory, () => this.#active)}));
      this.#writeInput(encoder.encode(policy));
      if (this.#reactor.keto_prepare_policy() !== 0) throw Error('Policy unavailable');
      this.#needsRecovery = false;
      this.#observe('ready', reason);
    } catch (error) {
      this.#observe('failed', reason);
      throw error;
    }
  }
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
      if (!this.#reactor || this.#checks >= 256) {
        const reason = this.#needsRecovery ? 'retry' : this.#reactor ? 'quota' : 'initial';
        this.#prepare(reason);
      }
      const invocation = crypto.randomUUID();
      const input = encoder.encode(JSON.stringify({ check: tuple(scope, scope.principalId, 'read'), invocation }));
      // New budget and sticky failure state on every request; SQL always reads current rows.
      this.#active = {id:invocation, reader:tupleReader(sql, () => this.#reactor.memory.buffer)};
      this.#writeInput(input);
      const result = this.#reactor.keto_check_prepared();
      const failed = this.#active.reader.failed();
      this.#active = undefined;
      this.#checks++;
      if (failed || result > 1) {
        this.#needsRecovery = true;
        this.#reset();
        return 'unavailable';
      }
      return result === 1 ? 'allow' : 'deny';
    } catch {
      this.#needsRecovery = true;
      this.#reset();
      return 'unavailable';
    }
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
