import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [runtime, wasm] = process.argv.slice(2);
if (!runtime || !wasm) throw new Error('usage: node cancellation-probe.mjs <wasm_exec.js> <probe.wasm>');
await import(pathToFileURL(resolve(runtime)));
const go = new globalThis.Go();
const { instance } = await WebAssembly.instantiate(await readFile(wasm), go.importObject);
const running = go.run(instance);
let finish;
let pendingStarts = 0;
globalThis.probePending = callback => {
  pendingStarts += 1;
  finish = callback;
};
globalThis.probeRelease = () => { finish = undefined; };
function trackedSignal() {
  const controller = new AbortController();
  const signal = controller.signal;
  let listeners = 0;
  const add = signal.addEventListener.bind(signal);
  const remove = signal.removeEventListener.bind(signal);
  signal.addEventListener = (...args) => { if (args[0] === 'abort') listeners++; return add(...args); };
  signal.removeEventListener = (...args) => { if (args[0] === 'abort') listeners--; return remove(...args); };
  return { controller, signal, count: () => listeners };
}
const start = signal => new Promise(resolve => globalThis.startCancellationProbe(signal, resolve));
try {
  const already = trackedSignal();
  already.controller.abort();
  finish = undefined;
  assert.equal(await start(already.signal), 'canceled');
  assert.equal(already.count(), 0);
  assert.equal(pendingStarts, 0, 'already-aborted input must not start the operation');
  const pending = trackedSignal();
  const aborted = start(pending.signal);
  assert.equal(pending.count(), 1);
  assert.equal(typeof finish, 'function', 'operation must be pending before abort');
  pending.controller.abort();
  assert.equal(await aborted, 'canceled');
  assert.equal(pending.count(), 0, 'abort listener must be removed');
  assert.equal(finish, undefined, 'pending host callback must be discarded');
  const success = trackedSignal();
  const completed = start(success.signal);
  assert.equal(success.count(), 1);
  finish();
  assert.equal(await completed, 'completed');
  assert.equal(success.count(), 0, 'success must remove abort listener');
  assert.equal(finish, undefined, 'completed host callback must be discarded');
  success.controller.abort();
  console.log('PASS pending cancellation, already-aborted input, listener cleanup and successful operation');
} finally {
  globalThis.stopCancellationProbe();
  await running;
}
