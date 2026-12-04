import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const [runtime, wasm] = process.argv.slice(2);
if (!runtime || !wasm) throw new Error('usage: node transaction-probe.mjs <wasm_exec.js> <probe.wasm>');
await import(pathToFileURL(resolve(runtime)));
globalThis.mapiTransactionProbe = callback => callback();
const go = new globalThis.Go();
let status;
go.exit = code => { status = code; };
const { instance } = await WebAssembly.instantiate(await readFile(wasm), go.importObject);
await go.run(instance);
assert.equal(status, 0, 'synchronous Go callback did not complete');
console.log('PASS synchronous js/wasm callback');
