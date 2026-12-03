import { DurableObject } from "cloudflare:workers";
import wasm from "../../../.mapi/keto-sqlite-do/reactor.wasm";
import policy from "../../../.mapi/keto-sqlite-do/policy.js";
import { instantiateReactor } from "./wasi.js";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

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
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS tuples (key TEXT PRIMARY KEY, tuple TEXT NOT NULL)");
    this.ctx.storage.sql.exec(`CREATE INDEX IF NOT EXISTS tuples_lookup ON tuples (
      json_extract(tuple, '$.namespace'), json_extract(tuple, '$.object'), json_extract(tuple, '$.relation'))`);
    this.ctx.storage.sql.exec(`CREATE INDEX IF NOT EXISTS tuples_subject_id ON tuples (
      json_extract(tuple, '$.namespace'), json_extract(tuple, '$.object'), json_extract(tuple, '$.relation'), json_extract(tuple, '$.subject_id'))`);
    this.ctx.storage.sql.exec(`CREATE INDEX IF NOT EXISTS tuples_subject_set ON tuples (
      json_extract(tuple, '$.namespace'), json_extract(tuple, '$.object'), json_extract(tuple, '$.relation'),
      json_extract(tuple, '$.subject_set.namespace'), json_extract(tuple, '$.subject_set.object'), coalesce(json_extract(tuple, '$.subject_set.relation'), ''))`);
  }
  async patch(body, fault) {
    let deltas;
    try {
      if (!Array.isArray(body)) throw new Error("invalid batch");
      deltas = body.map((delta) => {
        if (!delta || !["insert", "delete"].includes(delta.action)) throw new Error("invalid action");
        return { action: delta.action, tuple: normalize(delta.relation_tuple) };
      });
    } catch { return { status: 400 }; }
    try {
      this.ctx.storage.transactionSync(() => {
        let index = 0;
        for (const action of ["insert", "delete"]) {
          for (const delta of deltas.filter((item) => item.action === action)) {
            const key = JSON.stringify(delta.tuple);
            if (action === "insert") this.ctx.storage.sql.exec("INSERT OR IGNORE INTO tuples (key, tuple) VALUES (?, ?)", key, key);
            else this.ctx.storage.sql.exec("DELETE FROM tuples WHERE key = ?", key);
            if (++index === 1 && fault === "mutation") throw new Error("injected failure");
          }
        }
      });
      await this.ctx.storage.sync();
      return { status: 204 };
    } catch { return { status: 503 }; }
  }
  check(body, fault) {
    let check;
    try { check = normalize(body); }
    catch { return { status: 400 }; }
    try {
      if (fault === "read") throw new Error("injected storage failure");
      let calls = 0, totalRows = 0, failed = false;
      const input = encoder.encode(JSON.stringify({ policy, check }));
      const reactor = instantiateReactor(wasm, (memory) => ({
        read_tuples: (requestPointer, requestLength, outputPointer, outputLength) => {
          try {
            if (++calls > 512 || requestLength > 65536) throw new Error("read capacity exceeded");
            const q = JSON.parse(decoder.decode(new Uint8Array(memory(), requestPointer, requestLength)));
            if (![q.namespace, q.object, q.relation].every((value) => typeof value === "string")) throw new Error("unbounded query");
            let sql = `SELECT tuple FROM tuples WHERE json_extract(tuple, '$.namespace') = ? AND json_extract(tuple, '$.object') = ? AND json_extract(tuple, '$.relation') = ?`;
            const args = [q.namespace, q.object, q.relation];
            if (q.subject_id !== undefined) {
              sql += ` AND json_extract(tuple, '$.subject_id') = ?`;
              args.push(q.subject_id);
            } else if (q.subject_set !== undefined) {
              sql += ` AND json_extract(tuple, '$.subject_set.namespace') = ? AND json_extract(tuple, '$.subject_set.object') = ? AND coalesce(json_extract(tuple, '$.subject_set.relation'), '') = ?`;
              args.push(q.subject_set.namespace, q.subject_set.object, q.subject_set.relation || "");
            }
            const rows = this.ctx.storage.sql.exec(sql + " LIMIT 101", ...args).toArray();
            totalRows += rows.length;
            if (rows.length > 100 || totalRows > 1000) throw new Error("read capacity exceeded");
            const bytes = encoder.encode(JSON.stringify(rows.map((row) => JSON.parse(row.tuple))));
            if (bytes.length > outputLength) throw new Error("read response too large");
            new Uint8Array(memory(), outputPointer, bytes.length).set(bytes);
            return bytes.length;
          } catch { failed = true; return -1; }
        },
      }));
      const pointer = reactor.keto_alloc(input.length);
      new Uint8Array(reactor.memory.buffer, pointer, input.length).set(input);
      const result = reactor.keto_check();
      if (failed || result > 1) throw new Error("evaluation failed");
      return { status: 200, allowed: result === 1 };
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
    if (request.method === "PATCH" && url.pathname === "/admin/relation-tuples") result = await stub.patch(body, fault);
    else if (request.method === "POST" && url.pathname === "/relation-tuples/check/openapi") result = await stub.check(body, fault);
    else return new Response(null, { status: 404 });
    return result.status === 200 ? Response.json({ allowed: result.allowed }) : new Response(null, { status: result.status });
  },
};
