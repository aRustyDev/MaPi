// Real browser + pinned login component against the isolated service pair.
// All Workers, secrets, clients, users and the relying party are local-only.
import assert from 'node:assert/strict';
import { createHash, createPublicKey, generateKeyPairSync, randomBytes, randomUUID, verify } from 'node:crypto';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { cp, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createServer, request as httpRequest } from 'node:http';
import { createServer as createTLSServer } from 'node:https';
import { createRequire } from 'node:module';
import { createServer as createTCPServer } from 'node:net';
import { tmpdir } from 'node:os';
import { isAbsolute, resolve } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { assertMatchingCandidate, treeDigest } from '../src/workers/hydra-issuer/candidate-manifest.mjs';

const require = createRequire(import.meta.url);
const { chromium, request: playwrightRequest } = require('playwright');
const root = process.cwd(), dir = await mkdtemp(resolve(tmpdir(), 'mapi-hydra-browser-'));
const digest = data => createHash('sha256').update(data).digest('hex');
const fingerprint = async () => ({
  issuerTree: await treeDigest(root, ['src/workers/hydra-issuer', 'src/experiments/hydra-sqlite-do']),
  appTree: await treeDigest(root, ['worker']),
  test: digest(await readFile('scripts/test-hydra-browser.mjs')),
  builder: digest(await readFile('scripts/build-nextgen-hydra-test.sh')),
  assetBuilder: digest(await readFile('scripts/build-login-assets.mjs')),
  pairBuilder: digest(await readFile('scripts/build-hydra-service-pair.mjs')),
  hostedRunner: digest(await readFile('scripts/test-hydra-hosted-rp.mjs')),
});
let child, browser, rp, proxy, api, retainedManifest;
async function port() {
  const server = createTCPServer().listen(0, '127.0.0.1'); await once(server, 'listening');
  const result = server.address().port; await new Promise((done, fail) => server.close(error => error ? fail(error) : done())); return result;
}
try {
  const sources = await fingerprint();
  console.log(`Source SHA-256: issuer ${sources.issuerTree}, app ${sources.appTree}, test ${sources.test}, builder ${sources.builder}, asset builder ${sources.assetBuilder}, pair builder ${sources.pairBuilder}, hosted runner ${sources.hostedRunner}`);
  if (process.env.MAPI_HYDRA_TEST_PREBUILT === '1') assert.ok(process.env.MAPI_HYDRA_TEST_PAIR_DIR && process.env.MAPI_HYDRA_TEST_QUALIFICATION === '1', 'prebuilt mode requires a retained qualification pair');
  if (process.env.MAPI_HYDRA_TEST_PAIR_DIR) {
    const pair = process.env.MAPI_HYDRA_TEST_PAIR_DIR, manifestPath = process.env.MAPI_HYDRA_CANDIDATE_MANIFEST;
    assert.ok(isAbsolute(pair) && manifestPath, 'retained pair and manifest required');
    const manifestBytes = await readFile(manifestPath), manifest = JSON.parse(manifestBytes);
    assertMatchingCandidate(manifest, manifest);
    retainedManifest = manifest;
    assert.equal(sources.issuerTree, manifest.inputs.issuerTreeSha256, 'issuer workspace differs from retained candidate');
    assert.equal(sources.appTree, manifest.inputs.ingressTreeSha256, 'app workspace differs from retained candidate');
    for (const path of ['worker', 'src/workers/hydra-issuer']) {
      const files = async rootPath => (await readdir(resolve(rootPath, path), { withFileTypes: true })).filter(entry => entry.isFile() && entry.name.endsWith('.js')).map(entry => entry.name).sort();
      const names = await files(root);
      assert.deepEqual(await files(pair), names, `retained ${path} source set mismatch`);
      for (const name of names) assert.equal(digest(await readFile(resolve(pair, path, name))), digest(await readFile(resolve(root, path, name))), `retained ${path} source mismatch`);
    }
    for (const name of ['schema.json', 'wasi.js', 'sql.js']) {
      const path = `src/experiments/hydra-sqlite-do/${name}`;
      assert.equal(digest(await readFile(resolve(pair, path))), digest(await readFile(path)), `retained ${path} mismatch`);
    }
    for (const [label, path] of [['Nextgen Wasm', 'worker/generated/nextgen.wasm'], ['Nextgen baseline', 'worker/generated/baseline.json'], ['Login asset', 'worker/assets/zitadel-login.mjs'],
      ['Issuer Wasm', '.mapi/hydra-issuer/issuer.wasm'], ['App source', 'worker/app.js'], ['Issuer source', 'src/workers/hydra-issuer/worker.js'],
      ['App config', 'src/workers/hydra-issuer/wrangler.app-isolated.jsonc'], ['Issuer config', 'src/workers/hydra-issuer/wrangler.jsonc'], ['Bootstrap config', 'src/workers/hydra-issuer/wrangler.app-bootstrap.jsonc']]) {
      assert.equal(digest(await readFile(resolve(pair, path))), manifest.artifacts[label], `retained ${label} mismatch`);
    }
    for (const label of ['issuer', 'app', 'app-bootstrap']) {
      const directory = resolve(pair, `bundle-${label}`);
      const names = (await readdir(directory, { withFileTypes: true })).filter(x => x.isFile() && x.name !== 'README.md' && !x.name.endsWith('.map')).map(x => x.name).sort();
      assert.deepEqual(names, Object.keys(manifest.packages[label].modules).sort(), `retained ${label} module set mismatch`);
      for (const name of names) assert.equal(digest(await readFile(resolve(directory, name))), manifest.packages[label].modules[name], `retained ${label} module mismatch`);
    }
    for (const path of ['worker', 'src', '.mapi']) await cp(resolve(pair, path), resolve(dir, path), { recursive: true, dereference: true });
    if (process.env.MAPI_HYDRA_TEST_PREBUILT === '1') {
      assert.equal(process.env.MAPI_HYDRA_TEST_QUALIFICATION, '1', 'prebuilt mode requires a qualification candidate');
      for (const label of ['issuer', 'app']) {
        await cp(resolve(pair, `bundle-${label}`), resolve(dir, `bundle-${label}`), { recursive: true, dereference: true });
        for (const [name, expected] of Object.entries(manifest.packages[label].modules)) {
          assert.equal(digest(await readFile(resolve(dir, `bundle-${label}`, name))), expected, `copied prebuilt ${label} module mismatch`);
        }
      }
    }
    console.log(`Retained candidate manifest SHA-256: ${digest(manifestBytes)}; inputs and dry-run module files matched before local overrides.`);
  } else {
    const built = spawnSync(process.execPath, ['scripts/build-hydra-service-pair.mjs', dir], { cwd: root, env: process.env, stdio: 'inherit', timeout: 300000 });
    if (built.status !== 0) throw Error(`Service-pair build failed: ${built.error?.message ?? built.status}`);
  }
  const appSource = await readFile(resolve(dir, 'src/workers/hydra-issuer/wrangler.app-isolated.jsonc'));
  const issuerSource = await readFile(resolve(dir, 'src/workers/hydra-issuer/wrangler.jsonc'));
  const app = JSON.parse(appSource), issuer = JSON.parse(issuerSource);
  const qualification = process.env.MAPI_HYDRA_TEST_QUALIFICATION === '1';
  if (qualification) {
    assert.ok(retainedManifest?.inputs.qualificationPreparationSha256, 'qualification manifest required');
    assert.equal(retainedManifest.inputs.qualificationPreparationSha256, digest(await readFile('scripts/prepare-hydra-qualification.mjs')));
    assert.equal(app.env.staging.vars.MAPI_APP_ORIGIN, retainedManifest.inputs.qualificationOrigin);
  }
  assert.equal(app.env.staging.vars.MAPI_HYDRA_ENABLED, qualification ? '1' : '0');
  assert.equal(issuer.env.staging.vars.MAPI_HYDRA_CANDIDATE_ENABLED, qualification ? '1' : '0');
  assert.equal(app.env.staging.vars.MAPI_OFFICIAL_LOGIN, '1');
  assert.deepEqual(app.env.staging.assets, { directory: '../../../worker/assets', binding: 'ASSETS', run_worker_first: true });
  assert.deepEqual(app.env.staging.services, [{ binding: 'HYDRA_ISSUER_WORKER', service: issuer.env.staging.name, entrypoint: 'HydraIssuer' }]);
  assert.deepEqual(issuer.env.staging.services, [{ binding: 'HYDRA_SESSION_AUTHORITY', service: app.env.staging.name, entrypoint: 'HydraSessionAuthority' }]);
  const appPort = await port(), backendPort = await port(), inspector = await port(), origin = `https://127.0.0.1:${appPort}`;
  app.env.staging.vars.MAPI_APP_ORIGIN = origin; app.env.staging.vars.MAPI_HYDRA_ENABLED = '1';
  issuer.env.staging.vars.MAPI_HYDRA_CANDIDATE_ENABLED = '1';
  if (process.env.MAPI_HYDRA_TEST_PREBUILT === '1') {
    app.main = '../../../bundle-app/app.js'; issuer.main = '../../../bundle-issuer/worker.js';
    app.no_bundle = true; issuer.no_bundle = true;
    console.log('Local workerd uses the checked prebuilt issuer and app modules without bundling.');
  }
  const appConfig = resolve(dir, 'src/workers/hydra-issuer/wrangler.app-isolated.jsonc');
  const issuerConfig = resolve(dir, 'src/workers/hydra-issuer/wrangler.jsonc');
  await writeFile(appConfig, JSON.stringify(app)); await writeFile(issuerConfig, JSON.stringify(issuer));
  const keyPath = resolve(dir, 'tls-key.pem'), certPath = resolve(dir, 'tls-cert.pem');
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', keyPath, '-out', certPath, '-days', '1', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1'], { stdio: 'ignore' });
  proxy = createTLSServer({ key: await readFile(keyPath), cert: await readFile(certPath) }, (request, response) => {
    // Give Wrangler its own loopback Host so its local proxy does not rewrite
    // the browser's distinct HTTPS Origin into an HTTP Origin.
    const upstream = httpRequest({ host: '127.0.0.1', port: backendPort, path: request.url, method: request.method, headers: { ...request.headers, host: `127.0.0.1:${backendPort}` } }, reply => {
      // Wrangler's HTTP dev proxy rewrites its own HTTPS upstream redirects to
      // HTTP. Restore only this local proxy origin; leave RP redirects intact.
      const headers = { ...reply.headers };
      if (typeof headers.location === 'string' && headers.location.startsWith(`http://127.0.0.1:${appPort}/`)) {
        headers.location = origin + headers.location.slice(`http://127.0.0.1:${appPort}`.length);
      }
      if (typeof headers.location === 'string' && headers.location.startsWith(`http://127.0.0.1:${backendPort}/`)) {
        headers.location = origin + headers.location.slice(`http://127.0.0.1:${backendPort}`.length);
      }
      response.writeHead(reply.statusCode, headers); reply.pipe(response);
    });
    upstream.on('error', () => { if (!response.headersSent) response.writeHead(502); response.end(); });
    request.pipe(upstream);
  });
  proxy.listen(appPort, '127.0.0.1'); await once(proxy, 'listening');
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 4096, privateKeyEncoding: { type: 'pkcs1', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
  const operator = randomUUID(), envFile = resolve(dir, 'fixture.env');
  await writeFile(envFile, [
    `MAPI_MASTER_KEY=${Buffer.from(JSON.stringify({ id: 'master-key.pem', pem: privateKey })).toString('base64')}`,
    `MAPI_OPERATOR_TOKEN=${operator}`,
    `HYDRA_SYSTEM_SECRET=${randomBytes(32).toString('hex')}`,
    `HYDRA_COOKIE_SECRET=${randomBytes(32).toString('hex')}`,
  ].join('\n') + '\n', { mode: 0o600 });
  for (const [label, path] of [['Nextgen Wasm', 'worker/generated/nextgen.wasm'], ['baseline', 'worker/generated/baseline.json'], ['login asset', 'worker/assets/zitadel-login.mjs'], ['issuer Wasm', '.mapi/hydra-issuer/issuer.wasm']]) {
    console.log(`${label} SHA-256: ${digest(await readFile(resolve(dir, path)))}`);
  }
  console.log(`Config SHA-256: app ${digest(appSource)}, issuer ${digest(issuerSource)}`);
  child = spawn(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'dev', '--config', appConfig, '--config', issuerConfig,
    '--env', 'staging', '--local', '--env-file', envFile, '--ip', '127.0.0.1', '--port', String(backendPort), '--inspector-port', String(inspector),
    '--local-upstream', `127.0.0.1:${appPort}`, '--upstream-protocol', 'https', '--persist-to', resolve(dir, 'state')],
    { cwd: root, stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: resolve(dir, 'wrangler.log') } });
  let errors = ''; child.stderr.on('data', data => { errors = (errors + data.toString()).slice(-12000); });
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ ignoreHTTPSErrors: true });
  // Keep operator/client API traffic separate from the browser cookie jar.
  api = await playwrightRequest.newContext({ ignoreHTTPSErrors: true, timeout: 180000 });
  let ready = false;
  for (let i = 0; i < 300; i++) {
    if (child.exitCode !== null) throw Error(`Wrangler exited before readiness: ${errors}`);
    try { const response = await api.get(`${origin}/`, { timeout: 1000 }); if (response.status() !== 502) { ready = true; break; } } catch { /* still starting */ }
    await setTimeout(200);
  }
  assert.ok(ready, 'Wrangler did not become ready');
  async function admin(path, data) {
    const result = await api.post(`${origin}${path}`, { headers: { authorization: `Bearer ${operator}` }, data, timeout: 240000 });
    assert.equal(result.status(), 200, `operator ${path} returned ${result.status()}`); return result.json();
  }
  const project = await admin('/_mapi/admin/init', { name: 'Browser qualification' });
  const projectId = project.projectId; assert.match(projectId, /^proj_[A-Za-z0-9_-]+$/);
  const email = `browser-${randomUUID()}@example.test`, password = `A-${randomUUID()}!`;
  await admin('/_mapi/admin/users', { email, password });
  if (process.env.MAPI_HYDRA_RP_RUNNER === '1') {
    const userPath = resolve(dir, 'synthetic-user.json');
    await writeFile(userPath, JSON.stringify({ projectId, email, password }), { mode: 0o600 });
    const runner = spawn(process.execPath, ['scripts/test-hydra-hosted-rp.mjs'], { cwd: root, stdio: 'inherit', env: {
      ...process.env, MAPI_HYDRA_ORIGIN: origin, MAPI_HYDRA_TEST_USER_FILE: userPath, MAPI_OPERATOR_TOKEN: operator,
      MAPI_HYDRA_ALLOW_LOOPBACK: '1', MAPI_HYDRA_CANDIDATE_MANIFEST: resolve(process.env.MAPI_HYDRA_CANDIDATE_MANIFEST ?? 'docs/src/reports/hydra-browser-candidate.json'),
    } });
    const [status] = await once(runner, 'exit');
    assert.equal(status, 0, 'reusable RP runner failed against the local service pair');
  }
  let callback;
  rp = createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname !== '/callback') { res.writeHead(404); res.end(); return; }
    callback = url; res.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store' }); res.end('<h1>Local relying party</h1>');
  });
  rp.listen(0, '127.0.0.1'); await once(rp, 'listening');
  const redirect = `http://127.0.0.1:${rp.address().port}/callback`;
  const clientId = `browser-${randomUUID()}`;
  const registration = await api.post(`${origin}/_mapi/admin/hydra/clients`, { headers: { authorization: `Bearer ${operator}` }, data: { clientId, clientName: 'Local browser RP', redirectUris: [redirect] }, timeout: 240000 });
  assert.equal(registration.status(), 201, `client registration returned ${registration.status()}`);
  const client = await registration.json(); assert.equal(client.clientId, clientId); assert.ok(client.clientSecret?.length >= 24);
  const verifier = randomBytes(32).toString('base64url'), state = randomBytes(24).toString('base64url'), nonce = randomBytes(24).toString('base64url');
  const query = new URLSearchParams({ response_type: 'code', client_id: clientId, redirect_uri: redirect, scope: 'openid offline_access', state, nonce,
    code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256' });
  const prefix = `/oauth/${projectId}`, page = await context.newPage();
  page.setDefaultTimeout(60000); page.setDefaultNavigationTimeout(60000);
  const unexpected = [];
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (![origin, new URL(redirect).origin].includes(url.origin)) { unexpected.push(url.origin); await route.abort(); }
    else await route.continue();
  });
  await page.goto(`${origin}${prefix}/authorize?${query}`);
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByTestId('zitadel-input-password').fill(password); await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(`**${prefix}/phase0/continue?challenge=*`);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.waitForURL(`**${prefix}/phase0/consent?consent_challenge=*`);
  await page.getByRole('button', { name: /^Allow / }).click();
  await page.waitForURL(`${redirect}**`); await page.getByRole('heading', { name: 'Local relying party' }).waitFor();
  assert.deepEqual(unexpected, []); assert.ok(callback); assert.equal(callback.searchParams.get('state'), state);
  console.log('Real login component and Hydra consent reached the local RP.');
  const code = callback.searchParams.get('code'); assert.ok(code);
  const auth = `Basic ${Buffer.from(`${encodeURIComponent(clientId)}:${encodeURIComponent(client.clientSecret)}`).toString('base64')}`;
  const exchange = { grant_type: 'authorization_code', code, redirect_uri: redirect, code_verifier: verifier };
  const token = await api.post(`${origin}${prefix}/token`, { headers: { authorization: auth }, form: exchange });
  assert.equal(token.status(), 200, `token exchange returned ${token.status()}`);
  const tokens = await token.json(); assert.ok(tokens.access_token && tokens.refresh_token && tokens.id_token);
  console.log('S256 authorization code exchange returned tokens.');
  const [head, body, sig] = tokens.id_token.split('.');
  const header = JSON.parse(Buffer.from(head, 'base64url')), claims = JSON.parse(Buffer.from(body, 'base64url'));
  assert.equal(header.alg, 'RS256');
  const keysResponse = await api.get(`${origin}${prefix}/jwks`); assert.equal(keysResponse.status(), 200);
  const key = (await keysResponse.json()).keys.find(item => item.kid === header.kid);
  assert.ok(key && verify('RSA-SHA256', Buffer.from(`${head}.${body}`), createPublicKey({ key, format: 'jwk' }), Buffer.from(sig, 'base64url')));
  assert.equal(claims.iss, `${origin}${prefix}`); assert.equal(claims.nonce, nonce);
  assert.ok((Array.isArray(claims.aud) ? claims.aud : [claims.aud]).includes(clientId)); assert.ok(claims.sub && claims.exp > Date.now() / 1000);
  const rotated = await api.post(`${origin}${prefix}/token`, { headers: { authorization: auth }, form: { grant_type: 'refresh_token', refresh_token: tokens.refresh_token } });
  assert.equal(rotated.status(), 200); const successor = await rotated.json(); assert.ok(successor.refresh_token);
  const revoke = await api.post(`${origin}${prefix}/revoke`, { headers: { authorization: auth }, form: { token: successor.refresh_token } });
  assert.equal(revoke.status(), 200); assert.equal(await revoke.text(), '');
  const rejected = await api.post(`${origin}${prefix}/token`, { headers: { authorization: auth }, form: { grant_type: 'refresh_token', refresh_token: successor.refresh_token } });
  assert.equal(rejected.status(), 400);
  const replay = await api.post(`${origin}${prefix}/token`, { headers: { authorization: auth }, form: exchange }); assert.notEqual(replay.status(), 200);
  await page.goto(`${origin}/app`);
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await page.waitForURL(`${origin}/login`);
  await page.goto(`${origin}/app`); await page.waitForURL(`${origin}/login`);
  assert.deepEqual(unexpected, []);
  assert.deepEqual(await fingerprint(), sources, 'source changed during browser test');
  console.log('Pinned Nextgen login component, Hydra consent, S256, signed ID token, refresh, scoped revocation and logout passed in local workerd.');
} finally {
  if (api) await api.dispose();
  if (browser) await browser.close();
  if (rp) { rp.closeAllConnections(); await new Promise(done => rp.close(done)); }
  if (proxy) { proxy.closeAllConnections(); await new Promise(done => proxy.close(done)); }
  if (child && child.exitCode === null && child.signalCode === null) { const stopped = once(child, 'exit'); child.kill('SIGTERM'); await stopped; }
  await rm(dir, { recursive: true, force: true });
}
