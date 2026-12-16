// Local only. Keep the public Worker, runtime and packed guest. Replace the
// sockets import with a held PostgreSQL startup exchange, never a real DSN.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

const [build] = process.argv.slice(2);
assert.ok(build && process.argv.length === 3, 'Supply the packed local guest directory');
const read = name => readFile(resolve(build, name));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = JSON.parse(await read('memory-manifest.json'));
const wasm = await read('kratos.wasm');
const memory = await read('kratos.memory.txt');
assert.equal(digest(wasm), manifest.packedWasmSha256);
assert.equal(digest(memory), manifest.encodedImageSha256);

const fixture = `
import worker from './worker.mjs';
import { prepare } from './socket.mjs';
export default {
  async fetch() {
    const controller = new AbortController();
    const state = prepare(controller);
    const request = new Request('http://localhost/sessions/whoami', {
      signal: controller.signal, headers: { accept: 'application/json' },
    });
    const response = await worker.fetch(request, {
      KRATOS_POSTGRES: {connectionString:'postgres://fixture:fixture@127.0.0.1:5432/kratos?sslmode=disable'},
      KRATOS_PUBLIC_URL:'http://127.0.0.1:4433', KRATOS_UI_URL:'http://127.0.0.1:4455',
      KRATOS_FIXTURE:'true', KRATOS_VERIFIER:{}, KRATOS_SECRET:crypto.randomUUID(),
    });
    return Response.json({ ...state, status:response.status, aborted:request.signal.aborted,
      requests:globalThis.mapiKratosRequests.size });
  }
};`;

// The read starts only after the guest sends bytes. A startup error, a
// timeout or cleanup after failure cannot satisfy the synchronous close check.
const socket = `
let controller, state;
export function prepare(signalSource) {
  controller = signalSource;
  state = {opened:0, wrote:false, reads:0, closed:0, closedDuringAbort:false};
  return state;
}
export function connect({hostname, port}) {
  if (hostname !== '127.0.0.1' || port !== 5432) throw Error('unexpected target');
  state.opened++;
  let incoming;
  return {
    opened: Promise.resolve(),
    writable: new WritableStream({write(bytes) { if (bytes.byteLength) state.wrote = true; }}),
    readable: new ReadableStream({
      start(stream) { incoming = stream; },
      pull() {
        if (!state.wrote) throw Error('no startup packet');
        state.reads++;
        queueMicrotask(() => {
          controller.abort();
          state.closedDuringAbort = state.closed === 1;
        });
      },
    }, {highWaterMark:0}),
    close() { state.closed++; incoming.error(Error('fixture interrupted')); },
  };
}`;

const modules = [
  {type:'ESModule',path:'fixture.mjs',contents:fixture},
  {type:'ESModule',path:'socket.mjs',contents:socket},
  {type:'CompiledWasm',path:'kratos.wasm',contents:wasm},
  {type:'Text',path:'kratos.memory.txt',contents:memory.toString()},
  {type:'Text',path:'identity.schema.txt',contents:(await read('identity.schema.txt')).toString()},
];
for (const [path, source] of [
  ['worker.mjs','worker.mjs'], ['runtime.mjs','runtime.mjs'],
  ['sql.js','../../../worker/sql.js'], ['telemetry.mjs','../../workers/kratos/telemetry.mjs'],
  ['wasm_exec.js',null],
]) {
  let contents = (await read(path)).toString();
  if (source) assert.equal(digest(contents), digest(await readFile(new URL(source, import.meta.url))), path);
  if (path === 'worker.mjs') {
    assert.equal(contents.split("'cloudflare:sockets'").length, 2);
    contents = contents.replace("'cloudflare:sockets'", "'./socket.mjs'");
  }
  modules.push({type:'ESModule',path,contents});
}
const mf = new Miniflare(convertV4MiniflareOptions({
  host:'127.0.0.1', port:0, telemetry:{enabled:false},
  workers:[{name:'kratos-abort',compatibilityDate:'2026-11-25',modules}],
}));
try {
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await mf.dispatchFetch('http://localhost/');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {opened:1,wrote:true,reads:1,closed:1,
      closedDuringAbort:true,status:503,aborted:true,requests:0});
  }
  console.log('PASS Worker request abort closed the held guest socket once on each run and left no outstanding requests');
} finally {
  await mf.dispose();
}
