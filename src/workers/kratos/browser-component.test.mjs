// Local Playwright contract fixture. Kratos and session authority are synthetic;
// only the pinned standalone component and browser HTTP behavior are real.
import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:https';
import { createRequire } from 'node:module';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { chromium } from 'playwright';
import { BrowserAdapter } from './browser-adapter.mjs';
import { renderLogin } from '../../../worker/login-ui.js';
globalThis.crypto ??= webcrypto;
const require = createRequire(import.meta.url);
const packageFile = require.resolve('@zitadel/components/package.json');
const metadata = JSON.parse(await readFile(packageFile, 'utf8'));
assert.equal(metadata.version, '0.7.0');
const asset = await readFile(join(dirname(packageFile), 'dist/standalone.mjs'));
const temporary = await mkdtemp(join(tmpdir(), 'mapi-component-'));
let server, browser;
try {
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', join(temporary, 'key.pem'), '-out', join(temporary, 'cert.pem'), '-days', '1', '-subj', '/CN=localhost'], { stdio: 'ignore' });
  const store = new Map(), calls = [], operations = [], issued = new Set();
  const storage = { async get(k) { return store.get(k); }, async put(k, v) { store.set(k, structuredClone(v)); }, async delete(k) { store.delete(k); } };
  const flow = '12345678-1234-1234-1234-123456789abc';
  const service = { async fetch(req) {
    const url = new URL(req.url); calls.push(url.pathname);
    if (url.pathname === '/self-service/login/browser') return new Response(null, { status: 303, headers: { location: '/login?flow=' + flow, 'set-cookie': 'csrf_token=fixture; Path=/; HttpOnly' } });
    if (url.pathname === '/self-service/login/flows') return Response.json({ type: 'browser', ui: { nodes: [{ attributes: { name: 'csrf_token', value: 'fixture-csrf' } }] } });
    if (url.pathname === '/self-service/login') {
      const data = await req.json(); assert.equal(data.csrf_token, 'fixture-csrf'); assert.match(req.headers.get('cookie'), /csrf_token=fixture/);
      if (data.password !== 'correct-password') return Response.json({}, { status: 400 });
      return Response.json({ session: { active: true } }, { headers: { 'set-cookie': 'ory_kratos_session=fixture-session; Path=/; HttpOnly' } });
    }
    throw Error('unexpected Kratos endpoint');
  } };
  const authority = {
    async issue(scope, jar) { assert.match(jar, /ory_kratos_session=fixture-session/); const token = 'a'.repeat(64); issued.add(token); return token; },
    async consume(scope, token) { if (!issued.delete(token)) return null; return 'b'.repeat(64); },
  };
  const adapter = new BrowserAdapter({ storage, service, baseURL: 'https://kratos.internal', authority, admit: async ({ identifier }) => identifier === 'member@example.invalid' });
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
      const scope = url.hostname === 'localhost' ? { projectId: 'proj_test', orgId: 'org_test', generation: 1, origin: url.origin } : { projectId: 'proj_other', orgId: 'org_other', generation: 1, origin: url.origin };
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
  const page = await context.newPage();
  const created = page.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/flows'));
  await page.goto(origin + '/login');
  const createdId = (await (await created).json()).id;
  const secondOrigin = `https://127.0.0.1:${server.address().port}`;
  const firstCookie = (await context.cookies()).find(c => c.name === '__Host-mapi_flow'); assert.ok(firstCookie);
  const foreign = await browser.newContext({ ignoreHTTPSErrors: true });
  await foreign.addCookies([{ name: firstCookie.name, value: firstCookie.value, url: secondOrigin, secure: true, httpOnly: true, sameSite: 'Lax' }]);
  const foreignPage = await foreign.newPage(); await foreignPage.goto(secondOrigin + '/app');
  const before = calls.filter(x => x === '/self-service/login').length;
  const statuses = await foreignPage.evaluate(async id => {
    const base = '/__nextgen/flows/' + id;
    const read = await fetch(base, { credentials: 'include' });
    const submit = await fetch(base + '/submit', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'submit', fields: { identifier: 'member@example.invalid', password: 'irrelevant' } }) });
    return [read.status, submit.status];
  }, createdId);
  assert.deepEqual(statuses, [403, 403]); assert.equal(calls.filter(x => x === '/self-service/login').length, before); await foreign.close();
  await page.goto(origin + '/login?flow=' + encodeURIComponent(createdId));
  await page.getByLabel('Email').fill('foreign@example.invalid');
  await page.getByTestId('zitadel-input-password').fill('correct-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('alert').getByText('Wrong email or password.').waitFor();
  assert.equal(calls.filter(x => x === '/self-service/login').length, 0);
  await page.getByLabel('Email').fill('member@example.invalid');
  await page.getByTestId('zitadel-input-password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('alert').getByText('Wrong email or password.').waitFor();
  await page.getByTestId('zitadel-input-password').fill('correct-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL('**/app');
  assert.ok((await context.cookies()).some(c => c.name === '__Host-mapi_session'));
  assert.equal(calls.filter(x => x === '/self-service/login').length, 2);
  assert.ok(operations.some(([m, p, s]) => m === 'POST' && p.endsWith('/flows') && s === 201));
  assert.ok(operations.some(([m, p, s]) => m === 'GET' && p.endsWith('/' + createdId) && s === 200));
  assert.ok(operations.some(([m, p, s]) => m === 'POST' && p.endsWith('/submit') && s === 400));
  assert.ok(operations.some(([m, p, s]) => m === 'POST' && p.endsWith('/submit') && s === 200));
  assert.ok(operations.some(([m, p, s]) => m === 'POST' && p.endsWith('/sessions/exchange') && s === 200));
  console.log(`Pinned @zitadel/components ${metadata.version} standalone sha256=${createHash('sha256').update(asset).digest('hex')}: real Chromium create/read/submit/retry/exchange, admission denial and two-origin isolation passed against synthetic Kratos and session authority.`);
} finally {
  await browser?.close();
  if (server) await new Promise(resolve => server.close(resolve));
  await rm(temporary, { recursive: true, force: true });
}
