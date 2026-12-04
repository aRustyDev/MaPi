import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

async function port() {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const value = server.address().port;
  await new Promise(done => server.close(done));
  return value;
}
const dir = await mkdtemp(resolve(tmpdir(), 'mapi-authority-router-'));
const digest = 'a'.repeat(64);
const common = { version: 1, nonce: 'nonce', projectId: 'project' };
const bootstrap = { ...common, snapshotDigest: digest, replayThrough: 0, clients: 0, replays: 0 };
const source = { ...bootstrap, holdId: 'hold', clientEvidence: digest, custodyEvidence: digest, replayEvidence: digest, rpEvidence: digest };
const cases = [
  ['/v1/inventory/bootstrap/verify', bootstrap],
  ['/v1/inventory/authority/bootstrap/register', { projectId: 'project', evidence: { projectId: 'project' }, signature: 'A'.repeat(86) }],
  ['/v1/inventory/source/client/verify', source],
  ['/v1/recovery/control/recovery-preparation', { ...common, recoveryId: 'recovery', epoch: 'epoch', origin: 'https://issuer.invalid', objectId: 'owner', generation: 1, backupDigest: digest }],
  ['/v1/recovery/inventory/status', { projectId: 'project', args: [] }],
  ['/v1/recovery/custody/verifyCustody', { projectId: 'project', args: [{ ...common }] }],
  ['/v1/recovery/policy/authorizeStore', { args: [{ ...common }] }],
];

async function run({ access, enabled, local = true }) {
  const address = await port(), inspector = await port(), configPath = resolve(dir, 'wrangler.json');
  const config = {
    name: 'mapi-authority-router-test', main: resolve('scripts/recovery-authority-router-test-worker.mjs'),
    compatibility_date: '2026-11-25', vars: { MAPI_LOCAL_TEST: local ? '1' : '0', MAPI_RECOVERY_AUTHORITY_HTTP_STAGING_ENABLED: enabled ? '1' : '0' },
    ...(access ? { access: { dev: { aud: 'test-audience' } } } : {}),
  };
  await writeFile(configPath, JSON.stringify(config), { mode: 0o600 });
  const server = spawn(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'dev', '--local', '--config', configPath,
    '--ip', '127.0.0.1', '--port', String(address), '--inspector-port', String(inspector), '--persist-to', resolve(dir, 'state')],
    { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, WRANGLER_LOG_PATH: resolve(dir, 'wrangler.log'), WRANGLER_SEND_METRICS: 'false' } });
  const origin = `http://127.0.0.1:${address}`;
  try {
    let ready = false;
    for (let i = 0; i < 100; i++) {
      if (server.exitCode !== null) throw Error('Local Worker exited');
      try { if ((await fetch(`${origin}/ready`)).status === 204) { ready = true; break; } } catch {}
      await delay(200);
    }
    assert(ready, 'Local Worker unavailable');
    for (const [path, body] of cases) {
      const response = await fetch(origin + path, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-access-jwt-assertion': 'forged', 'x-proof-audience': 'test-audience' }, body: JSON.stringify(body) });
      assert.equal(response.status, !enabled || !local ? 404 : access ? 200 : 403, path);
      if (access && enabled && local) assert.equal(response.headers.get('cache-control'), 'no-store', path);
    }
    const wrong = await fetch(origin + '/v1/recovery/policy/registerOwner', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ args: ['project', 'client'] }) });
    assert.equal(wrong.status, enabled && local ? 403 : 404, 'wrong audience');
    const unknown = await fetch(origin + '/v1/recovery/control/not-a-real-operation', { method: 'POST' });
    assert.equal(unknown.status, 404, 'unknown route');
  } finally {
    if (server.exitCode === null && server.signalCode === null) { const stopped = once(server, 'exit'); server.kill('SIGTERM'); await stopped; }
  }
}

async function runBinding() {
  const address = await port(), inspector = await port(), sourcePath = resolve(dir, 'source.json'), targetPath = resolve(dir, 'target.json');
  const source = { name: 'mapi-authority-binding-source', main: resolve('scripts/recovery-authority-binding-test-worker.mjs'), compatibility_date: '2026-11-25',
    access: { dev: { aud: 'test-audience' } }, services: [{ binding: 'AUTHORITY', service: 'mapi-authority-binding-target' }] };
  const target = { name: 'mapi-authority-binding-target', main: resolve('scripts/recovery-authority-router-test-worker.mjs'), compatibility_date: '2026-11-25',
    vars: { MAPI_LOCAL_TEST: '1', MAPI_RECOVERY_AUTHORITY_HTTP_STAGING_ENABLED: '1' } };
  await writeFile(sourcePath, JSON.stringify(source), { mode: 0o600 });
  await writeFile(targetPath, JSON.stringify(target), { mode: 0o600 });
  const server = spawn(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'dev', '--local', '--config', sourcePath, '--config', targetPath,
    '--ip', '127.0.0.1', '--port', String(address), '--inspector-port', String(inspector), '--persist-to', resolve(dir, 'state-binding')],
    { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, WRANGLER_LOG_PATH: resolve(dir, 'binding-wrangler.log'), WRANGLER_SEND_METRICS: 'false' } });
  const origin = `http://127.0.0.1:${address}`;
  try {
    let ready = false;
    for (let i = 0; i < 100; i++) {
      if (server.exitCode !== null) throw Error('Local binding Workers exited');
      try { if ((await fetch(`${origin}/ready`)).status === 204) { ready = true; break; } } catch {}
      await delay(200);
    }
    assert(ready, 'Local binding Workers unavailable');
    const response = await fetch(`${origin}/probe`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { sourceAud: 'test-audience', downstreamStatus: 403 });
  } finally {
    if (server.exitCode === null && server.signalCode === null) { const stopped = once(server, 'exit'); server.kill('SIGTERM'); await stopped; }
  }
}
try {
  await run({ access: false, enabled: true });
  await run({ access: true, enabled: true });
  await run({ access: true, enabled: false });
  await run({ access: true, enabled: true, local: false });
  await runBinding();
  console.log('Staging authority router rejects missing or wrong Access, forged headers, disabled routes and unpropagated service-binding context.');
} finally { await rm(dir, { recursive: true, force: true }); }
