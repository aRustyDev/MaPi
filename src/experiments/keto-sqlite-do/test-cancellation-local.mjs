import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const state = mkdtempSync(resolve(tmpdir(), 'keto-scoped-'));
async function freePort() {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}
let worker;
let logs = '';
try {
  const port = await freePort(), inspector = await freePort();
  const envFile = resolve(state, 'empty.env');
  writeFileSync(envFile, '');
  worker = spawn(process.execPath, [resolve(root, 'node_modules/wrangler/bin/wrangler.js'), 'dev', '--local', '--config', resolve(root, 'src/experiments/keto-sqlite-do/cancellation-test.wrangler.jsonc'), '--env-file', envFile, '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(inspector), '--persist-to', resolve(state, 'storage')], { env: { ...process.env, WRANGLER_LOG_PATH: resolve(state, 'wrangler.log'), WRANGLER_SEND_METRICS: 'false' }, stdio: ['ignore', 'pipe', 'pipe'] });
  worker.stdout.on('data', (data) => { logs += data; });
  worker.stderr.on('data', (data) => { logs += data; });
  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let n = 0; n < 200; n++) {
    if (worker.exitCode !== null) throw new Error(`worker exited: ${logs}`);
    try { if ((await fetch(`${base}/health`)).ok) { ready = true; break; } } catch {}
    await delay(100);
  }
  if (!ready) throw new Error(`worker did not start: ${logs}`);
  const response = await fetch(base, { signal: AbortSignal.timeout(15000) });
  const body = await response.text();
  assert.equal(response.status, 200, body);
  console.log(body);
} finally {
  if (worker && worker.exitCode === null && worker.signalCode === null) { const exited = once(worker, 'exit'); worker.kill('SIGTERM'); await exited; }
  rmSync(state, { recursive: true, force: true });
}
