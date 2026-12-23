import { DurableObject } from "cloudflare:workers";
import wasm from "../../../.mapi/keto-sqlite-do/reactor.wasm";
import policy from "../../../.mapi/keto-sqlite-do/policy.js";
import { instantiateReactor } from "./wasi.js";
import { tupleReader } from "./tuple-reader.js";
import { observeMutation } from "./authority-observation.js";

const encoder = new TextEncoder();

function normalize(tuple) {
  if (!tuple || typeof tuple !== "object" ||
      !["namespace", "object", "relation"].every((key) => typeof tuple[key] === "string" && tuple[key])) {
    throw new Error("invalid tuple");
  }
  const result = { namespace: tuple.namespace, object: tuple.object, relation: tuple.relation };
  if (typeof tuple.subject_id === "string" && tuple.subject_set === undefined) {
    result.subject_id = tuple.subject_id;
  } else if (tuple.subject_id === undefined && tuple.subject_set &&
    typeof tuple.subject_set.namespace === "string" && typeof tuple.subject_set.object === "string") {
    result.subject_set = { namespace: tuple.subject_set.namespace, object: tuple.subject_set.object };
    if (tuple.subject_set.relation) result.subject_set.relation = tuple.subject_set.relation;
  } else {
    throw new Error("invalid subject");
  }
  return result;
}

