// Native pinned Kratos and workerd SQLite SessionStore; route scope uses ProjectRegistry and SQLite bindings; identity admission is a fixture.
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
import { build } from 'esbuild';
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
let server, browser, runtime;
const processes = [];
async function stopKratos(process) {
  if (process.exitCode !== null || process.signalCode !== null) return;
  const exited = new Promise(resolve => process.once('exit', resolve));
  process.kill('SIGTERM');
  await exited;
}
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
  const storageMode = 'sqlite';
  let interrupt = false, interrupted = 0;
  async function startKratos(name) {
    const publicPort = await port(); let adminPort; do { adminPort = await port(); } while (adminPort === publicPort);
  const publicURL = `http://127.0.0.1:${publicPort}`, adminURL = `http://127.0.0.1:${adminPort}`;
  const schema = new URL('../../experiments/kratos-workers-poc/identity.schema.json', import.meta.url).pathname;
  const config = {
    version: 'v1.3.0', serve: { public: { host: '127.0.0.1', port: publicPort, base_url: publicURL + '/' }, admin: { host: '127.0.0.1', port: adminPort, base_url: adminURL + '/' } },
    selfservice: { default_browser_return_url: publicURL + '/welcome', allowed_return_urls: [publicURL], methods: { password: { enabled: true } }, flows: { error: { ui_url: publicURL + '/error' }, login: { ui_url: publicURL + '/login', lifespan: '5m' }, registration: { ui_url: publicURL + '/registration' }, settings: { ui_url: publicURL + '/settings' }, recovery: { ui_url: publicURL + '/recovery' }, verification: { ui_url: publicURL + '/verification' }, logout: { after: { default_browser_return_url: publicURL + '/login' } } } },
    identity: { default_schema_id: 'default', schemas: [{ id: 'default', url: 'file://' + schema }] }, hashers: { algorithm: 'argon2' }, log: { level: 'error', leak_sensitive_values: false },
  };
  const configFile = join(temporary, `kratos-${name}.json`); await writeFile(configFile, JSON.stringify(config));

  const dsn = `sqlite://${join(temporary, `kratos-${name}.sqlite`)}?_fk=true`;
  const env = { ...process.env, DSN: dsn, SECRETS_COOKIE: randomBytes(32).toString('hex'), SECRETS_CIPHER: randomBytes(16).toString('hex') };
  execFileSync(binary, ['migrate', 'sql', '-c', configFile, '-e', '--yes'], { env, stdio: 'ignore', timeout: 30000 });
  const kratos = spawn(binary, ['serve', '-c', configFile, '--dev'], { env, stdio: 'ignore' });
  processes.push(kratos);
  let ready = false;
  for (let i = 0; i < 100; i++) {
    if (kratos.exitCode !== null) throw Error('Kratos exited before becoming ready');
    try { if ((await fetch(publicURL + '/health/ready')).ok) { ready = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  if (!ready) throw Error('Kratos did not become ready');
  const password = name === 'a' ? 'correct-password-a-72!' : 'correct-password-b-93!';
  const createdIdentity = await fetch(adminURL + '/identities', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ schema_id: 'default', traits: { email: 'member@example.invalid' }, credentials: { password: { config: { password } } } }) });
  assert.equal(createdIdentity.status, 201); const identity = await createdIdentity.json();
  const service = { async fetch(req) { const path = new URL(req.url).pathname; if (interrupt && path === '/self-service/login' && req.method === 'POST') { interrupt = false; interrupted++; throw Error('injected before dispatch'); } calls.push([name, path]); return fetch(req); } };
  return { publicURL, adminURL, identity, service, password, process: kratos };
  }
  const A = await startKratos('a'), B = await startKratos('b');
  // The harness invokes the loopback fixture through Miniflare dispatchFetch.
  const bundle = await build({ entryPoints: [new URL('./browser-two-project-test-worker.mjs', import.meta.url).pathname], bundle: true, write: false, format: 'esm', platform: 'browser', external: ['cloudflare:workers'] });
  runtime = new Miniflare(convertV4MiniflareOptions({
    host: '127.0.0.1', port: 0, durableObjectsPersist: join(temporary, 'workerd-state'), telemetry: { enabled: false },
    workers: [{ name: 'browser-session-fixture', compatibilityDate: '2026-11-25', modules: [{type:'ESModule', path:'fixture.mjs', contents:bundle.outputFiles[0].text}],
      durableObjects: { SESSIONS: { className: 'LogoutStore', useSQLite: true }, REGISTRY: {className:'FixtureRegistry', useSQLite:true}, BINDINGS: {className:'FixtureBindings', useSQLite:true}, NEXTGEN_APPLICATION: {className:'FixtureOwner', useSQLite:true}, OWNERS: {className:'FixtureIdentityOwners', useSQLite:true} },
      bindings: { KRATOS_ORIGINS: { 'db-a': A.publicURL, 'db-b': B.publicURL }, KRATOS_ADMIN_ORIGINS: { 'db-a': A.adminURL, 'db-b': B.adminURL } } }],
  }));
  await runtime.ready;
  async function rpc(operation, scope, value, options) {
    const result = await runtime.dispatchFetch('http://browser-session.test/rpc', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ operation, scope, value, options }) });
    if (!result.ok) throw Error('Private session fixture unavailable');
    return (await result.json()).value;
  }
  const authority = {
    issue: (scope, jar) => rpc('issue', scope, jar),
    consume: (scope, token) => rpc('consume', scope, token),
    listSelf: (scope, handle, options) => rpc('listSelf', scope, handle, options),
    authenticate: (scope, handle) => rpc('authenticate', scope, handle),
    listIdentity: (scope, id) => rpc('listIdentity', scope, id),
  };
  async function privateCall(path, data) { return runtime.dispatchFetch('http://browser-session.test/' + path, {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(data)}); }
  const adapters = Object.fromEntries([[A, 'db-a'], [B, 'db-b']].map(([instance, database]) => [database, new BrowserAdapter({ storage, service: instance.service, baseURL: instance.publicURL, authority, admit: async ({ scope, identifier }) => {
    const result = await privateCall('admit', {origin:scope.origin, scope, identifier});
    return result.ok && (await result.json()).allowed === true;
  } })]));
  let origin;
  server = createServer({ key: await readFile(join(temporary, 'key.pem')), cert: await readFile(join(temporary, 'cert.pem')) }, async (req, res) => {
    try {
      const url = new URL(req.url, `https://${req.headers.host}`);
      if (url.pathname === '/zitadel-login.mjs') { res.writeHead(200, { 'content-type': 'text/javascript' }); res.end(asset); return; }
      const resolved = await privateCall('resolve', {url: url.href});
      if (!resolved.ok) { res.writeHead(403); res.end(); return; }
      const scope = await resolved.json();
      if (url.pathname === '/login') { const response = renderLogin(scope.projectId); res.writeHead(response.status, Object.fromEntries(response.headers)); res.end(await response.text()); return; }
      if (url.pathname === '/app') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<title>fixture signed in</title>'); return; }
      const chunks = []; for await (const chunk of req) chunks.push(chunk);
      const payload = Buffer.concat(chunks), headers = new Headers();
      for (const [name, value] of Object.entries(req.headers)) if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(', ') : value);
      const request = new Request(url, { method: req.method, headers, ...(payload.length ? { body: payload } : {}) });
      const cookies = (req.headers.cookie || '').split(';').map(value => value.trim());
      if (scope.projectId === 'proj_other' && url.pathname.startsWith('/__nextgen/flows/') && copiedFlowCookie && cookies.includes(copiedFlowCookie)) copiedFlowReached++;
      if (url.pathname === '/sessions' && req.method === 'GET') {
        const names = cookies.filter(x => x.startsWith('__Host-mapi_session='));
        const handle = names.length === 1 ? names[0].slice('__Host-mapi_session='.length) : '';
        const result = await authority.listSelf(scope, handle);
        const status = result.status === 'ok' ? 200 : result.status === 'unauthenticated' ? 401 : 503;
        res.writeHead(status, {'content-type':'application/json','cache-control':'no-store'});
        res.end(JSON.stringify(result)); return;
      }
      if (url.pathname === '/app/session') {
        const names = cookies.filter(x => x.startsWith('__Host-mapi_session='));
        const handle = names.length === 1 ? names[0].slice('__Host-mapi_session='.length) : '';
        if (scope.projectId === 'proj_other' && copiedHandle && handle === copiedHandle) copiedHandleReached++;
        const session = await authority.authenticate(scope, handle);
        res.writeHead(session.status === 'active' ? 200 : session.status === 'unauthenticated' ? 401 : 503, { 'cache-control': 'no-store' });
        res.end(); return;
      }
      const response = await adapters[scope.database].fetch(request, scope);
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
  const secondOrigin = `https://127.0.0.1:${server.address().port}`;
  const seeded = await privateCall('seed', {projects:[
    {origin, projectId:'proj_test', orgId:'org_test', objectName:'owner-a'},
    {origin:secondOrigin, projectId:'proj_other', orgId:'org_other', objectName:'owner-b'},
  ], organizations:[['org_test','db-a','default',1],['org_other','db-b','default',1]]});
  assert.equal(seeded.status, 200);
  assert.notEqual(A.identity.id, B.identity.id);
  assert.notEqual(A.password, B.password);
  assert.equal((await privateCall('seed-owners', {rows:[
    ['org_test','db-a','member@example.invalid',A.identity.id],
    ['org_other','db-b','member@example.invalid',B.identity.id],
  ]})).status, 200);
  for (const [projectOrigin, expected] of [[origin,A.identity.id], [secondOrigin,B.identity.id]]) {
    const scope = await (await privateCall('resolve', {url:projectOrigin})).json();
    const admission = await (await privateCall('admit', {origin:projectOrigin, scope, identifier:'member@example.invalid'})).json();
    assert.equal(admission.allowed,true); assert.equal(admission.identityId,expected);
    assert.equal((await (await privateCall('admit', {origin:projectOrigin, scope, identifier:'foreign@example.invalid'})).json()).allowed,false);
  }


  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ ignoreHTTPSErrors: true });
  const page = await context.newPage(); page.setDefaultTimeout(10000);
  async function interruptedFlow(target, projectId) {
    const isolated = await browser.newContext({ ignoreHTTPSErrors: true });
    const client = await isolated.newPage();
    await client.goto(target + '/app');
    const flow = await client.evaluate(async projectId => {
      const response = await fetch('/__nextgen/flows', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ project_id: projectId, purpose: 'login' }) });
      return { status: response.status, body: await response.json() };
    }, projectId);
    assert.equal(flow.status, 201);
    const before = interrupted;
    interrupt = true;
    const statuses = await client.evaluate(async id => {
      const path = '/__nextgen/flows/' + id;
      const submit = await fetch(path + '/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'submit', fields: { identifier: 'member@example.invalid', password: 'correct-password-72!' } }) });
      const retry = await fetch(path);
      return [submit.status, retry.status];
    }, flow.body.id);
    assert.equal(interrupted, before + 1, 'injected fault reached before upstream dispatch');
    assert.deepEqual(statuses, [503, 403]);
    await isolated.close();
  }
  await interruptedFlow(origin, 'proj_test');
  await interruptedFlow(`https://127.0.0.1:${server.address().port}`, 'proj_other');
  const created = page.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/flows'));
  await page.goto(origin + '/login');
  const createdId = (await (await created).json()).id;
  // Copy the actual flow cookie deliberately to a second trusted origin: it
  // still must not authorize a foreign project's read or credential submit.
  const firstCookie = (await context.cookies()).find(c => c.name === '__Host-mapi_flow');
  assert.ok(firstCookie);
  copiedFlowCookie = `${firstCookie.name}=${firstCookie.value}`;
  const foreign = await browser.newContext({ ignoreHTTPSErrors: true });
  await foreign.addCookies([{ name: firstCookie.name, value: firstCookie.value, url: secondOrigin, secure: true, httpOnly: true, sameSite: 'Lax' }]);
  const foreignPage = await foreign.newPage(); await foreignPage.goto(secondOrigin + '/app');
  const countBeforeCrossOrigin = calls.filter(x => x[1] === '/self-service/login').length;
  const foreignStatus = await foreignPage.evaluate(async id => {
    const base = '/__nextgen/flows/' + id;
    const read = await fetch(base, { credentials: 'include' });
    const submit = await fetch(base + '/submit', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'submit', fields: { identifier: 'member@example.invalid', password: 'irrelevant' } }) });
    return [read.status, submit.status];
  }, createdId);
  assert.deepEqual(foreignStatus, [403, 403]);
  assert.equal(copiedFlowReached, 2, 'both requests reach the foreign project with the copied flow cookie');
  assert.equal(calls.filter(x => x[1] === '/self-service/login').length, countBeforeCrossOrigin);
  await foreign.close();
  await page.goto(origin + '/login?flow=' + encodeURIComponent(createdId));
  await page.getByLabel('Email').fill('foreign@example.invalid');
  await page.getByTestId('zitadel-input-password').fill(A.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('alert').getByText('Wrong email or password.').waitFor();
  assert.equal(calls.filter(x => x[1] === '/self-service/login').length, 0);
  await page.getByLabel('Email').fill('member@example.invalid');
  await page.getByTestId('zitadel-input-password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('alert').getByText('Wrong email or password.').waitFor();
  await page.getByTestId('zitadel-input-password').fill(A.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL('**/app');
  const browserHandle = (await context.cookies()).find(c => c.name === '__Host-mapi_session');
  assert.ok(browserHandle);
  const appCheck = () => page.evaluate(() => fetch('/app/session', { credentials: 'include' }).then(r => r.status));
  assert.equal(await appCheck(), 200);
  const scope = await (await privateCall('resolve', {url: origin})).json();
  const live = await authority.authenticate(scope, browserHandle.value);
  assert.equal(live.status, 'active'); assert.equal(live.session.identity.id, A.identity.id);
  const selfList = () => page.evaluate(async () => { const r = await fetch('/sessions', {credentials:'include'}); return {status:r.status, body:await r.json()}; });
  const initialSelf = await selfList();
  assert.equal(initialSelf.status,200); assert.deepEqual(initialSelf.body.sessions, []);
  assert.equal(await page.evaluate(id => fetch('/identities/' + id + '/sessions').then(r => r.status), A.identity.id),404);
  const privateList = async (projectOrigin, id, query = '') => {
    const response = await runtime.dispatchFetch('http://browser-session.test/identities/' + id + '/sessions' + query, {headers:{'x-fixture-origin':projectOrigin}});
    assert.equal(response.status,200); return response.json();
  };
  const emptyIdentityResponse = await fetch(A.adminURL + '/identities', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({schema_id:'default', traits:{email:'empty@example.invalid'}})});
  assert.equal(emptyIdentityResponse.status,201);
  const emptyIdentity = await emptyIdentityResponse.json();
  assert.deepEqual((await privateList(origin, emptyIdentity.id)).sessions, []);
  assert.deepEqual((await privateList(secondOrigin, A.identity.id)).sessions, []);

  const missing = await browser.newContext({ ignoreHTTPSErrors: true });
  const missingPage = await missing.newPage(); await missingPage.goto(origin + '/app');
  assert.equal(await missingPage.evaluate(() => fetch('/app/session').then(r => r.status)), 401);
  assert.equal(await missingPage.evaluate(() => fetch('/sessions').then(r => r.status)), 401);
  await missing.close();
  const other = await browser.newContext({ ignoreHTTPSErrors: true });
  const otherPage = await other.newPage(); await otherPage.goto(secondOrigin + '/app');
  assert.equal(await otherPage.evaluate(() => fetch('/app/session').then(r => r.status)), 401);
  copiedHandle = browserHandle.value;
  await other.addCookies([{ name: browserHandle.name, value: browserHandle.value, url: secondOrigin, secure: true, httpOnly: true, sameSite: 'Lax' }]);
  assert.equal(await otherPage.evaluate(() => fetch('/app/session', { credentials: 'include' }).then(r => r.status)), 401);
  assert.equal(copiedHandleReached, 1, 'the copied handle reaches the foreign project');
  await other.close();
  const contextB = await browser.newContext({ ignoreHTTPSErrors: true });
  const pageB = await contextB.newPage(); pageB.setDefaultTimeout(10000);
  await pageB.goto(secondOrigin + '/login');
  await pageB.getByLabel('Email').fill('member@example.invalid');
  await pageB.getByTestId('zitadel-input-password').fill(A.password);
  await pageB.getByRole('button', { name: 'Sign in', exact: true }).click();
  await pageB.getByRole('alert').getByText('Wrong email or password.').waitFor();
  await pageB.getByTestId('zitadel-input-password').fill(B.password);
  await pageB.getByRole('button', { name: 'Sign in', exact: true }).click();
  await pageB.waitForURL('**/app');
  const handleB = (await contextB.cookies()).find(c => c.name === '__Host-mapi_session');
  assert.ok(handleB);
  const scopeB = await (await privateCall('resolve', {url: secondOrigin})).json();
  const liveB = await authority.authenticate(scopeB, handleB.value);
  assert.equal(liveB.status, 'active'); assert.equal(liveB.session.identity.id, B.identity.id);
  const inventoryA = await authority.listIdentity(scope, A.identity.id);
  const inventoryB = await authority.listIdentity(scopeB, B.identity.id);
  assert.deepEqual(inventoryA.sessions.map(s => s.id), [live.session.id]);
  assert.deepEqual(inventoryB.sessions.map(s => s.id), [liveB.session.id]);
  assert.deepEqual((await authority.listIdentity(scopeB, A.identity.id)).sessions, []);
  const checkB = () => pageB.evaluate(() => fetch('/app/session', { credentials: 'include' }).then(r => r.status));
  assert.equal(await checkB(), 200);
  const neighborContext = await browser.newContext({ignoreHTTPSErrors:true});
  const neighborPage = await neighborContext.newPage();
  await neighborPage.goto(origin + '/login');
  await neighborPage.getByLabel('Email').fill('member@example.invalid');
  await neighborPage.getByTestId('zitadel-input-password').fill(A.password);
  await neighborPage.getByRole('button', {name:'Sign in', exact:true}).click();
  await neighborPage.waitForURL('**/app');
  const neighborHandle = (await neighborContext.cookies()).find(c => c.name === '__Host-mapi_session');
  const neighborLive = await authority.authenticate(scope, neighborHandle.value);
  assert.equal(neighborLive.status, 'active');
  assert.equal(neighborLive.session.identity.id, A.identity.id);
  assert.deepEqual((await selfList()).body.sessions.map(s => s.id), [neighborLive.session.id]);
  const firstPage = await privateList(origin, A.identity.id, '?limit=1');
  assert.equal(firstPage.sessions.length,1); assert.ok(firstPage.nextCursor);
  const secondPage = await privateList(origin, A.identity.id, '?limit=1&cursor=' + encodeURIComponent(firstPage.nextCursor));
  assert.deepEqual([...firstPage.sessions, ...secondPage.sessions].map(s => s.id).sort(), [live.session.id, neighborLive.session.id].sort());
  assert.equal(secondPage.nextCursor,null);

  const before = await (await privateCall('intent-count', {scope})).json();
  // The application loses this successful response and retries the same handle.
  const lostReply = await privateCall('logout', {scope, handle:browserHandle.value});
  assert.equal(lostReply.status, 200);
  await lostReply.body.cancel();
  const adminAfter = await fetch(A.adminURL + '/sessions/' + encodeURIComponent(live.session.id));
  assert.ok(adminAfter.status === 404 || (adminAfter.ok && (await adminAfter.json()).active === false));
  assert.equal((await (await privateCall('logout', {scope, handle:browserHandle.value})).json()).status, 'complete');
  assert.equal(await (await privateCall('intent-count', {scope})).json(), before + 1);
  assert.equal((await authority.authenticate(scope, neighborHandle.value)).status, 'active');
  const revoked = await fetch(A.adminURL + '/sessions/' + encodeURIComponent(neighborLive.session.id), { method: 'DELETE' });
  assert.equal(revoked.status, 204);
  assert.equal((await authority.authenticate(scope, neighborHandle.value)).status, 'unauthenticated');
  await neighborContext.close();
  assert.equal(await appCheck(), 401, 'application authentication after browser logout and reply replay');
  assert.equal((await selfList()).status, 401, 'revoked handle cannot list sessions');
  assert.equal(await checkB(), 200, 'other project remains active');
  await stopKratos(B.process);
  assert.equal(await checkB(), 503, 'an unavailable backend cannot authorize a known handle');
  assert.equal(await pageB.evaluate(() => fetch('/sessions', { credentials: 'include' }).then(response => response.status)), 503);
  // A known-live route is invalidated in the registry while its private binding remains stale.
  const beforeStale = calls.length;
  const whoamiBeforeStale = await rpc('whoamiCalls', scopeB, null);
  assert.equal((await privateCall('bump', {origin: secondOrigin})).status, 200);
  assert.equal(await checkB(), 403);
  assert.equal(calls.length, beforeStale, 'stale route is rejected before browser backend dispatch');
  assert.equal(await rpc('whoamiCalls', scopeB, null), whoamiBeforeStale, 'stale route is rejected before WhoAmI dispatch');
  await contextB.close();
  assert.deepEqual(calls.filter(([, path]) => path === '/self-service/login').map(([backend]) => backend), ['a', 'a', 'b', 'b', 'a']);
  assert.ok(operations.some(([m, p, s]) => m === 'POST' && p.endsWith('/flows') && s === 201));
  assert.ok(operations.some(([m, p, s]) => m === 'GET' && p.endsWith('/' + createdId) && s === 200));
  assert.ok(operations.some(([m, p, s]) => m === 'POST' && p.endsWith('/submit') && s === 400));
  assert.ok(operations.some(([m, p, s]) => m === 'POST' && p.endsWith('/submit') && s === 200));
  assert.ok(operations.some(([m, p, s]) => m === 'POST' && p.endsWith('/sessions/exchange') && s === 200));
  console.log(`Two independent Kratos projects; interrupted submits fenced and fresh flows succeed. Pinned @zitadel/components ${metadata.version} standalone sha256=${createHash('sha256').update(asset).digest('hex')}: real Chromium create/read/submit/retry/exchange, SQLite ownership with live stock Admin identity validation, admission denial and two-origin isolation passed against native Kratos v26.2.0 (${storageMode}) workerd SQLite session authority, live cookie WhoAmI and immediate revocation; route scope uses ProjectRegistry and SQLite bindings; identity admission is a fixture.`);
} finally {
  await browser?.close();
  await runtime?.dispose();
  await Promise.all(processes.map(stopKratos));
  if (server) await new Promise(resolve => server.close(resolve));
  await rm(temporary, { recursive: true, force: true });
}
