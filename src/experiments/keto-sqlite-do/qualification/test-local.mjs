import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
const dir = dirname(fileURLToPath(import.meta.url)), root = resolve(dir, '../../../..');
const state = mkdtempSync(resolve(tmpdir(), 'keto-qualification-'));
async function port() { const server = createServer().listen(0, '127.0.0.1'); await once(server, 'listening'); const p = server.address().port; await new Promise((done, reject) => server.close(error => error ? reject(error) : done())); return p; }
let child, logs = '';
try {
  const config = resolve(state, 'wrangler.json'), envFile = resolve(state, 'empty.env');
  writeFileSync(envFile, '');
  const gate = 'a'.repeat(64);
  writeFileSync(config, JSON.stringify({ vars: { KETO_QUALIFICATION_GATE: gate }, name: 'keto-qualification-local', main: resolve(dir, 'test-worker.js'), compatibility_date: '2026-11-18', workers_dev: false, services: [{ binding: 'QUALIFICATION', service: 'keto-qualification-local', entrypoint: 'Qualification' }], durable_objects: { bindings: [{ name: 'GRAPH', class_name: 'KetoGraph' }] }, migrations: [{ tag: 'v1', new_sqlite_classes: ['KetoGraph'] }] }));
  const p = await port(), inspector = await port(), base = `http://127.0.0.1:${p}`;
  child = spawn(process.execPath, [resolve(root, 'node_modules/wrangler/bin/wrangler.js'), 'dev', '--local', '--config', config, '--env-file', envFile, '--ip', '127.0.0.1', '--port', String(p), '--inspector-port', String(inspector), '--persist-to', resolve(state, 'storage')], { env: { PATH: process.env.PATH, HOME: state, TMPDIR: state, XDG_CONFIG_HOME: state, WRANGLER_LOG_PATH: resolve(state, 'wrangler.log'), WRANGLER_SEND_METRICS: 'false' }, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', x => { logs += x; }); child.stderr.on('data', x => { logs += x; });
  let ready = false;
  for (let i = 0; i < 200; i++) { if (child.exitCode !== null) throw Error(logs); try { if ((await fetch(`${base}/health`, { signal: AbortSignal.timeout(1000) })).ok) { ready = true; break; } } catch {} await delay(100); }
  if (!ready) throw Error(logs);
  const call = async (method, ...args) => { const response = await fetch(base, { method: 'POST', body: JSON.stringify({ method, args }), signal: AbortSignal.timeout(20000) }); assert.equal(response.status, 200); return response.json(); };
  assert.equal(await call('check', 'alpha'), 'deny');
  assert.equal(await call('seed', 'invalid'), 'unavailable');
  assert.equal(await call('grant', 'true'), 'unavailable');
  assert.equal(await call('grant', true), 'ok');
  assert.equal(await call('check', 'alpha'), 'allow');
  assert.equal(await call('grant', false), 'ok');
  assert.equal(await call('check', 'alpha'), 'deny');
  assert.equal(await call('seed', 'opl'), 'ok');
  assert.equal(await call('check', 'alpha'), 'allow');
  assert.equal(await call('check', 'bob'), 'deny');
  assert.equal(await call('check', 'beta'), 'deny');
  assert.equal(await call('check', 'gamma'), 'deny');
  assert.equal(await call('check', 'beta', 'alpha'), 'deny');
  assert.equal(await call('check', 'alpha', 'alpha', 'unknown'), 'unavailable');
  assert.equal(await call('check', 'alpha', 'alpha', 'fault'), 'unavailable');
  assert.equal(await call('check', 'unknown'), 'unavailable');
  const forbidden = await fetch(`${base}/qualification`, { method: 'POST', body: '{}' });
  assert.equal(forbidden.status, 403);
  const invalid = await fetch(`${base}/qualification`, { method: 'POST', headers: { 'x-fixture-gate': gate }, body: JSON.stringify({ method: 'seed', args: ['arbitrary'] }) });
  assert.equal(invalid.status, 400);
  const comparator = spawn(process.execPath, [resolve(dir, 'compare-native.mjs')], { env: { PATH: process.env.PATH, KETO_QUALIFICATION_RELAY: base, KETO_QUALIFICATION_GATE: gate, NODE_USE_ENV_PROXY: '1', HTTP_PROXY: 'http://127.0.0.1:1', HTTPS_PROXY: 'http://127.0.0.1:1', NO_PROXY: '' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = ''; comparator.stdout.on('data', x => { output += x; }); comparator.stderr.on('data', x => { output += x; });
  const [code] = await once(comparator, 'exit');
  assert.equal(code, 0, output);
  console.log(output.trim());
  console.log('Private named qualification binding passed scoped nested, isolation and fail-closed cases locally.');
} finally {
  if (child && child.exitCode === null && child.signalCode === null) { const done = once(child, 'exit'); child.kill('SIGTERM'); await done; }
  rmSync(state, { recursive: true, force: true });
}
