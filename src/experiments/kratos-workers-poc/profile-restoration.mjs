// From this directory, run node --expose-gc profile-restoration.mjs BUILD 64 1.
// Measure restoration only. Nothing here invokes Go main, a database or a service.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [build, chunk, n] = process.argv.slice(2);
assert.ok(process.argv.length === 5 && build && ['64', '128', '256'].includes(chunk) && /^[123]$/.test(n) && global.gc,
  'Usage: node --expose-gc profile-restoration.mjs BUILD 64|128|256 1|2|3');
const concurrency = Number(n);
const original = await readFile(new URL('runtime.mjs', import.meta.url), 'utf8');
assert.equal(await readFile(resolve(build, 'runtime.mjs'), 'utf8'), original, 'rebuild the baseline guest');
assert.equal(original.split('offset + 65536').length, 2, 'review the new decode loop before comparing');
const src = original.replace('offset + 65536', 'offset + ' + (Number(chunk) * 1024));
const manifest = JSON.parse(await readFile(resolve(build, 'memory-manifest.json'), 'utf8'));
const wasm = await readFile(resolve(build, 'kratos.wasm'));
const packed = await readFile(resolve(build, 'kratos.memory.txt'), 'utf8');
const hash = input => createHash('sha256').update(input).digest('hex');
assert.equal(hash(wasm), manifest.packedWasmSha256);
assert.equal(hash(packed), manifest.encodedImageSha256);
const module = await WebAssembly.compile(wasm);
await import(pathToFileURL(resolve(build, 'wasm_exec.js')));
const NativeGo = globalThis.Go;
const marker = "import packedMemory from './kratos.memory.txt';";
assert.equal(src.split(marker).length, 2);
const dir = await mkdtemp(join(tmpdir(), 'restore-sample-'));
try {
  await copyFile(resolve(build, 'telemetry.mjs'), join(dir, 'telemetry.mjs'));
  await writeFile(join(dir, 'runtime.mjs'), src.replace(marker, () => 'const packedMemory = ' + JSON.stringify(packed) + ';'));
  const { invokeKratos } = await import(pathToFileURL(join(dir, 'runtime.mjs')));
  let held, barrier;
  globalThis.Go = class {
    constructor() { this.importObject = new NativeGo().importObject; }
    async run(instance) {
      held.push(instance.exports.mem.buffer);
      if (held.length === concurrency) barrier.resolve();
      await barrier.promise;
      globalThis.mapiKratosRequests.get(this.env.MAPI_KRATOS_REQUEST).response = '{"status":200}';
    }
  };
  for (let iteration = 0; iteration < 6; iteration++) {
    held = [];
    barrier = Promise.withResolvers();
    global.gc();
    const before = process.memoryUsage();
    const cpu = process.cpuUsage();
    const start = performance.now();
    const responses = await Promise.all(Array.from({length: concurrency}, () =>
      invokeKratos({ module, input: {}, storage: 'sqlite' })));
    const elapsedMs = performance.now() - start;
    const used = process.cpuUsage(cpu);
    const after = process.memoryUsage();
    const maxRssKiB = process.resourceUsage().maxRSS;
    assert.equal(held.length, concurrency);
    assert.equal(new Set(held).size, concurrency);
    assert.equal(globalThis.mapiKratosRequests.size, 0);
    assert.ok(responses.every(result => result.status === 200));
    for (const buffer of held) {
      assert.ok(Number.isSafeInteger(manifest.memoryImageBytes) && manifest.memoryImageBytes > 0);
      assert.equal(hash(new Uint8Array(buffer, 0, manifest.memoryImageBytes)), manifest.memoryImageSha256);
      assert.ok(new Uint8Array(buffer, manifest.memoryImageBytes).every(byte => byte === 0));
    }
    const linearBytes = held.reduce((sum, b) => sum + b.byteLength, 0);
    held.length = 0;
    global.gc();
    const retained = process.memoryUsage();
    console.log(JSON.stringify({ chunkKiB: Number(chunk), concurrency, iteration, elapsedMs, cpuMs: (used.user + used.system) / 1000,
      linearBytes, rssBefore: before.rss, rssAfter: after.rss, maxRssKiB,
      retainedArrayBuffers: retained.arrayBuffers, retainedExternal: retained.external }));
  }
} finally {
  globalThis.Go = NativeGo;
  await rm(dir, { recursive: true, force: true });
}
