import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { instantiateReactor } from "./wasi.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const build = resolve(root, ".mapi/keto-sqlite-do");
const policy = readFileSync(resolve(build, "source/contrib/rewrites-example/namespaces.keto.ts"));
const module = new WebAssembly.Module(readFileSync(resolve(build, "reactor.wasm")));
let failReads = false;
let malformedRow = false;
const invocationReads = [];
const reactor = instantiateReactor(module, (memory) => ({
  read_tuples(ptr, length, out, capacity) {
    if (failReads) return -1;
    const q = JSON.parse(new TextDecoder().decode(new Uint8Array(memory(), ptr, length)));
    if (q._mapi_invocation) invocationReads.push(q._mapi_invocation);
    const rows = tuples.filter((t) => t.namespace === q.namespace && t.object === q.object && t.relation === q.relation &&
      (q.subject_id === undefined || t.subject_id === q.subject_id) &&
      (q.subject_set === undefined || (t.subject_set && t.subject_set.namespace === q.subject_set.namespace && t.subject_set.object === q.subject_set.object && (t.subject_set.relation || "") === (q.subject_set.relation || ""))));
    if (malformedRow && q.namespace === "File" && q.object === "design" && q.relation === "parents") {
      rows.push({ namespace: "File", object: "design", relation: "parents", subject_set: { namespace: "MissingNamespace", object: "bad" } });
    }
    const bytes = new TextEncoder().encode(JSON.stringify(rows));
    if (bytes.length > capacity) return -1;
    new Uint8Array(memory(), out, bytes.length).set(bytes);
    return bytes.length;
  },
}), (data) => process.stderr.write(data));
const pointer = reactor.keto_alloc(policy.length);
new Uint8Array(reactor.memory.buffer, pointer, policy.length).set(policy);
assert.equal(reactor.keto_parse(), 4);
console.log("The pinned OPL policy parsed into four namespaces in the WASI reactor.");
const user = { namespace: "User", object: "alice" };
const check = { namespace: "File", object: "design", relation: "view", subject_set: user };
const tuples = [
  { namespace: "File", object: "design", relation: "parents", subject_set: { namespace: "Folder", object: "root" } },
  { namespace: "Folder", object: "root", relation: "viewers", subject_set: { namespace: "Group", object: "staff", relation: "members" } },
  { namespace: "Group", object: "staff", relation: "members", subject_set: user },
];
const encoded = new TextEncoder().encode(JSON.stringify({ policy: policy.toString(), check }));
const ptr = reactor.keto_alloc(encoded.length);
new Uint8Array(reactor.memory.buffer, ptr, encoded.length).set(encoded);
assert.equal(reactor.keto_check(), 1);
console.log("Keto evaluated a nested permission in the WASI reactor.");

failReads = true;
const failurePointer = reactor.keto_alloc(encoded.length);
new Uint8Array(reactor.memory.buffer, failurePointer, encoded.length).set(encoded);
assert.equal(reactor.keto_check(), 2, "storage failures must fail closed");
console.log("An evaluator storage failure fails closed.");

// Verify the host binds the remaining budget and never touches storage after
// detecting overflow, including when the evaluator requests more data.
const { tupleReader } = await import("./tuple-reader.js");
const heap = new ArrayBuffer(262144);
const request = new TextEncoder().encode(JSON.stringify({ namespace: "File", object: "design", relation: "parents" }));
new Uint8Array(heap, 0, request.length).set(request);
const limits = [];
const row = { tuple: JSON.stringify(tuples[0]) };
const budgetReader = tupleReader({ exec(_sql, ...args) {
  const limit = args.at(-1);
  limits.push(limit);
  return { toArray: () => Array(Math.min(100, limit)).fill(row) };
} }, () => heap);
for (let i = 0; i < 10; i++) assert.ok(budgetReader.read(0, request.length, 1024, 200000) > 2);
assert.equal(budgetReader.read(0, request.length, 1024, 200000), 2);
assert.equal(budgetReader.failed(), true);
assert.equal(budgetReader.read(0, request.length, 1024, 200000), 2);
assert.deepEqual(limits, [...Array(10).fill(101), 1]);

// A fresh reader after a cooperative yield cannot reset the logical
// budget. Spend the last permitted unit, then try another reader.
for (const prior of [{queries:511}, {rows:999}, {requestBytes:65536-request.length}]) {
  const counters = { rows:0, requestBytes:0, queries:0, callbacks:0, ...prior };
  let reads = 0;
  function newReader() {
    return tupleReader({exec() {
      reads++;
      return { toArray: () => [row] };
    }}, () => heap, undefined, counters);
  }
  assert.ok(newReader().read(0, request.length, 1024, 200000) > 2);
  const fresh = newReader();
  assert.equal(fresh.read(0, request.length, 1024, 200000), 2);
  assert.equal(fresh.failed(), true);
  assert.equal(reads, prior.rows ? 2 : 1); // one overflow lookahead for rows
  assert.equal(counters.rows, (prior.rows ?? 0) + 1);
}
console.log('Fresh readers inherit the SQL, row and query byte budgets.');

