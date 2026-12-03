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
const reactor = instantiateReactor(module, (memory) => ({
  read_tuples(ptr, length, out, capacity) {
    if (failReads) return -1;
    const q = JSON.parse(new TextDecoder().decode(new Uint8Array(memory(), ptr, length)));
    const rows = tuples.filter((t) => t.namespace === q.namespace && t.object === q.object && t.relation === q.relation &&
      (q.subject_id === undefined || t.subject_id === q.subject_id) &&
      (q.subject_set === undefined || (t.subject_set && t.subject_set.namespace === q.subject_set.namespace && t.subject_set.object === q.subject_set.object && (t.subject_set.relation || "") === (q.subject_set.relation || ""))));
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
