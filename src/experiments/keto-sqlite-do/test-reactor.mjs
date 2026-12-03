import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { instantiateReactor } from "./wasi.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const build = resolve(root, ".mapi/keto-sqlite-do");
const policy = readFileSync(resolve(build, "source/contrib/rewrites-example/namespaces.keto.ts"));
const module = new WebAssembly.Module(readFileSync(resolve(build, "reactor.wasm")));
const reactor = instantiateReactor(module, () => ({}), (data) => process.stderr.write(data));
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
const encoded = new TextEncoder().encode(JSON.stringify({ policy: policy.toString(), tuples, check }));
const ptr = reactor.keto_alloc(encoded.length);
new Uint8Array(reactor.memory.buffer, ptr, encoded.length).set(encoded);
assert.equal(reactor.keto_check(), 1);
console.log("Keto evaluated a nested permission in the WASI reactor.");
