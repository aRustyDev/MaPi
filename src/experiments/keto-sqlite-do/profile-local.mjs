// Local diagnostic only: Node SQLite and V8 are not workerd or hosted timings.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { instantiateReactor } from "./wasi.js";
import { tupleReader } from "./tuple-reader.js";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const build = resolve(root, ".mapi/keto-sqlite-do");
const wasmBytes = readFileSync(resolve(build, "reactor.wasm"));
const policy = readFileSync(resolve(build, "source/contrib/rewrites-example/namespaces.keto.ts"), "utf8");
const samples = Number(process.env.KETO_PROFILE_SAMPLES ?? 20);
if (!Number.isInteger(samples) || samples < 1 || samples > 100) throw new Error("KETO_PROFILE_SAMPLES must be 1-100");
const sql = new DatabaseSync(":memory:");
sql.exec(`CREATE TABLE tuples (key TEXT PRIMARY KEY, tuple TEXT NOT NULL);
CREATE INDEX tuples_lookup ON tuples (json_extract(tuple, '$.namespace'), json_extract(tuple, '$.object'), json_extract(tuple, '$.relation'));
CREATE INDEX tuples_subject_id ON tuples (json_extract(tuple, '$.namespace'), json_extract(tuple, '$.object'), json_extract(tuple, '$.relation'), json_extract(tuple, '$.subject_id'));
CREATE INDEX tuples_subject_set ON tuples (json_extract(tuple, '$.namespace'), json_extract(tuple, '$.object'), json_extract(tuple, '$.relation'), json_extract(tuple, '$.subject_set.namespace'), json_extract(tuple, '$.subject_set.object'), coalesce(json_extract(tuple, '$.subject_set.relation'), ''));`);
const tuple = (namespace, object, relation, subject_set) => ({ namespace, object, relation, subject_set });
const alice = { namespace: "User", object: "alice" };
const rows = [tuple("File", "design", "parents", { namespace: "Folder", object: "root" }), tuple("Folder", "root", "viewers", { namespace: "Group", object: "staff", relation: "members" }), tuple("Group", "staff", "members", alice)];
const insert = sql.prepare("INSERT INTO tuples (key, tuple) VALUES (?, ?)");
sql.exec("BEGIN");
for (const row of rows) { const value = JSON.stringify(row); insert.run(value, value); }
for (let i = 0; i < 24997; i++) { const value = JSON.stringify(tuple("File", `unrelated-${i}`, "owners", alice)); insert.run(value, value); }
sql.exec("COMMIT");
const compilerStart = performance.now();
const module = new WebAssembly.Module(wasmBytes);
const compileMs = performance.now() - compilerStart;
const input = new TextEncoder().encode(JSON.stringify({ policy, check: tuple("File", "design", "view", alice) }));
const policyInput = new TextEncoder().encode(policy);
const metrics = { init: [], parse: [], check: [], sql: [], hostRead: [], calls: [] };
let current;
// Include statement preparation and result materialization inside the SQL timer.
const host = { exec: (query, ...args) => ({ toArray() { const start = performance.now(); try { return sql.prepare(query).all(...args); } finally { current.sql += performance.now() - start; } } }) };
function copy(reactor, bytes) { const p = reactor.keto_alloc(bytes.length); new Uint8Array(reactor.memory.buffer, p, bytes.length).set(bytes); }
for (let i = 0; i < samples + 2; i++) {
  current = { sql: 0, hostRead: 0, calls: 0 };
  let reader;
  const initStart = performance.now();
  const reactor = instantiateReactor(module, (memory) => { reader = tupleReader(host, memory); return { read_tuples(...args) { const start = performance.now(); current.calls++; try { return reader.read(...args); } finally { current.hostRead += performance.now() - start; } } }; });
  const init = performance.now() - initStart;
  copy(reactor, policyInput);
  const parseStart = performance.now();
  if (reactor.keto_parse() !== 4) throw new Error("parse failed");
  const parse = performance.now() - parseStart;
  copy(reactor, input);
  const checkStart = performance.now();
  if (reactor.keto_check() !== 1 || reader.failed()) throw new Error("check failed");
  const check = performance.now() - checkStart;
  if (i >= 2) for (const [key, value] of Object.entries({ init, parse, check, ...current })) metrics[key].push(value);
}
function summary(values) { const a = [...values].sort((x, y) => x - y); return { min: +a[0].toFixed(3), p50: +a[Math.ceil(a.length * .5) - 1].toFixed(3), p95: +a[Math.ceil(a.length * .95) - 1].toFixed(3), max: +a.at(-1).toFixed(3) }; }
console.log(JSON.stringify({ node: process.version, platform: process.platform, arch: process.arch, samples, warmup: 2, graphRows: 25000, wasmSha256: createHash("sha256").update(wasmBytes).digest("hex"), policySha256: createHash("sha256").update(policy).digest("hex"), compileMs: +compileMs.toFixed(3), millisecondsExceptCalls: Object.fromEntries(Object.entries(metrics).map(([k, v]) => [k, summary(v)])) }));
