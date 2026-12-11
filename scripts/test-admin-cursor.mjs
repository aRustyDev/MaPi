import assert from 'node:assert/strict';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout } from 'node:timers/promises';

async function port() {
  const socket = createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const address = socket.address().port;
  await new Promise(done => socket.close(done));
  return address;
}

const failure = process.env.MAPI_TEST_EVALUATOR_FAILURE === '1';
const rust = process.argv.includes('--rust-evaluator');
let config = failure ? 'scripts/admin-cursor-failure-test.wrangler.jsonc' : 'scripts/admin-cursor-test.wrangler.jsonc';
const dir = await mkdtemp(resolve(tmpdir(), 'mapi-keto-c2-'));
if (rust) {
  const fixture = JSON.parse(await readFile(config, 'utf8'));
  fixture.main = resolve('scripts', fixture.main);
  fixture.alias = {
    '../src/experiments/keto-sqlite-do/owner-snapshot/evaluator-worker.mjs':
      resolve('src/experiments/keto-sqlite-do/owner-snapshot/rust-evaluator-worker.mjs'),
  };
  config = resolve(dir, 'rust-evaluator.jsonc');
  await writeFile(config, JSON.stringify(fixture), { mode: 0o600 });
}
const address = await port();
const inspector = await port();
const envFile = resolve(dir, 'worker.env');
const { privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});
const master = Buffer.from(JSON.stringify({ id: 'master-test', pem: privateKey })).toString('base64');
await writeFile(envFile, `MAPI_MASTER_KEY=${master}\nMAPI_SCHEMA_CONTROL_TOKEN=${randomUUID()}\n`, { mode: 0o600 });

const server = spawn(process.execPath, [
  resolve('node_modules/wrangler/bin/wrangler.js'), 'dev', '--local', '--config', config, '--env-file', envFile,
  '--ip', '127.0.0.1', '--port', String(address), '--inspector-port', String(inspector), '--persist-to', dir,
], {
  stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, WRANGLER_LOG_PATH: resolve(dir, 'wrangler.log'), WRANGLER_SEND_METRICS: 'false' },
});
const diagnostics = [];
for (const stream of [server.stdout, server.stderr]) {
  createInterface({ input: stream }).on('line', line => {
    const event = line.match(/\{"event":"mapi\.admin\.unavailable"[^}]*\}/)?.[0];
    if (event) diagnostics.push(JSON.parse(event));
    else if (stream === server.stderr) process.stderr.write(line + '\n');
  });
}
try {
  let response;
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) throw new Error('local workerd exited');
    try {
      response = await fetch(`http://127.0.0.1:${address}/`, { signal: AbortSignal.timeout(120_000) });
      break;
    } catch (error) {
      if (error.name === 'TimeoutError') throw error;
      await setTimeout(200);
    }
  }
  if (!response) throw new Error('local workerd did not start');
  const result = await response.json();
  console.log(JSON.stringify({ cases: result.cases, points: result.points, writeDenials: result.writeDenials }));
  if (response.status !== 200) throw new Error(`Admin list fixture returned HTTP ${response.status}: ${result.error}`);
  assert.equal(result.ok, true, result.error);
  console.log(failure ?
    'Private Admin list fails closed when the evaluator is unavailable.' :
    'Private Admin per-page authorization and signed continuation checks passed.');
} finally {
  if (server.exitCode === null && server.signalCode === null) {
    const stopped = once(server, 'exit');
    server.kill('SIGTERM');
    await stopped;
  }
  await rm(dir, { recursive: true, force: true });
}
const expected = failure
  ? [['list', 'evaluator_binding', 'http_status']]
  : [['list', 'snapshot', 'capture'], ['create', 'snapshot', 'capture'], ['list', 'evaluator_binding', 'http_status']];
for (const [operation, phase, reason] of expected) {
  const event = diagnostics.find(row => row.operation === operation && row.phase === phase && row.reason === reason);
  assert.deepEqual(event, { event: 'mapi.admin.unavailable', operation, phase, reason });
}
console.log('Redacted availability markers matched the local owner and evaluator failures.');