let overflowReader;
const overflowReactor = instantiateReactor(module, (memory) => {
  overflowReader = tupleReader({ exec(_sql, ...args) {
    return { toArray: () => args[2] === "parents" ? Array(args.at(-1)).fill(row) : [] };
  } }, memory);
  return { read_tuples: overflowReader.read };
});
const overflowPointer = overflowReactor.keto_alloc(encoded.length);
new Uint8Array(overflowReactor.memory.buffer, overflowPointer, encoded.length).set(encoded);
overflowReactor.keto_check();
assert.equal(overflowReader.failed(), true, "wide tuple-to-subject-set query must terminate with a sticky failure");
console.log("Read budgets stop storage access after overflow and the evaluator terminates.");

// A valid nested path and an invalid legacy row appear in the same selected
// relation. The mapper failure must prevent an otherwise allowed decision.
failReads = false;
malformedRow = true;
const malformedPointer = reactor.keto_alloc(encoded.length);
new Uint8Array(reactor.memory.buffer, malformedPointer, encoded.length).set(encoded);
assert.equal(reactor.keto_check(), 2, "a mapping failure must override an otherwise allowed check");
malformedRow = false;
const recoveredPointer = reactor.keto_alloc(encoded.length);
new Uint8Array(reactor.memory.buffer, recoveredPointer, encoded.length).set(encoded);
assert.equal(reactor.keto_check(), 1, "a later check must not inherit the failure");
console.log("Malformed legacy tuples fail closed without contaminating later checks.");

const badPolicy = new TextEncoder().encode(JSON.stringify({ policy: "class File { invalid !!!", check }));
const badPolicyPointer = reactor.keto_alloc(badPolicy.length);
new Uint8Array(reactor.memory.buffer, badPolicyPointer, badPolicy.length).set(badPolicy);
assert.equal(reactor.keto_check(), 2, "malformed policy must not allow");
console.log("Malformed OPL policy fails closed in the reactor.");

// A prepared policy is reused, but every decision uses fresh tuple reads and a
// new adapter. A failed replacement must clear the previously valid policy.
const put = bytes => { const p=reactor.keto_alloc(bytes.length);new Uint8Array(reactor.memory.buffer,p,bytes.length).set(bytes); };
const preparedCheck = new TextEncoder().encode(JSON.stringify({check,invocation:'00000000-0000-4000-8000-000000000000'}));
put(policy);assert.equal(reactor.keto_prepare_policy(),0);
put(preparedCheck);assert.equal(reactor.keto_check_prepared(),1);
assert.ok(invocationReads.length > 0 && invocationReads.every(id => id === '00000000-0000-4000-8000-000000000000'));
const saved=tuples.pop();put(preparedCheck);assert.equal(reactor.keto_check_prepared(),0,'revoked tuple must be visible immediately');tuples.push(saved);
failReads=true;put(preparedCheck);assert.equal(reactor.keto_check_prepared(),2);failReads=false;
put(preparedCheck);assert.equal(reactor.keto_check_prepared(),1,'failure must not persist in the next adapter');
put(new TextEncoder().encode('class File { invalid !!!'));assert.equal(reactor.keto_prepare_policy(),2);
put(preparedCheck);assert.equal(reactor.keto_check_prepared(),2,'invalid replacement must clear the old policy');
console.log('Prepared policy uses fresh facts and failures clear safely.');

// An old Wasm goroutine cannot access the next check's SQL reader or budget.
const { invocationReader } = await import('./tuple-reader.js');
const heap2 = new ArrayBuffer(4096);let calls=0;
const current = {id:'new-invocation',reader:{read(){calls++;return 2;}}};
const guard = invocationReader(()=>heap2,()=>current);
const writeQuery = id => {const b=new TextEncoder().encode(JSON.stringify({_mapi_invocation:id,namespace:'File',object:'design',relation:'parents'}));new Uint8Array(heap2,0,b.length).set(b);return b.length;};
assert.equal(guard(0,writeQuery('old-invocation'),2048,256),-1);assert.equal(calls,0);
assert.equal(guard(0,writeQuery('new-invocation'),2048,256),2);assert.equal(calls,1);
assert.equal(guard(0,writeQuery('old-invocation'),2048,256),-1);assert.equal(calls,1);
console.log('Stale tuple reads cannot access the current invocation.');
