import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(dir, '../../../..');
const state = mkdtempSync(resolve(tmpdir(), 'keto-machine-'));
async function freePort() {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise((done, reject) => server.close(error => error ? reject(error) : done()));
  return port;
}
let worker, logs = '';
try {
  const policy = resolve(state, 'policy.js'), config = resolve(state, 'wrangler.json');
  writeFileSync(policy, `export default ${JSON.stringify(readFileSync(resolve(dir, 'policy.keto.ts'), 'utf8'))};\n`);
  writeFileSync(config, JSON.stringify({ name: 'keto-machine-local', main: resolve(dir, 'local-worker.js'), compatibility_date: '2026-11-18', workers_dev: false, alias: { '../../../.mapi/keto-sqlite-do/policy.js': policy }, durable_objects: { bindings: [{ name: 'GRAPH', class_name: 'KetoGraph' }] }, migrations: [{ tag: 'v1', new_sqlite_classes: ['KetoGraph'] }] }));
  const port = await freePort(), inspector = await freePort();
  const envFile = resolve(state, 'empty.env'); writeFileSync(envFile, '');
  worker = spawn(process.execPath, [resolve(root, 'node_modules/wrangler/bin/wrangler.js'), 'dev', '--local', '--config', config, '--env-file', envFile, '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(inspector), '--persist-to', resolve(state, 'storage')], { env: { ...process.env, WRANGLER_LOG_PATH: resolve(state, 'wrangler.log'), WRANGLER_SEND_METRICS: 'false' }, stdio: ['ignore', 'pipe', 'pipe'] });
  worker.stdout.on('data', x => { logs += x; }); worker.stderr.on('data', x => { logs += x; });
  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let i = 0; i < 200; i++) { if (worker.exitCode !== null) throw Error(logs); try { if ((await fetch(`${base}/health`)).ok) { ready = true; break; } } catch {} await delay(100); }
  assert.ok(ready, logs);
  async function call(path, body = {}) { const response = await fetch(`${base}/${path}`, { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(20000) }); return [response.status, response.status === 200 ? await response.json() : null]; }
  assert.deepEqual(await call('check'), [200, { decision: 'deny' }]);
  assert.equal((await call('grant'))[0], 204);
  assert.deepEqual(await call('check'), [200, { decision: 'allow' }]);
  assert.deepEqual(await call('check', { principalId: 'bob' }), [200, { decision: 'deny' }]);
  assert.deepEqual(await call('check', { projectId: 'project-b', resourceId: 'project-b' }), [200, { decision: 'deny' }]);
  assert.deepEqual(await call('check', { tenantId: 'tenant-b' }), [200, { decision: 'deny' }]);
  assert.equal((await call('revoke'))[0], 204);
  assert.deepEqual(await call('check'), [200, { decision: 'deny' }]);
  console.log('Scoped project permission through Keto OPL passed.');
} finally {
  if (worker && worker.exitCode === null && worker.signalCode === null) { const exited = once(worker, 'exit'); worker.kill('SIGTERM'); await exited; }
  rmSync(state, { recursive: true, force: true });
}
