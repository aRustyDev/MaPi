import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';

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
const image = gunzipSync(Buffer.from(encoded.toString('ascii'), 'base64'));
const restored = new Uint8Array(after.exports.mem.buffer);
if (image.length > restored.length) throw new Error('memory image exceeds initial memory');
restored.set(image);
assert.deepEqual(Buffer.from(restored), Buffer.from(before.exports.mem.buffer), 'restored memory differs from original Wasm initialization');
console.log(`PASS packed Wasm initial memory matches original (${image.length} restored bytes)`);
