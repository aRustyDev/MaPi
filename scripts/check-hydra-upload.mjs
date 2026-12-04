import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { hydraUploadHeadroom } from './hydra-upload-size.mjs';

const config = process.argv[2];
assert(config, 'usage: node scripts/check-hydra-upload.mjs <wrangler-config>');
const manifest = JSON.parse(await readFile('worker/generated/hydra-build-manifest.json', 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const wasm = await readFile('worker/generated/hydra.wasm');
assert.equal(manifest.format, 1, 'unsupported build manifest');
assert.equal(wasm.byteLength, manifest.wasmBytes, 'Wasm size differs from manifest');
assert.equal(hash(wasm), manifest.wasmSha256, 'Wasm hash differs from manifest');
assert.equal(hash(await readFile('worker/generated/hydra-wasm-exec.js')), manifest.wasmExecSha256, 'Wasm shim hash differs from manifest');
for (const [directory, entries] of [['experiments/hydra-phase0', manifest.inputSha256], ['worker', manifest.workerSha256]]) {
  assert(entries && typeof entries === 'object', 'missing source hashes');
  for (const [name, expected] of Object.entries(entries)) {
    assert(/^[a-zA-Z0-9_.-]+$/.test(name) && /^[a-f0-9]{64}$/.test(expected), 'invalid manifest input');
    assert.equal(hash(await readFile(`${directory}/${name}`)), expected, `source changed after build: ${name}`);
  }
}
const outdir = await mkdtemp(resolve(tmpdir(), 'mapi-hydra-upload-'));
try {
  const result = await promisify(execFile)(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'deploy', '--dry-run', '--config', resolve(config), '--outdir', outdir], {
    timeout: 120000, maxBuffer: 2 * 1024 * 1024,
    env: { ...process.env, WRANGLER_LOG_PATH: resolve(outdir, 'wrangler.log'), WRANGLER_SEND_METRICS: 'false' },
  });
  const size = hydraUploadHeadroom(result.stdout + result.stderr);
  console.log(JSON.stringify({ wasmSha256: manifest.wasmSha256, compact: manifest.compact, ...size }));
} finally { await rm(outdir, { recursive: true, force: true }); }
