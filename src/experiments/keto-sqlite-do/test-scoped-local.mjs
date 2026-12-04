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
  worker = spawn(process.execPath, [resolve(root, 'node_modules/wrangler/bin/wrangler.js'), 'dev', '--local', '--config', resolve(root, 'src/experiments/keto-sqlite-do/scoped-test.wrangler.jsonc'), '--env-file', envFile, '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(inspector), '--persist-to', resolve(state, 'storage')], { env: { ...process.env, WRANGLER_LOG_PATH: resolve(state, 'wrangler.log'), WRANGLER_SEND_METRICS: 'false' }, stdio: ['ignore', 'pipe', 'pipe'] });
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
  async function call(identity, path, body) {
    const response = await fetch(`${base}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-test-identity': identity }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  }
  const target = (tenantId, projectId) => ({ tenantId, projectId, action: 'read', resourceType: 'file', resourceId: 'design' });
  const check = (identity, selected, extra = {}) => call(identity, '/fixture/check', { target: selected, ...extra });
  const alpha = target('tenant-a', 'project-a'), beta = target('tenant-a', 'project-b'), gamma = target('tenant-b', 'project-a');
  const decision = (value) => ({ status: value === 'unavailable' ? 503 : 200, body: { decision: value } });
  assert.equal((await call('alpha', '/fixture/grant', { grant: true })).status, 204);
  assert.deepEqual(await check('alpha', alpha), decision('allow'));
  assert.deepEqual(await check('beta', beta), decision('deny'));
  assert.deepEqual(await check('gamma', gamma), decision('deny'));
  assert.deepEqual(await check('alpha', beta), decision('deny'));
  assert.deepEqual(await check('alpha', gamma), decision('deny'));
  assert.deepEqual(await check('alpha', { ...alpha, action: 'write' }), decision('deny'));
  assert.deepEqual(await check('alpha', { ...alpha, resourceType: 'unknown' }), decision('unavailable'));
  assert.deepEqual(await check('alpha', alpha, { fault: true }), decision('unavailable'));
  assert.equal((await call('delta', '/fixture/grant', { grant: true })).status, 204);
  assert.deepEqual(await check('delta', target('a:b', 'c')), decision('allow'));
  assert.deepEqual(await check('epsilon', target('a', 'b:c')), decision('deny'));
  assert.equal((await call('alpha', '/fixture/grant', { grant: false })).status, 204);
  assert.deepEqual(await check('alpha', alpha), decision('deny'), 'first check after acknowledged revoke');
  console.log('Scoped local adapter and SQLite Durable Object fixture passed.');
} finally {
  if (worker && worker.exitCode === null && worker.signalCode === null) { const exited = once(worker, 'exit'); worker.kill('SIGTERM'); await exited; }
  rmSync(state, { recursive: true, force: true });
}
