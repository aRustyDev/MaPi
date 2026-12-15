// Exercise the packed Wasm instance and runtime. Stop at the Go entrypoint,
// before either database, and compare restored memory to the build manifest.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

const [dir] = process.argv.slice(2);
assert.ok(dir && process.argv.length === 3, 'Supply one packed Kratos build directory');
const file = name => resolve(dir, name);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = JSON.parse(await readFile(file('memory-manifest.json'), 'utf8'));
const wasm = await readFile(file('kratos.wasm'));
const packed = await readFile(file('kratos.memory.txt'), 'utf8');
assert.equal(digest(wasm), manifest.packedWasmSha256);
assert.equal(digest(packed), manifest.encodedImageSha256);
const module = await WebAssembly.compile(wasm);
await import(pathToFileURL(file('wasm_exec.js')));
const Go = globalThis.Go;
const source = await readFile(new URL('runtime.mjs', import.meta.url), 'utf8');
const scratch = await mkdtemp(join(tmpdir(), 'kratos-restore-'));
const instantiate = WebAssembly.instantiate;
let entered = 0;
let linear;
async function load(name, text) {
  const path = join(scratch, name + '.mjs');
  await writeFile(path, source.replace("import packedMemory from './kratos.memory.txt';",
    'const packedMemory = ' + JSON.stringify(text) + ';'));
  const { invokeKratos } = await import(pathToFileURL(path));
  return signal => invokeKratos({ module, input: {}, storage: 'sqlite', signal });
}
try {
  await copyFile(new URL('../../workers/kratos/telemetry.mjs', import.meta.url), join(scratch, 'telemetry.mjs'));
  globalThis.Go = class {
    constructor() { this.importObject = new Go().importObject; }
    async run(instance) {
      entered++;
      const mem = new Uint8Array(instance.exports.mem.buffer);
      linear = mem.byteLength;
      assert.equal(digest(mem.subarray(0, manifest.memoryImageBytes)), manifest.memoryImageSha256);
      assert.ok(mem.subarray(manifest.memoryImageBytes).every(byte => byte === 0));
      mem.fill(1, 0, 8);
      globalThis.mapiKratosRequests.get(this.env.MAPI_KRATOS_REQUEST).response = '{"status":200}';
    }
  };
  const run = await load('runtime', packed);
  for (const result of await Promise.all([run(), run()])) assert.equal(result.status, 200);
  assert.equal(entered, 2);
  await assert.rejects(run(AbortSignal.abort()), { name: 'AbortError' });
  const abort = new AbortController();
  WebAssembly.instantiate = async (...args) => {
    const instance = await instantiate(...args);
    abort.abort();
    return instance;
  };
  await assert.rejects(run(abort.signal), { name: 'AbortError' });
  WebAssembly.instantiate = instantiate;
  const corrupt = await load('corrupt', packed.slice(0, -16));
  await assert.rejects(corrupt());
  const oversized = await load('oversized', gzipSync(Buffer.alloc(linear + 1)).toString('base64'));
  await assert.rejects(oversized(), /exceeds initial memory/);
  assert.equal(entered, 2);
  assert.equal(globalThis.mapiKratosRequests.size, 0);
  console.log('PASS two isolated restores, aborts, corrupt and oversized inputs, empty request map',
    { linearBytesPerGuest: linear, restoredBytes: manifest.memoryImageBytes });
} finally {
  globalThis.Go = Go;
  WebAssembly.instantiate = instantiate;
  await rm(scratch, { recursive: true, force: true });
}

// Use the actual text and Wasm module bindings in workerd too. Keep hashing
// outside the serving path. This is a byte witness, not a capacity benchmark.
const probe = `
  import './wasm_exec.js';
  import module from './kratos.wasm';
  import { invokeKratos } from './runtime.mjs';
  const NativeGo = globalThis.Go;
  globalThis.Go = class {
    constructor() { this.importObject = new NativeGo().importObject; }
    async run(instance) {
      const bytes = new Uint8Array(instance.exports.mem.buffer, 0, ${manifest.memoryImageBytes});
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).toHex();
      globalThis.mapiKratosRequests.get(this.env.MAPI_KRATOS_REQUEST).response = JSON.stringify({ digest });
    }
  };
  export default {
    async fetch() {
      const result = await invokeKratos({ module, input: {}, storage: 'sqlite' });
      return Response.json({ digest: result.digest, pending: globalThis.mapiKratosRequests.size });
    }
  };
`;
const mf = new Miniflare(convertV4MiniflareOptions({
  host: '127.0.0.1', port: 0, telemetry: { enabled: false }, workers: [{
    name: 'kratos-restore', compatibilityDate: '2026-11-25',
    outboundService: () => { throw Error('unexpected egress'); },
    modules: [
      { type: 'ESModule', path: 'probe.mjs', contents: probe },
      { type: 'ESModule', path: 'runtime.mjs', contents: source },
      { type: 'ESModule', path: 'wasm_exec.js', contents: await readFile(file('wasm_exec.js'), 'utf8') },
      { type: 'ESModule', path: 'telemetry.mjs', contents: await readFile(file('telemetry.mjs'), 'utf8') },
      { type: 'CompiledWasm', path: 'kratos.wasm', contents: wasm },
      { type: 'Text', path: 'kratos.memory.txt', contents: packed },
    ],
  }],
}));
try {
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await mf.dispatchFetch('http://127.0.0.1/');
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { digest: manifest.memoryImageSha256, pending: 0 });
  }
  console.log('PASS workerd packed image digest and request cleanup twice');
} finally {
  await mf.dispose();
}
