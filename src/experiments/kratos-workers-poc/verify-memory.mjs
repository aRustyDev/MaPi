import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { decodePackedMemory, restorePackedMemory } from './runtime-memory.mjs';

if (process.argv.length !== 5) throw new Error('usage: node verify-memory.mjs <original wasm> <packed wasm> <encoded memory>');
const [original, packed, encoded] = await Promise.all(process.argv.slice(2).map(path => readFile(path)));
const originalModule = new WebAssembly.Module(original);
const packedModule = new WebAssembly.Module(packed);
assert.deepEqual(WebAssembly.Module.imports(packedModule), WebAssembly.Module.imports(originalModule));
assert.deepEqual(WebAssembly.Module.exports(packedModule), WebAssembly.Module.exports(originalModule));
const imports = {};
for (const { module, name, kind } of WebAssembly.Module.imports(originalModule)) {
  if (kind !== 'function') throw new Error(`unsupported Wasm import: ${kind}`);
  (imports[module] ??= {})[name] = () => {};
}
const before = new WebAssembly.Instance(originalModule, imports);
const after = new WebAssembly.Instance(packedModule, imports);
const restored = new Uint8Array(after.exports.mem.buffer);
const compressed = decodePackedMemory(encoded.toString('ascii'));
const byteLength = await restorePackedMemory(compressed, restored);
assert.ok(byteLength > 0);
assert.deepEqual(Buffer.from(restored), Buffer.from(before.exports.mem.buffer), 'restored memory differs from original Wasm initialization');
await assert.rejects(restorePackedMemory(compressed, new Uint8Array(1)), /exceeds initial memory/);
await assert.rejects(restorePackedMemory(compressed, restored, AbortSignal.abort()), { name: 'AbortError' });
console.log(`PASS streamed Wasm initial memory matches original (${byteLength} restored bytes)`);
