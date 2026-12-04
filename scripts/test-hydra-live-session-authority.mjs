// Hosted synthetic session and local remote-binding caller. Session token and
// cookie are not persisted or logged; only IDs reach the loopback probe.
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { sha256, assertMatchingCandidate } from '../src/workers/hydra-issuer/candidate-manifest.mjs';
import { bootstrapTarget, checkBootstrap } from './hydra-bootstrap-provenance.mjs';

const require = createRequire(import.meta.url);
let dir, child, browser, context, page, phase = 'configuration', mayHaveSession = false, loggedOut = false;
async function port() { const s = createServer().listen(0, '127.0.0.1'); await once(s, 'listening'); const p = s.address().port; await new Promise((ok, fail) => s.close(e => e ? fail(e) : ok())); return p; }
try {
  const e = process.env, pair = await realpath(e.MAPI_HYDRA_TEST_PAIR_DIR), prebuilt = await realpath(e.MAPI_HYDRA_PREBUILT_DIR);
  if (e.MAPI_HYDRA_REMOTE_TEST !== '1' || !e.CLOUDFLARE_API_TOKEN || !/^[0-9a-f]{64}$/.test(e.MAPI_HYDRA_EXPECTED_MANIFEST_SHA256 ?? '')) throw Error('invalid inputs');
  const paths = [e.MAPI_HYDRA_CANDIDATE_MANIFEST, resolve(prebuilt, 'prebuilt-receipt.json'), resolve(prebuilt, 'app-bootstrap.jsonc'), resolve(pair, 'src/workers/hydra-issuer/wrangler.app-bootstrap.jsonc')];
  const hashes = await Promise.all(paths.map(p => sha256(p))), [manifestBytes, receiptBytes, configBytes, originalBytes] = await Promise.all(paths.map(p => readFile(p)));
  const manifest = JSON.parse(manifestBytes), receipt = JSON.parse(receiptBytes), deployment = JSON.parse(await readFile(e.MAPI_HYDRA_BOOTSTRAP_IDENTITIES));
  if (((await stat(e.MAPI_HYDRA_SYNTHETIC_USER_FILE)).mode & 0o777) !== 0o600) throw Error('unprotected user file');
  const user = JSON.parse(await readFile(e.MAPI_HYDRA_SYNTHETIC_USER_FILE));
  assertMatchingCandidate(manifest, manifest); assert.equal(hashes[0], e.MAPI_HYDRA_EXPECTED_MANIFEST_SHA256); assert.equal(receipt.candidateManifestSha256, hashes[0]);
  assert.match(user.projectId ?? '', /^proj_[A-Za-z0-9_-]+$/); assert.ok(typeof user.email === 'string' && user.email.endsWith('@example.test') && typeof user.password === 'string' && user.password);
  const stage = bootstrapTarget(manifest, receipt, configBytes, originalBytes, pair, deployment), target = new URL(manifest.inputs.qualificationOrigin);
  if (target.protocol !== 'https:' || target.origin !== manifest.inputs.qualificationOrigin || ['localhost', '127.0.0.1', '[::1]'].includes(target.hostname)) throw Error('invalid target');
  const scriptHash = await sha256('scripts/test-hydra-live-session-authority.mjs'), probeHash = await sha256('scripts/hydra-live-authority-probe.js');
  phase = 'deployment preflight'; const before = await checkBootstrap({ manifest, stage, identity: deployment, token: e.CLOUDFLARE_API_TOKEN });
  dir = await mkdtemp(resolve(tmpdir(), 'hydra-live-session-authority-'));
  const cfg = { name: `mapi-hydra-live-probe-${randomUUID()}`, account_id: deployment.account, main: resolve('scripts/hydra-live-authority-probe.js'),
    compatibility_date: manifest.toolchain.compatibilityDate, workers_dev: false, preview_urls: false,
    env: { staging: { name: `mapi-hydra-live-probe-${randomUUID()}`, workers_dev: false, preview_urls: false,
      services: [{ binding: 'AUTHORITY', service: deployment.worker, entrypoint: 'HydraSessionAuthority', remote: true }] } } };
  const configPath = resolve(dir, 'probe.jsonc'), envFile = resolve(dir, 'probe.env'), key = randomBytes(32).toString('base64url');
  await writeFile(configPath, JSON.stringify(cfg), { flag: 'wx', mode: 0o600 });
  await writeFile(envFile, `PROBE_KEY=${key}\nTEST_PROJECT_ID=${user.projectId}\nTEST_ORIGIN=${target.origin}\n`, { flag: 'wx', mode: 0o600 });
  const devPort = await port(), inspector = await port(); phase = 'remote binding startup';
  child = spawn(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'dev', '--config', configPath, '--env', 'staging', '--env-file', envFile,
    '--ip', '127.0.0.1', '--port', String(devPort), '--inspector-port', String(inspector), '--persist-to', resolve(dir, 'state')],
    { stdio: ['ignore', 'ignore', 'pipe'], env: { ...e, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: resolve(dir, 'wrangler.log') } });
  child.stderr.resume(); let ready = false;
  for (let i = 0; i < 180; i++) {
    if (child.exitCode !== null) throw Error('runtime stopped');
    try { const r = await fetch(`http://127.0.0.1:${devPort}/`, { signal: AbortSignal.timeout(1000), redirect: 'error' }); if (r.status === 404) { ready = true; break; } } catch { /* startup */ }
    await setTimeout(500);
  }
  assert.ok(ready);
  phase = 'synthetic login';
  const { chromium } = require('playwright'); browser = await chromium.launch({ headless: true }); context = await browser.newContext();
  const unexpected = [];
  async function restrict(c) { await c.route('**/*', async route => { const u = new URL(route.request().url()); if (u.origin !== target.origin) { unexpected.push(u.origin); await route.abort(); } else await route.continue(); }); }
  await restrict(context); page = await context.newPage(); page.setDefaultTimeout(60000); page.setDefaultNavigationTimeout(60000);
  await page.goto(`${target.origin}/login`); await page.getByLabel('Email').fill(user.email);
  await page.getByRole('button', { name: 'Continue', exact: true }).click(); await page.getByTestId('zitadel-input-password').fill(user.password);
  const exchange = page.waitForResponse(r => { const u = new URL(r.url()); return u.origin === target.origin && ['/__nextgen/api/v1/sessions/exchange', '/__nextgen/sessions/exchange'].includes(u.pathname) && r.request().method() === 'POST'; });
  exchange.catch(() => {});
  mayHaveSession = true; await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  const exchangeResponse = await exchange; assert.equal(exchangeResponse.status(), 200);
  const { session } = await exchangeResponse.json();
  assert.equal(session?.state, 'active'); assert.equal(session.project_id, user.projectId);
  assert.match(session.user_id ?? '', /^[A-Za-z0-9_-]{1,128}$/); assert.match(session.session_id ?? '', /^[A-Za-z0-9_-]{1,128}$/);
  await page.waitForURL(`${target.origin}/app`); await page.getByRole('heading', { name: 'Signed in', exact: true }).waitFor();
  const oldCookie = (await context.cookies(target.origin)).find(c => c.name === '__Host-zitadel_session'); assert.ok(oldCookie?.value);
  phase = 'live-session authority RPC';
  const rpc = await fetch(`http://127.0.0.1:${devPort}/probe`, { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ userId: session.user_id, sessionId: session.session_id }), redirect: 'error', signal: AbortSignal.timeout(30000) });
  assert.equal(rpc.status, 200); assert.deepEqual(await rpc.json(), { current: 'unavailable', stale: 'inactive' });
  phase = 'logout'; await page.getByRole('button', { name: 'Sign out', exact: true }).click(); await page.waitForURL(`${target.origin}/login`); loggedOut = true;
  const replay = await browser.newContext();
  try { await restrict(replay); await replay.addCookies([oldCookie]); const p = await replay.newPage(); await p.goto(`${target.origin}/app`); await p.waitForURL(`${target.origin}/login`); }
  finally { await replay.close(); }
  assert.deepEqual(unexpected, []);
  phase = 'deployment postflight'; const after = await checkBootstrap({ manifest, stage, identity: deployment, token: e.CLOUDFLARE_API_TOKEN });
  assert.deepEqual(after, before); assert.deepEqual(await Promise.all(paths.map(p => sha256(p))), hashes);
  assert.equal(await sha256('scripts/test-hydra-live-session-authority.mjs'), scriptHash); assert.equal(await sha256('scripts/hydra-live-authority-probe.js'), probeHash);
  console.log(JSON.stringify({ result: 'passed', candidateManifestSha256: hashes[0], versionIdSha256: before.active.versionIdSha256,
    deploymentIdSha256: before.active.deploymentIdSha256, runnerSha256: scriptHash, probeSha256: probeHash,
    syntheticSessionActive: true, disabledAuthority: 'unavailable', staleRoute: 'inactive', logout: true, replayDenied: true,
    scope: 'hosted app bootstrap with gate disabled; not enabled authority, issuer-to-authority or Hydra token evidence' }));
} catch { console.error(`Live-session authority check failed during ${phase}; sensitive details suppressed.`); process.exitCode = 1; }
finally {
  if (mayHaveSession && !loggedOut && page) {
    try { if (new URL(page.url()).pathname === '/app') await page.getByRole('button', { name: 'Sign out', exact: true }).click({ timeout: 5000 }); } catch { /* session may expire naturally */ }
  }
  if (context) await context.close(); if (browser) await browser.close();
  if (child && child.exitCode === null && child.signalCode === null) { const ended = once(child, 'exit'); child.kill('SIGTERM'); await ended; }
  if (dir) await rm(dir, { recursive: true, force: true });
}
