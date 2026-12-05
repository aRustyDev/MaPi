import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stagingWorkers } from './staging-smoke-deployment.mjs';

const [buildArg, outputArg, hyperdriveId] = process.argv.slice(2);
if (!buildArg || !outputArg || !/^[0-9a-f]{32}$/i.test(hyperdriveId || '')) throw new Error('usage: node prepare.mjs <optimized-poc-build> <private-output-dir> <hyperdrive-id>');
const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
if (!/^[0-9a-f]{32}$/i.test(accountId || '')) throw new Error('Set CLOUDFLARE_ACCOUNT_ID to the authorized staging account');
const verifierImage = process.env.KRATOS_VERIFIER_IMAGE;
const workers = stagingWorkers();
const registry = 'registry.cloudflare.com/' + accountId + '/';
if (verifierImage && (!verifierImage.startsWith(registry) || !/^[a-z0-9._/-]+@sha256:[0-9a-f]{64}$/.test(verifierImage.slice(registry.length)))) {
  throw new Error('KRATOS_VERIFIER_IMAGE must be pinned by digest in the staging account registry');
}
const build = resolve(buildArg), output = resolve(outputArg);
if (build === output) throw new Error('output must differ from the build directory');
await mkdir(output, { recursive: true, mode: 0o700 });
for (const file of ['worker.mjs', 'runtime.mjs', 'runtime-memory.mjs', 'telemetry.mjs', 'sql.js', 'wasm_exec.js', 'kratos.wasm', 'kratos.memory.txt', 'identity.schema.txt', 'verifier-worker.mjs', 'verifier-queue.mjs', 'Dockerfile.verifier', 'kratos-verifier-linux', 'memory-manifest.json']) await copyFile(join(build, file), join(output, file));
await copyFile(fileURLToPath(new URL('./ingress.mjs', import.meta.url)), join(output, 'ingress.mjs'));
// Fail closed if the pinned adapter changes: errors may include connection details.
const workerPath = join(output, 'worker.mjs');
let worker = await readFile(workerPath, 'utf8');
const log = "console.error('Kratos request failed:', error.message);";
const dispatch = 'async function dispatchRequest(request, env, admin = false) {';
if (worker.split(log).length !== 2 || worker.split(dispatch).length !== 2) throw new Error('unexpected pinned Worker adapter');
worker = worker.replace(log, "console.error('Kratos request failed');").replace(dispatch, dispatch + "\n  if (env.KRATOS_ENABLED !== 'true') return new Response('Kratos disabled', { status: 503 });");
await writeFile(workerPath, worker, { mode: 0o600 });
const privateConfig = { account_id: accountId, compatibility_date: '2026-12-02', workers_dev: false, preview_urls: false, observability: { enabled: false } };
const image = verifierImage ? { image: verifierImage } : { dockerfile: './Dockerfile.verifier' };
const configs = {
  'verifier.json': { ...privateConfig, name: workers.verifier, main: './verifier-worker.mjs', containers: [{ class_name: 'VerifierContainer', scheduling_policy: 'durable_object', images: { base: image }, observability: { enabled: false } }], durable_objects: { bindings: [{ name: 'VERIFIER_CONTAINER', class_name: 'VerifierContainer' }] }, exports: { VerifierContainer: { type: 'durable-object', storage: 'sqlite' } } },
  'engine.json': { ...privateConfig, name: workers.engine, main: './worker.mjs', rules: [{ type: 'Text', globs: ['**/*.txt'], fallthrough: true }], hyperdrive: [{ binding: 'KRATOS_POSTGRES', id: hyperdriveId }], services: [{ binding: 'KRATOS_VERIFIER', service: workers.verifier }], vars: { KRATOS_PUBLIC_URL: 'http://127.0.0.1:8788', KRATOS_UI_URL: 'http://127.0.0.1:8788', KRATOS_FIXTURE: 'false', KRATOS_ENABLED: 'true' } },
  'ingress.json': { ...privateConfig, name: workers.ingress, main: './ingress.mjs', services: [{ binding: 'KRATOS', service: workers.engine }] },
};
for (const [name, config] of Object.entries(configs)) await writeFile(join(output, name), JSON.stringify(config, null, 2) + '\n', { mode: 0o600 });
const artifactPaths = ['kratos.wasm', 'kratos.memory.txt', 'identity.schema.txt', 'kratos-verifier-linux', 'worker.mjs', 'runtime.mjs', 'runtime-memory.mjs', 'telemetry.mjs', 'sql.js', 'wasm_exec.js', 'verifier-worker.mjs', 'verifier-queue.mjs', 'ingress.mjs', 'engine.json', 'verifier.json', 'ingress.json'];
const sha256 = {};
for (const path of artifactPaths) {
  sha256[path] = createHash('sha256').update(await readFile(join(output, path))).digest('hex');
}
await writeFile(join(output, 'staging-manifest.json'), JSON.stringify({ sha256 }, null, 2) + '\n', { mode: 0o600 });
console.log(`Prepared private configurations in ${output}`);
