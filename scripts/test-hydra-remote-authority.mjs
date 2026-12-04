// Local probe with a remote binding to the reviewed synthetic bootstrap.
// It uses fixed, fake user/session IDs; no session credential is sent.
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { sha256, assertMatchingCandidate } from '../src/workers/hydra-issuer/candidate-manifest.mjs';
import { bootstrapTarget, checkBootstrap } from './hydra-bootstrap-provenance.mjs';

let dir, child, phase = 'configuration', diagnostics = '';
async function port() { const s = createServer().listen(0, '127.0.0.1'); await once(s, 'listening'); const p = s.address().port; await new Promise((ok, fail) => s.close(e => e ? fail(e) : ok())); return p; }
try {
  const e = process.env, pair = await realpath(e.MAPI_HYDRA_TEST_PAIR_DIR), prebuilt = await realpath(e.MAPI_HYDRA_PREBUILT_DIR);
  if (e.MAPI_HYDRA_REMOTE_TEST !== '1' || !e.CLOUDFLARE_API_TOKEN || !/^[0-9a-f]{64}$/.test(e.MAPI_HYDRA_EXPECTED_MANIFEST_SHA256 ?? '')) throw Error('invalid inputs');
  const paths = [e.MAPI_HYDRA_CANDIDATE_MANIFEST, resolve(prebuilt, 'prebuilt-receipt.json'), resolve(prebuilt, 'app-bootstrap.jsonc'), resolve(pair, 'src/workers/hydra-issuer/wrangler.app-bootstrap.jsonc')];
  const beforeHashes = await Promise.all(paths.map(path => sha256(path))), [manifestBytes, receiptBytes, configBytes, originalBytes] = await Promise.all(paths.map(path => readFile(path)));
  const manifest = JSON.parse(manifestBytes), receipt = JSON.parse(receiptBytes), identity = JSON.parse(await readFile(e.MAPI_HYDRA_BOOTSTRAP_IDENTITIES));
  const synthetic = JSON.parse(await readFile(e.MAPI_HYDRA_SYNTHETIC_USER_FILE));
  assertMatchingCandidate(manifest, manifest); assert.equal(beforeHashes[0], e.MAPI_HYDRA_EXPECTED_MANIFEST_SHA256);
  assert.equal(receipt.candidateManifestSha256, beforeHashes[0]);
  assert.match(synthetic.projectId ?? '', /^proj_[A-Za-z0-9_-]+$/);
  const stage = bootstrapTarget(manifest, receipt, configBytes, originalBytes, pair, identity), target = new URL(manifest.inputs.qualificationOrigin);
  if (target.protocol !== 'https:' || target.origin !== manifest.inputs.qualificationOrigin || ['localhost', '127.0.0.1', '[::1]'].includes(target.hostname)) throw Error('invalid target');
  const scriptHash = await sha256('scripts/test-hydra-remote-authority.mjs'), probeHash = await sha256('scripts/hydra-remote-authority-probe.js');
  phase = 'deployment preflight'; const deploymentBefore = await checkBootstrap({ manifest, stage, identity, token: e.CLOUDFLARE_API_TOKEN });
  dir = await mkdtemp(resolve(tmpdir(), 'hydra-remote-authority-'));
  const config = { name: `mapi-hydra-probe-${randomUUID()}`, account_id: identity.account, main: resolve('scripts/hydra-remote-authority-probe.js'),
    compatibility_date: manifest.toolchain.compatibilityDate, workers_dev: false, preview_urls: false,
    env: { staging: { name: `mapi-hydra-probe-${randomUUID()}`, workers_dev: false, preview_urls: false,
      services: [{ binding: 'AUTHORITY', service: identity.worker, entrypoint: 'HydraSessionAuthority', remote: true }] } } };
  const configPath = resolve(dir, 'probe.jsonc'), envFile = resolve(dir, 'probe.env'), key = randomBytes(32).toString('base64url');
  await writeFile(configPath, JSON.stringify(config), { flag: 'wx', mode: 0o600 });
  await writeFile(envFile, `PROBE_KEY=${key}\nTEST_PROJECT_ID=${synthetic.projectId}\nTEST_ORIGIN=${target.origin}\n`, { flag: 'wx', mode: 0o600 });
  const devPort = await port(), inspector = await port();
  phase = 'remote binding startup';
  child = spawn(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'dev', '--config', configPath, '--env', 'staging', '--env-file', envFile,
    '--ip', '127.0.0.1', '--port', String(devPort), '--inspector-port', String(inspector), '--persist-to', resolve(dir, 'state')],
    { stdio: ['ignore', 'ignore', 'pipe'], env: { ...e, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: resolve(dir, 'wrangler.log') } });
  child.stderr.on('data', data => { diagnostics = (diagnostics + data.toString()).slice(-16000); });
  let ready = false;
  for (let i = 0; i < 180; i++) {
    if (child.exitCode !== null) throw Error('local runtime stopped');
    try { const r = await fetch(`http://127.0.0.1:${devPort}/`, { signal: AbortSignal.timeout(1000), redirect: 'error' }); if (r.status === 404) { ready = true; break; } } catch { /* startup */ }
    await setTimeout(500);
  }
  assert.ok(ready);
  phase = 'remote authority RPC';
  const response = await fetch(`http://127.0.0.1:${devPort}/probe`, { method: 'POST', headers: { authorization: `Bearer ${key}` }, redirect: 'error', signal: AbortSignal.timeout(30000) });
  assert.equal(response.status, 200); const observed = await response.json();
  assert.deepEqual(observed, { matching: 'unavailable', stale: 'inactive', foreign: 'inactive', malformed: 'inactive' });
  phase = 'deployment postflight';
  const deploymentAfter = await checkBootstrap({ manifest, stage, identity, token: e.CLOUDFLARE_API_TOKEN });
  assert.deepEqual(deploymentAfter, deploymentBefore); assert.deepEqual(await Promise.all(paths.map(path => sha256(path))), beforeHashes);
  assert.equal(await sha256('scripts/test-hydra-remote-authority.mjs'), scriptHash); assert.equal(await sha256('scripts/hydra-remote-authority-probe.js'), probeHash);
  console.log(JSON.stringify({ result: 'passed', candidateManifestSha256: beforeHashes[0], versionIdSha256: deploymentBefore.active.versionIdSha256,
    deploymentIdSha256: deploymentBefore.active.deploymentIdSha256, runnerSha256: scriptHash, probeSha256: probeHash, observed,
    scope: 'local caller using a remote service binding to the disabled hosted app; fake session identity; not active-session or Hydra mint evidence' }));
} catch {
  const classification = /failed to start the remote proxy session/i.test(diagnostics) ? 'remote-proxy-startup' : /authentication|not authenticated|unauthorized/i.test(diagnostics) ? 'authentication' : 'unclassified';
  console.error(`Remote authority probe failed during ${phase}; class=${classification}; sensitive diagnostics suppressed.`); process.exitCode = 1;
} finally {
  if (child && child.exitCode === null && child.signalCode === null) { const ended = once(child, 'exit'); child.kill('SIGTERM'); await ended; }
  if (dir) await rm(dir, { recursive: true, force: true });
}
