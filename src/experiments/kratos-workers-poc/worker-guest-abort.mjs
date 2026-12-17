// Local only. Keep the public Worker, runtime and packed guest. Replace the
// sockets import with a held PostgreSQL startup exchange, never a real DSN.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

const [build, mode] = process.argv.slice(2);
const active = mode === '--postgres';
assert.ok(build && process.argv.length === (active ? 4 : 3), 'Supply the packed local guest directory');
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
  async fetch(_request, env) {
    const controller = new AbortController();
    const state = prepare(controller, env.PROBE);
    const request = new Request('http://localhost/sessions/whoami', {
      signal: controller.signal, headers: { accept: 'application/json' },
    });
    const response = await worker.fetch(request, {
      KRATOS_POSTGRES: {connectionString:'postgres://fixture:fixture@127.0.0.1:5432/kratos?sslmode=disable'},
      KRATOS_PUBLIC_URL:'http://127.0.0.1:4433', KRATOS_UI_URL:'http://127.0.0.1:4455',
      KRATOS_FIXTURE:'true', KRATOS_VERIFIER:{}, KRATOS_SECRET:crypto.randomUUID(),
    });
    await state.cancelled;
    delete state.cancelled;
    return Response.json({ ...state, status:response.status, aborted:request.signal.aborted,
      requests:globalThis.mapiKratosRequests.size });
  }
};`;

// The read starts only after the guest sends bytes. A startup error, a
// timeout or cleanup after failure cannot satisfy the synchronous close check.
const socket = `
let controller, state, probe;
export function prepare(signalSource, service) {
  probe = service;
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
      async pull() {
        if (!state.wrote) throw Error('no startup packet');
        state.reads++;
        if (probe) {
          const ready = await probe.fetch('http://fixture/hold');
          if (await ready.text() !== 'ACTIVE') throw Error('statement not running');
        }
        queueMicrotask(() => {
          controller.abort();
          state.closedDuringAbort = state.closed === 1;
        });
      },
    }, {highWaterMark:0}),
    close() {
      state.closed++;
      if (probe && controller.signal.aborted) {
        state.cancelled = probe.fetch('http://fixture/cancel').then(async response => {
          if (await response.text() !== 'ROLLED_BACK') throw Error('missing rollback');
        });
      }
      incoming.error(Error('fixture interrupted'));
    },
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
// This bridge translates a close into explicit SQL cancellation. It tests
// signal propagation, not native Hyperdrive disconnect behavior.
const bridge = active ? await import('./postgres-abort-bridge.mjs') : null;
const mf = new Miniflare(convertV4MiniflareOptions({
  host:'127.0.0.1', port:0, telemetry:{enabled:false},
  workers:[{name:'kratos-abort',compatibilityDate:'2026-11-25',modules,
    ...(bridge && {serviceBindings:{PROBE:bridge.handle}})}],
}));
try {
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await mf.dispatchFetch('http://localhost/');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {opened:1,wrote:true,reads:1,closed:1,
      closedDuringAbort:true,status:503,aborted:true,requests:0});
  }
  if (bridge) bridge.verify();
  console.log('PASS Worker request abort closed the held guest socket once on each run and left no outstanding requests');
} finally {
  try { await mf.dispose(); } finally { await bridge?.stop(); }
}
