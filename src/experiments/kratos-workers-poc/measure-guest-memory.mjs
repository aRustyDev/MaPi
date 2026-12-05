import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const [directory] = process.argv.slice(2);
assert.ok(directory && process.argv.length === 3, 'Supply one packed Kratos build directory');
const path = file => resolve(directory, file);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = JSON.parse(await readFile(path('memory-manifest.json'), 'utf8'));
const [wasm, encodedImage] = await Promise.all([
  readFile(path('kratos.wasm')), readFile(path('kratos.memory.txt')),
]);
assert.equal(sha256(wasm), manifest.packedWasmSha256);
assert.equal(sha256(encodedImage), manifest.encodedImageSha256);
const image = gunzipSync(Buffer.from(encodedImage.toString('ascii'), 'base64'));
assert.equal(sha256(image), manifest.memoryImageSha256);
assert.equal(image.byteLength, manifest.memoryImageBytes);

await import(pathToFileURL(path('wasm_exec.js')));
const module = await WebAssembly.compile(wasm);
const instances = [];
const samples = [];
for (let guests = 1; guests <= 4; guests++) {
  const go = new globalThis.Go();
  const instance = await WebAssembly.instantiate(module, go.importObject);
  const memory = new Uint8Array(instance.exports.mem.buffer);
  memory.set(image);
  instances.push(instance);

  const linearMemoryBytes = instances.reduce((sum, guest) => sum + guest.exports.mem.buffer.byteLength, 0);
  samples.push({guests, linearMemoryBytes, imageAndLinearMemoryBytes: image.byteLength + linearMemoryBytes});
}
console.log(JSON.stringify({
  wasmSha256: manifest.packedWasmSha256,
  moduleBytes: wasm.byteLength,
  encodedImageBytes: encodedImage.byteLength,
  retainedImageBytes: image.byteLength,
  samples,
}, null, 2));
