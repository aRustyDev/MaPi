// Local-only browser rehearsal against exact prebuilt bootstrap modules.
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, randomUUID } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import { createServer as createTLSServer } from 'node:https';
import { createRequire } from 'node:module';
import { createServer as createTCPServer } from 'node:net';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { loadPrebuiltFixture } from './hydra-prebuilt-fixture.mjs';
import { bootstrapTarget } from './hydra-bootstrap-provenance.mjs';
import { exerciseBootstrapBrowser } from './hydra-bootstrap-session-browser.mjs';

const require = createRequire(import.meta.url), { chromium, request: playwrightRequest } = require('playwright');
const dir = await mkdtemp(resolve(tmpdir(), 'hydra-bootstrap-browser-'));
const logDir = await mkdtemp(resolve(tmpdir(), 'hydra-bootstrap-browser-logs-'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
let child, proxy, browser, api, phase = 'configuration';
async function port() {
  const s = createTCPServer().listen(0, '127.0.0.1'); await once(s, 'listening'); const result = s.address().port;
  await new Promise((done, fail) => s.close(error => error ? fail(error) : done())); return result;
}
try {
  const pair = process.env.MAPI_HYDRA_PREBUILT_PAIR, manifestPath = process.env.MAPI_HYDRA_CANDIDATE_MANIFEST, prebuilt = process.env.MAPI_HYDRA_PREBUILT_DIR;
  const moduleDir = resolve(dir, 'modules'), configDir = resolve(dir, 'config');
  await mkdir(moduleDir); await mkdir(configDir);
  const loaded = await loadPrebuiltFixture(pair, manifestPath, moduleDir);
  const receipt = JSON.parse(await readFile(resolve(prebuilt, 'prebuilt-receipt.json'))), configBytes = await readFile(resolve(prebuilt, 'app-bootstrap.jsonc'));
  const originalBytes = await readFile(resolve(pair, 'src/workers/hydra-issuer/wrangler.app-bootstrap.jsonc'));
  const config = JSON.parse(configBytes), identity = { account: config.account_id, worker: config.env.staging.name };
  assert.equal(receipt.candidateManifestSha256, loaded.manifestHash);
  bootstrapTarget(loaded.manifest, receipt, configBytes, originalBytes, pair, identity);
  assert.deepEqual(loaded.manifest.packages.app.modules, loaded.manifest.packages['app-bootstrap'].modules);
  assert.equal(hash(await readFile(resolve(pair, 'worker/assets/zitadel-login.mjs'))), loaded.manifest.artifacts['Login asset']);
  const helperHash = hash(await readFile('scripts/hydra-bootstrap-session-browser.mjs')), testHash = hash(await readFile('scripts/test-hydra-bootstrap-session-local.mjs'));
  const publicPort = await port(), backendPort = await port(), inspector = await port(), origin = `https://127.0.0.1:${publicPort}`;
  config.env.staging.vars.MAPI_APP_ORIGIN = origin; config.main = loaded.scripts.app; config.no_bundle = true;
  const configPath = resolve(configDir, 'app-bootstrap.jsonc'); await writeFile(configPath, JSON.stringify(config), { flag: 'wx' });
  const key = resolve(dir, 'tls-key.pem'), cert = resolve(dir, 'tls-cert.pem');
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert, '-days', '1', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1'], { stdio: 'ignore' });
  proxy = createTLSServer({ key: await readFile(key), cert: await readFile(cert) }, (request, response) => {
    const upstream = httpRequest({ host: '127.0.0.1', port: backendPort, path: request.url, method: request.method, headers: { ...request.headers, host: `127.0.0.1:${backendPort}` } }, reply => {
      const headers = { ...reply.headers };
      for (const localPort of [publicPort, backendPort]) if (typeof headers.location === 'string' && headers.location.startsWith(`http://127.0.0.1:${localPort}/`)) headers.location = origin + headers.location.slice(`http://127.0.0.1:${localPort}`.length);
      response.writeHead(reply.statusCode, headers); reply.pipe(response);
    });
    upstream.on('error', () => { if (!response.headersSent) response.writeHead(502); response.end(); }); request.pipe(upstream);
  });
  proxy.listen(publicPort, '127.0.0.1'); await once(proxy, 'listening');
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 4096, privateKeyEncoding: { type: 'pkcs1', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
  const operator = randomUUID(), envFile = resolve(dir, 'fixture.env');
  await writeFile(envFile, `MAPI_MASTER_KEY=${Buffer.from(JSON.stringify({ id: 'master-key.pem', pem: privateKey })).toString('base64')}\nMAPI_OPERATOR_TOKEN=${operator}\n`, { flag: 'wx', mode: 0o600 });
  child = spawn(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'dev', '--config', configPath, '--env', 'staging', '--local', '--env-file', envFile,
    '--ip', '127.0.0.1', '--port', String(backendPort), '--inspector-port', String(inspector), '--local-upstream', `127.0.0.1:${publicPort}`, '--upstream-protocol', 'https', '--persist-to', resolve(dir, 'state')],
    { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: resolve(logDir, 'wrangler.log') } });
  child.stderr.resume(); browser = await chromium.launch({ headless: true });
  api = await playwrightRequest.newContext({ ignoreHTTPSErrors: true, timeout: 180000, maxRedirects: 0 });
  phase = 'local startup'; let ready = false;
  console.log('Waiting for the isolated local bootstrap.');
  for (let i = 0; i < 300; i++) {
    if (child.exitCode !== null) throw Error('Wrangler stopped');
    try { const r = await api.get(`${origin}/`, { timeout: 1000 }); if (r.status() !== 502) { ready = true; break; } } catch { /* startup */ }
    await setTimeout(200);
  }
  assert.ok(ready);
  console.log('Local bootstrap accepted requests.');
  const auth = { authorization: `Bearer ${operator}` };
  const status = await api.get(`${origin}/_mapi/admin/status`, { headers: auth }); assert.equal(status.status(), 200);
  const state = await status.json(); assert.equal(state.ready, false); assert.equal(state.configurationReady, true); assert.equal(state.recoveryReady, true); assert.equal(state.schemaVersion, 2);
  const init = await api.post(`${origin}/_mapi/admin/init`, { headers: auth, data: { name: 'Synthetic bootstrap rehearsal' } }); assert.equal(init.status(), 200);
  assert.match((await init.json()).projectId, /^proj_[A-Za-z0-9_-]+$/);
  const email = `local-${randomUUID()}@example.test`, password = `A-${randomUUID()}!`;
  const user = await api.post(`${origin}/_mapi/admin/users`, { headers: auth, data: { email, password } }); assert.equal(user.status(), 200);
  console.log('Local synthetic project and user created.');
  phase = 'local browser'; const result = await exerciseBootstrapBrowser({ browser, origin, email, password, ignoreHTTPSErrors: true });
  await loaded.checkFinal(); assert.equal(hash(await readFile('scripts/hydra-bootstrap-session-browser.mjs')), helperHash);
  assert.equal(hash(await readFile('scripts/test-hydra-bootstrap-session-local.mjs')), testHash);
  console.log(JSON.stringify({ result: 'passed', candidateManifestSha256: loaded.manifestHash, runnerSha256: testHash, browserHelperSha256: helperHash,
    ...result, scope: 'local workerd, exact app modules, synthetic origin and secrets; no hosted issuer or Hydra journey' }));
} catch { console.error(`Local bootstrap session rehearsal failed during ${phase}; sensitive details suppressed.`); process.exitCode = 1; }
finally {
  if (browser) await browser.close(); if (api) await api.dispose();
  if (child && child.exitCode === null) { const ended = once(child, 'exit'); child.kill('SIGTERM'); await ended; }
  if (proxy) await new Promise(done => proxy.close(() => done()));
  await rm(dir, { recursive: true, force: true }); await rm(logDir, { recursive: true, force: true });
}
