// Native pinned Kratos and workerd SQLite SessionStore; scope admission is a fixture.
import assert from 'node:assert/strict';
import { createHash, randomBytes, webcrypto } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:https';
import { createServer as createSocketServer } from 'node:net';
import { createRequire } from 'node:module';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { chromium } from 'playwright';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { BrowserAdapter } from './browser-adapter.mjs';
import { renderLogin } from '../../../worker/login-ui.js';
globalThis.crypto ??= webcrypto;
const require = createRequire(import.meta.url);
const packageFile = require.resolve('@zitadel/components/package.json');
const metadata = JSON.parse(await readFile(packageFile, 'utf8'));
assert.equal(metadata.version, '0.7.0');
const asset = await readFile(join(dirname(packageFile), 'dist/standalone.mjs'));
assert.equal(createHash('sha256').update(asset).digest('hex'), '4cd4ca98f561ef8d3d9fbc0aea0a8c617ba549291caadcabbd7f9cbfd5271a36');
const temporary = await mkdtemp(join(tmpdir(), 'mapi-component-'));
let server, browser, kratos, container, runtime;
try {
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', join(temporary, 'key.pem'), '-out', join(temporary, 'cert.pem'), '-days', '1', '-subj', '/CN=localhost'], { stdio: 'ignore' });
  const store = new Map(), calls = [], operations = [];
  let copiedFlowReached = 0, copiedHandleReached = 0;
  let copiedFlowCookie, copiedHandle;
  const storage = { async get(k) { return store.get(k); }, async put(k, v) { store.set(k, structuredClone(v)); }, async delete(k) { store.delete(k); } };
  const binary = process.env.MAPI_KRATOS_BINARY || '/private/tmp/mapi-kratos-stock-v26/kratos';
  const version = execFileSync(binary, ['version'], { encoding: 'utf8' });
  assert.match(version, /v26\.2\.0/); assert.match(version, /9d7085948039ffb8960160d4979f71527b5cf4d5/);
  async function port() {
    for (;;) {
      const socket = createSocketServer();
      await new Promise(resolve => socket.listen(0, '127.0.0.1', resolve));
      const selected = socket.address().port; await new Promise(resolve => socket.close(resolve));
      if (![4433, 4434, 4455, 4456, 18473].includes(selected)) return selected;
    }
  }
  const publicPort = await port(); let adminPort; do { adminPort = await port(); } while (adminPort === publicPort);
  const publicURL = `http://127.0.0.1:${publicPort}`, adminURL = `http://127.0.0.1:${adminPort}`;
  const schema = new URL('../../experiments/kratos-workers-poc/identity.schema.json', import.meta.url).pathname;
  const config = {
    version: 'v1.3.0', serve: { public: { host: '127.0.0.1', port: publicPort, base_url: publicURL + '/' }, admin: { host: '127.0.0.1', port: adminPort, base_url: adminURL + '/' } },
    selfservice: { default_browser_return_url: publicURL + '/welcome', allowed_return_urls: [publicURL], methods: { password: { enabled: true } }, flows: { error: { ui_url: publicURL + '/error' }, login: { ui_url: publicURL + '/login', lifespan: '5m' }, registration: { ui_url: publicURL + '/registration' }, settings: { ui_url: publicURL + '/settings' }, recovery: { ui_url: publicURL + '/recovery' }, verification: { ui_url: publicURL + '/verification' }, logout: { after: { default_browser_return_url: publicURL + '/login' } } } },
    identity: { default_schema_id: 'default', schemas: [{ id: 'default', url: 'file://' + schema }] }, hashers: { algorithm: 'argon2' }, log: { level: 'error', leak_sensitive_values: false },
  };
  const configFile = join(temporary, 'kratos.json'); await writeFile(configFile, JSON.stringify(config));
  const storageMode = process.env.MAPI_KRATOS_STORAGE || 'postgres';
  if (!['postgres', 'sqlite'].includes(storageMode)) throw Error('MAPI_KRATOS_STORAGE must be postgres or sqlite');
  let dsn;
  if (storageMode === 'sqlite') {
    dsn = `sqlite://${join(temporary, 'kratos.sqlite')}?_fk=true`;
  } else {
    const dbPassword = randomBytes(24).toString('hex');
    container = 'mapi-browser-' + randomBytes(8).toString('hex');
    try { execFileSync('docker', ['run', '-d', '--rm', '--name', container, '-e', 'POSTGRES_PASSWORD', '-e', 'POSTGRES_USER=kratos', '-e', 'POSTGRES_DB=kratos', '-p', '127.0.0.1::5432', 'postgres:17-alpine'], { env: { ...process.env, POSTGRES_PASSWORD: dbPassword }, stdio: ['ignore', 'ignore', 'pipe'], timeout: 60000 }); } catch (cause) { throw new Error('Could not start disposable PostgreSQL: ' + String(cause.stderr || '').replaceAll(dbPassword, '[redacted]')); }
    let dbReady = false;
    for (let i = 0; i < 100; i++) {
      try { execFileSync('docker', ['exec', container, 'pg_isready', '-U', 'kratos', '-d', 'kratos'], { stdio: 'ignore' }); dbReady = true; break; } catch {}
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    if (!dbReady) { try { console.error(execFileSync('docker', ['logs', container], { encoding: 'utf8' })); } catch {} throw Error('Disposable PostgreSQL did not become ready'); }
    const dbPort = execFileSync('docker', ['port', container, '5432'], { encoding: 'utf8' }).trim().split(':').at(-1);
    dsn = `postgres://kratos:${dbPassword}@127.0.0.1:${dbPort}/kratos?sslmode=disable`;
  }
  const env = { ...process.env, DSN: dsn, SECRETS_COOKIE: randomBytes(32).toString('hex'), SECRETS_CIPHER: randomBytes(16).toString('hex') };
  execFileSync(binary, ['migrate', 'sql', '-c', configFile, '-e', '--yes'], { env, stdio: 'ignore', timeout: 30000 });
  kratos = spawn(binary, ['serve', '-c', configFile, '--dev'], { env, stdio: 'ignore' });
  let ready = false;
  for (let i = 0; i < 100; i++) {
    if (kratos.exitCode !== null) throw Error('Kratos exited before becoming ready');
    try { if ((await fetch(publicURL + '/health/ready')).ok) { ready = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  if (!ready) throw Error('Kratos did not become ready');
  const password = 'correct-password-72!';
  const createdIdentity = await fetch(adminURL + '/identities', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ schema_id: 'default', traits: { email: 'member@example.invalid' }, credentials: { password: { config: { password } } } }) });
  assert.equal(createdIdentity.status, 201); const identity = await createdIdentity.json();
  const service = { async fetch(req) { const path = new URL(req.url).pathname; calls.push(path); const response = await fetch(req); console.log('Kratos', req.method, path, response.status); return response; } };
  // The harness invokes the loopback fixture through Miniflare dispatchFetch.
  const modules = await Promise.all(['browser-session-test-worker.mjs', 'session-authority.mjs', 'telemetry.mjs'].map(async path => ({ type: 'ESModule', path, contents: await readFile(new URL('./' + path, import.meta.url), 'utf8') })));
  runtime = new Miniflare(convertV4MiniflareOptions({
    host: '127.0.0.1', port: 0, durableObjectsPersist: join(temporary, 'workerd-state'), telemetry: { enabled: false },
    workers: [{ name: 'browser-session-fixture', compatibilityDate: '2026-11-25', modules,
      durableObjects: { SESSIONS: { className: 'SessionStore', useSQLite: true } },
      bindings: { KRATOS_ORIGIN: publicURL } }],
  }));
  await runtime.ready;
  async function rpc(operation, scope, value) {
    const result = await runtime.dispatchFetch('http://browser-session.test/rpc', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ operation, scope, value }) });
    if (!result.ok) throw Error('Private session fixture unavailable');
    return (await result.json()).value;
  }
  const authority = {
    issue: (scope, jar) => rpc('issue', scope, jar),
    consume: (scope, token) => rpc('consume', scope, token),
    authenticate: (scope, handle) => rpc('authenticate', scope, handle),
  };
  const adapter = new BrowserAdapter({ storage, service, baseURL: publicURL, authority, admit: async ({ identifier }) => identifier === 'member@example.invalid' });
  let origin;
  server = createServer({ key: await readFile(join(temporary, 'key.pem')), cert: await readFile(join(temporary, 'cert.pem')) }, async (req, res) => {
    try {
      const url = new URL(req.url, `https://${req.headers.host}`);
      if (url.pathname === '/zitadel-login.mjs') { res.writeHead(200, { 'content-type': 'text/javascript' }); res.end(asset); return; }
      if (url.pathname === '/login') { const response = renderLogin('proj_test'); res.writeHead(response.status, Object.fromEntries(response.headers)); res.end(await response.text()); return; }
      if (url.pathname === '/app') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<title>fixture signed in</title>'); return; }
      const chunks = []; for await (const chunk of req) chunks.push(chunk);
      const payload = Buffer.concat(chunks), headers = new Headers();
      for (const [name, value] of Object.entries(req.headers)) if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(', ') : value);
      const request = new Request(url, { method: req.method, headers, ...(payload.length ? { body: payload } : {}) });
      const scope = url.hostname === 'localhost'
        ? { projectId: 'proj_test', orgId: 'org_test', generation: 1, origin: url.origin }
        : { projectId: 'proj_other', orgId: 'org_other', generation: 1, origin: url.origin };
      const cookies = (req.headers.cookie || '').split(';').map(value => value.trim());
      if (scope.projectId === 'proj_other' && url.pathname.startsWith('/__nextgen/flows/') && copiedFlowCookie && cookies.includes(copiedFlowCookie)) copiedFlowReached++;
      if (url.pathname === '/app/session') {
        const names = cookies.filter(x => x.startsWith('__Host-mapi_session='));
        const handle = names.length === 1 ? names[0].slice('__Host-mapi_session='.length) : '';
        if (scope.projectId === 'proj_other' && copiedHandle && handle === copiedHandle) copiedHandleReached++;
        const session = await authority.authenticate(scope, handle);
        res.writeHead(session.status === 'active' ? 200 : session.status === 'unauthenticated' ? 401 : 503, { 'cache-control': 'no-store' });
        res.end(); return;
      }
      const response = await adapter.fetch(request, scope);
      operations.push([req.method, url.pathname, response.status]);
      const outgoing = Object.fromEntries(response.headers); const setCookies = response.headers.getSetCookie(); if (setCookies.length) outgoing['set-cookie'] = setCookies;
      res.writeHead(response.status, outgoing); res.end(Buffer.from(await response.arrayBuffer()));
    } catch (e) { console.error(e); res.writeHead(500); res.end(); }
  });
  do {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    if (![4433, 4434, 4455, 4456, 18473].includes(server.address().port)) break;
    await new Promise(resolve => server.close(resolve));
  } while (true);
  origin = `https://localhost:${server.address().port}`;
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ ignoreHTTPSErrors: true });
  const page = await context.newPage(); page.setDefaultTimeout(10000);
  const created = page.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/flows'));
  await page.goto(origin + '/login');
  const createdId = (await (await created).json()).id;
  // Copy the actual flow cookie deliberately to a second trusted origin: it
  // still must not authorize a foreign project's read or credential submit.
  const secondOrigin = `https://127.0.0.1:${server.address().port}`;
  const firstCookie = (await context.cookies()).find(c => c.name === '__Host-mapi_flow');
  assert.ok(firstCookie);
  copiedFlowCookie = `${firstCookie.name}=${firstCookie.value}`;
  const foreign = await browser.newContext({ ignoreHTTPSErrors: true });
  await foreign.addCookies([{ name: firstCookie.name, value: firstCookie.value, url: secondOrigin, secure: true, httpOnly: true, sameSite: 'Lax' }]);
  const foreignPage = await foreign.newPage(); await foreignPage.goto(secondOrigin + '/app');
  const countBeforeCrossOrigin = calls.filter(x => x === '/self-service/login').length;
  const foreignStatus = await foreignPage.evaluate(async id => {
    const base = '/__nextgen/flows/' + id;
    const read = await fetch(base, { credentials: 'include' });
    const submit = await fetch(base + '/submit', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'submit', fields: { identifier: 'member@example.invalid', password: 'irrelevant' } }) });
    return [read.status, submit.status];
  }, createdId);
  assert.deepEqual(foreignStatus, [403, 403]);
  assert.equal(copiedFlowReached, 2, 'both requests reach the foreign project with the copied flow cookie');
  assert.equal(calls.filter(x => x === '/self-service/login').length, countBeforeCrossOrigin);
  await foreign.close();
  await page.goto(origin + '/login?flow=' + encodeURIComponent(createdId));
  await page.getByLabel('Email').fill('foreign@example.invalid');
  await page.getByTestId('zitadel-input-password').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('alert').getByText('Wrong email or password.').waitFor();
  assert.equal(calls.filter(x => x === '/self-service/login').length, 0);
  await page.getByLabel('Email').fill('member@example.invalid');
  await page.getByTestId('zitadel-input-password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('alert').getByText('Wrong email or password.').waitFor();
  await page.getByTestId('zitadel-input-password').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL('**/app');
  const browserHandle = (await context.cookies()).find(c => c.name === '__Host-mapi_session');
  assert.ok(browserHandle);
  const appCheck = () => page.evaluate(() => fetch('/app/session', { credentials: 'include' }).then(r => r.status));
  assert.equal(await appCheck(), 200);
  const scope = { projectId: 'proj_test', orgId: 'org_test', generation: 1, origin };
  const live = await authority.authenticate(scope, browserHandle.value);
  assert.equal(live.status, 'active'); assert.equal(live.session.identity.id, identity.id);
  const missing = await browser.newContext({ ignoreHTTPSErrors: true });
  const missingPage = await missing.newPage(); await missingPage.goto(origin + '/app');
  assert.equal(await missingPage.evaluate(() => fetch('/app/session').then(r => r.status)), 401);
  await missing.close();
  const other = await browser.newContext({ ignoreHTTPSErrors: true });
  const otherPage = await other.newPage(); await otherPage.goto(secondOrigin + '/app');
  assert.equal(await otherPage.evaluate(() => fetch('/app/session').then(r => r.status)), 401);
  copiedHandle = browserHandle.value;
  await other.addCookies([{ name: browserHandle.name, value: browserHandle.value, url: secondOrigin, secure: true, httpOnly: true, sameSite: 'Lax' }]);
  assert.equal(await otherPage.evaluate(() => fetch('/app/session', { credentials: 'include' }).then(r => r.status)), 401);
  assert.equal(copiedHandleReached, 1, 'the copied handle reaches the foreign project');
  await other.close();
  const revoked = await fetch(adminURL + '/sessions/' + encodeURIComponent(live.session.id), { method: 'DELETE' });
  assert.equal(revoked.status, 204);
  assert.equal(await appCheck(), 401, 'first application authentication after direct Kratos revocation');
  assert.equal(calls.filter(x => x === '/self-service/login').length, 2);
  assert.ok(operations.some(([m, p, s]) => m === 'POST' && p.endsWith('/flows') && s === 201));
  assert.ok(operations.some(([m, p, s]) => m === 'GET' && p.endsWith('/' + createdId) && s === 200));
  assert.ok(operations.some(([m, p, s]) => m === 'POST' && p.endsWith('/submit') && s === 400));
  assert.ok(operations.some(([m, p, s]) => m === 'POST' && p.endsWith('/submit') && s === 200));
  assert.ok(operations.some(([m, p, s]) => m === 'POST' && p.endsWith('/sessions/exchange') && s === 200));
  console.log(`Pinned @zitadel/components ${metadata.version} standalone sha256=${createHash('sha256').update(asset).digest('hex')}: real Chromium create/read/submit/retry/exchange, admission denial and two-origin isolation passed against native Kratos v26.2.0 (${storageMode}) workerd SQLite session authority, live cookie WhoAmI and immediate revocation; scope admission is a fixture.`);
} finally {
  await browser?.close();
  await runtime?.dispose();
  if (kratos && kratos.exitCode === null) { kratos.kill('SIGTERM'); await new Promise(resolve => kratos.once('exit', resolve)); }
  if (server) await new Promise(resolve => server.close(resolve));
  if (container) { try { execFileSync('docker', ['rm', '-f', container], { stdio: 'ignore' }); } catch {} }
  await rm(temporary, { recursive: true, force: true });
}