export class KetoGraph extends DurableObject {
  #generation;
  constructor(ctx, env) {
    super(ctx, env);
    // An object replacement invalidates all pending local decisions.
    if (env.KETO_LOCAL_CANCELLATION === "1") this.#generation = crypto.randomUUID();
    this.observeAuthority = env.KETO_AUTHORITY_OBSERVE === "1";
    this.ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS tuples (key TEXT PRIMARY KEY, tuple TEXT NOT NULL)");
    this.ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS tuple_mutation_receipts (operation_id TEXT PRIMARY KEY, body_digest TEXT NOT NULL)");
    this.ctx.storage.sql.exec(`CREATE INDEX IF NOT EXISTS tuples_lookup ON tuples (
      json_extract(tuple, '$.namespace'), json_extract(tuple, '$.object'), json_extract(tuple, '$.relation'))`);
    this.ctx.storage.sql.exec(`CREATE INDEX IF NOT EXISTS tuples_subject_id ON tuples (
      json_extract(tuple, '$.namespace'), json_extract(tuple, '$.object'), json_extract(tuple, '$.relation'), json_extract(tuple, '$.subject_id'))`);
    this.ctx.storage.sql.exec(`CREATE INDEX IF NOT EXISTS tuples_subject_set ON tuples (
      json_extract(tuple, '$.namespace'), json_extract(tuple, '$.object'), json_extract(tuple, '$.relation'),
      json_extract(tuple, '$.subject_set.namespace'), json_extract(tuple, '$.subject_set.object'), coalesce(json_extract(tuple, '$.subject_set.relation'), ''))`);
  }
  current(generation) {
    return this.#generation !== undefined && this.#generation === generation;
  }
  async patch(body, fault, operationId = null, signal, onStaged) {
    return observeMutation(this.observeAuthority, () => this.#patchMutation(body, fault, operationId, signal, onStaged));
  }
  async #patchMutation(body, fault, operationId, signal, onStaged) {
    if (signal?.aborted) return { status: 503 };
    let deltas;
    try {
      if (operationId !== null && (typeof operationId !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(operationId))) {
        throw new Error("invalid operation id");
      }
      if (!Array.isArray(body)) throw new Error("invalid batch");
      deltas = body.map((delta) => {
        if (!delta || !["insert", "delete"].includes(delta.action)) throw new Error("invalid action");
        return { action: delta.action, tuple: normalize(delta.relation_tuple) };
      });
    } catch { return { status: 400 }; }
    try {
      const digest = operationId === null ? null :
        new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(JSON.stringify(deltas)))).toHex();
      const sql = this.ctx.storage.sql;
      signal?.throwIfAborted();
      let changed = false;
      const status = this.ctx.storage.transactionSync(() => {
        if (operationId !== null) {
          const [receipt] = sql.exec("SELECT body_digest FROM tuple_mutation_receipts WHERE operation_id = ?", operationId).toArray();
          if (receipt) return receipt.body_digest === digest ? 204 : 409;
        }
        let index = 0;
        for (const action of ["insert", "delete"]) {
          for (const delta of deltas.filter((item) => item.action === action)) {
            const key = JSON.stringify(delta.tuple);
            if (action === "insert") sql.exec("INSERT OR IGNORE INTO tuples (key, tuple) VALUES (?, ?)", key, key);
            else sql.exec("DELETE FROM tuples WHERE key = ?", key);
            index++;
            if ((index === 1 && fault === "mutation") || (index === 2 && fault === "mutation-after-two")) {
              throw new Error("injected failure");
            }
          }
        }
        if (operationId !== null) {
          sql.exec("INSERT INTO tuple_mutation_receipts (operation_id, body_digest) VALUES (?, ?)", operationId, digest);
        }
        // Synchronous guard after staging both the effect and its receipt.
        // Throwing here rolls back both. Never infer rollback after sync.
        if (this.#generation) onStaged?.();
        signal?.throwIfAborted();
        changed = true;
        return 204;
      });
      if (changed && this.#generation) this.#generation = crypto.randomUUID();
      if (status !== 204) return { status };
      await this.ctx.storage.sync();
      return { status: fault === "lost-ack" ? 503 : 204 };
    } catch { return { status: 503 }; }
  }
  check(body, fault, signal, observation) {
    if (signal?.aborted) return { status: 503 };
    let check;
    try { check = normalize(body); }
    catch { return { status: 400 }; }
    try {
      if (fault === "read") throw new Error("injected storage failure");
      const input = encoder.encode(JSON.stringify({ policy, check }));
      // The opt-in loopback subclass can instrument the import and discard a
      // one-shot instance at a checkpoint. Never expose this on ordinary DOs.
      const local = this.#generation && observation;
      const start = local && performance.now();
      let reader;
      const reactor = instantiateReactor(wasm, (memory) => {
        reader = tupleReader(this.ctx.storage.sql, memory, signal, local);
        return { read_tuples: local?.wrapRead ? local.wrapRead(reader, this.#generation) : reader.read };
      });
      const pointer = reactor.keto_alloc(input.length);
      new Uint8Array(reactor.memory.buffer, pointer, input.length).set(input);
      const entered = local && performance.now();
      const finish = result => {
        if (signal?.aborted || reader.failed() || (result !== 0 && result !== 1)) return { status: 503 };
        const answer = { status: 200, allowed: result === 1 };
        if (this.#generation && answer.allowed) answer.generation = this.#generation;
        return answer;
      };
      const rejected = error => {
        local?.onTrap?.(error);
        return { status: 503 };
      };
      const record = () => {
        if (local) {
          local.initMs += entered - start;
          local.invokeMs += performance.now() - entered;
          local.memory = Math.max(local.memory, reactor.memory.buffer.byteLength);
        }
      };
      // Only the isolated cancellation DO supplies a suspending import.
      // Ordinary callers retain the synchronous guest and return shape.
      if (local?.suspend) {
        return WebAssembly.promising(reactor.keto_check)().then(finish, rejected).finally(record);
      }
      try { return finish(reactor.keto_check()); }
      catch (error) { return rejected(error); }
      finally { record(); }
    } catch { return { status: 503 }; }
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") return new Response("ok");
    const graph = request.headers.get("x-test-graph");
    if (!["alpha", "beta"].includes(graph)) return new Response(null, { status: 400 });
    let body;
    try { body = await request.json(); }
    catch { return new Response(null, { status: 400 }); }
    const fault = request.headers.get("x-test-fault");
    const stub = env.GRAPH.getByName(graph);
    let result;
    if (request.method === "PATCH" && url.pathname === "/admin/relation-tuples") result = await stub.patch(body, fault, request.headers.get("idempotency-key"));
    else if (request.method === "POST" && url.pathname === "/relation-tuples/check/openapi") result = await stub.check(body, fault);
    else return new Response(null, { status: 404 });
    return result.status === 200 ? Response.json({ allowed: result.allowed }) : new Response(null, { status: result.status });
  },
};
