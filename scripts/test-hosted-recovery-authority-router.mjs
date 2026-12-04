import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const fixtureRoot = process.argv[2];
assert(fixtureRoot, 'private staging fixture required');
const app = JSON.parse(await readFile(resolve(fixtureRoot, 'app/wrangler.json'), 'utf8'));
const dir = await mkdtemp(resolve(tmpdir(), 'mapi-hosted-authority-router-'));
const name = `mapi-authority-router-proof-${randomBytes(8).toString('hex')}`;
const host = new URL(app.vars.MAPI_APP_ORIGIN).hostname.split('.').slice(1).join('.');
const origin = `https://${name}.${host}`, configPath = resolve(dir, 'wrangler.json');
const config = { name, account_id: app.account_id, main: resolve('scripts/recovery-authority-router-test-worker.mjs'),
  compatibility_date: '2026-11-25', workers_dev: true, preview_urls: false,
  vars: { MAPI_LOCAL_TEST: '1', MAPI_RECOVERY_AUTHORITY_HTTP_STAGING_ENABLED: '1' } };
const exec = promisify(execFile), wranglerEnv = { ...process.env, WRANGLER_LOG_PATH: resolve(dir, 'wrangler.log'), WRANGLER_SEND_METRICS: 'false' };
await writeFile(configPath, JSON.stringify(config), { mode: 0o600 });
let deployed = false, cleaned = false;
try {
  await exec('npx', ['wrangler', 'deploy', '--config', configPath], { timeout: 180000, maxBuffer: 2 * 1024 * 1024, env: wranglerEnv });
  deployed = true;
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`${origin}/ready`, { signal: AbortSignal.timeout(5000) })).status === 204) { ready = true; break; } } catch {}
    await delay(1000);
  }
  assert(ready, 'hosted router unavailable');
  const paths = ['/v1/inventory/bootstrap/verify', '/v1/inventory/source/client/verify', '/v1/recovery/control/recovery-preparation',
    '/v1/recovery/inventory/status', '/v1/recovery/custody/verifyCustody', '/v1/recovery/policy/authorizeStore'];
  for (const path of paths) {
    const response = await fetch(origin + path, { method: 'POST', headers: { 'content-type': 'application/json',
      'cf-access-jwt-assertion': 'forged', 'x-proof-audience': 'test-audience' }, body: '{}', signal: AbortSignal.timeout(15000) });
    assert.equal(response.status, 403, path);
  }
  console.log(JSON.stringify({ hostedDirectUnauthenticatedRoutesDenied: paths.length, forgedHeadersDenied: true, liveAccessPolicyTested: false }));
} finally {
  if (deployed) {
    for (let attempt = 0; attempt < 3 && !cleaned; attempt++) {
      try { await exec('npx', ['wrangler', 'delete', '--config', configPath, '--force'], { timeout: 120000, env: wranglerEnv }); cleaned = true; }
      catch { if (attempt < 2) await delay(10000); }
    }
    if (!cleaned) { console.error(`Synthetic Worker cleanup requires retry using ${configPath}`); process.exitCode = 1; }
  } else cleaned = true;
  if (cleaned) await rm(dir, { recursive: true, force: true });
}
