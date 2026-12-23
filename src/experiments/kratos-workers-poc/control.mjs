import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createConnection } from 'node:net';
import { chmod, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { normalizeResponse, recordBrowserContract } from './stock-contract.mjs';
import { testEmailFlows } from './email-flows.mjs';

const workerBuild = process.env.KRATOS_WORKER_BUILD;
const hostedBase = process.env.KRATOS_HOSTED_URL;
const hostedGate = process.env.KRATOS_HOSTED_GATE;
const hostedPostgres = process.env.KRATOS_HOSTED_PG_FIXTURE;
const sqliteMode = process.env.KRATOS_STORAGE === 'sqlite';
const emailFlows = process.env.KRATOS_TEST_EMAIL_FLOWS === 'true';
if (emailFlows && (!workerBuild || hostedBase || sqliteMode)) throw new Error('Email flows require the local PostgreSQL Worker fixture');
if (hostedBase && (!hostedGate || (!sqliteMode && !hostedPostgres))) throw new Error('hosted mode requires the gate and a configured storage backend');
if (sqliteMode && !workerBuild && !hostedBase) throw new Error('SQLite mode requires a Worker build or hosted URL');
const profile = process.env.KRATOS_MATRIX;
if (profile && (hostedBase || hostedGate || hostedPostgres || !workerBuild || emailFlows ||
    !/^(direct|h2)-(postgres|fenced|sqlite|staged)$/.test(profile) ||
    sqliteMode !== !/(postgres|fenced)$/.test(profile) || process.env.KRATOS_NATIVE_PROBE !== 'true'))
  throw Error('matrix requires an isolated local native probe');
const matrix = profile && (await import('./cancellation-matrix.mjs')).matrix(profile);
const tls = profile?.startsWith('h2-') && {
  key:await readFile(join(process.env.KRATOS_MATRIX_TLS, 'loopback.key')),
  cert:await readFile(join(process.env.KRATOS_MATRIX_TLS, 'loopback.crt')),
};
const ingress = tls && (await import('./cancellation-ingress.mjs')).cancellationIngress(tls, matrix.observe);
const uiOrigin = tls ? 'https://127.0.0.1:4455' : 'http://127.0.0.1:4455';
const workerMode = Boolean(workerBuild || hostedBase);
const stockBase = 'http://127.0.0.1:4433';
const base = hostedBase || (tls ? 'https://127.0.0.1:4456' : workerBuild ? 'http://127.0.0.1:4456' : stockBase);
const admin = 'http://127.0.0.1:4434';
const revokeBase = workerMode ? `${base}/__admin` : admin;
const password = randomBytes(24).toString('hex');
const project = `kratos-poc-${randomBytes(6).toString('hex')}`;
const fixtureDir = await mkdtemp(join(tmpdir(), 'kratos-worker-fixture-'));
const sqliteDir = join(fixtureDir, 'sqlite');
const tlsDir = join(fixtureDir, 'tls');
await mkdir(sqliteDir);
// Kratos runs as a non-root container user. Only the mounted child is writable;
// the mkdtemp parent remains owner-only on the host.
await chmod(sqliteDir, 0o777);
await mkdir(tlsDir, { mode: 0o700 });
const env = { ...process.env, FIXTURE_DATABASE_PASSWORD: randomBytes(18).toString('hex'), FIXTURE_COOKIE_SECRET: randomBytes(32).toString('hex'), FIXTURE_CIPHER_SECRET: randomBytes(16).toString('hex'), FIXTURE_SQLITE_DIR: sqliteDir, FIXTURE_TLS_DIR: tlsDir };
env.FIXTURE_DSN = sqliteMode ? 'sqlite:///fixture/kratos.sqlite?_fk=true' : `postgres://kratos:${env.FIXTURE_DATABASE_PASSWORD}@postgres:5432/kratos?sslmode=disable`;
const composeArgs = ['compose', '-p', project, '-f', 'compose.yml', ...(hostedPostgres ? ['-f', 'compose.tls.yml'] : [])];
const compose = (...args) => execFileSync('docker', [...composeArgs, ...args], { env, stdio: 'inherit' });
const escape = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
let runtime;
let restartRuntime;
let postgresPort, fence;
const disconnects = new Set();
const bridgeMode = process.env.KRATOS_SOCKET_BRIDGE === 'true';
if (bridgeMode && (hostedBase || !workerBuild || process.env.KRATOS_NATIVE_DISCONNECT === 'true'))
  throw Error('Socket bridge requires a standalone local Worker fixture');
const bridge = bridgeMode ? (await import('./disconnect-bridge.mjs')).disconnectBridge() : null;
const nativeProbe = process.env.KRATOS_NATIVE_PROBE === 'true';
if (nativeProbe && (hostedBase || !workerBuild || process.env.KRATOS_NATIVE_DISCONNECT !== 'true'))
  throw Error('Native observation requires a direct local Worker');
let comparison;
// Browser steps are serial. Start a new opaque correlation for each form,
// keeping the credential and URL out of the verifier observation channel.
let loginTrace;
async function observeComparison(request) {
  const { status, elapsedMs } = await request.json();
  assert.ok([204, 401].includes(status));
  assert.ok(Number.isFinite(elapsedMs) && elapsedMs >= 0);
  if (comparison && status === 204) {
    comparison.entered = true;
    await comparison.release.promise;
  }
  if (loginTrace) console.log(JSON.stringify({ event: 'kratos.local.compare',
    trace: loginTrace, status, elapsedMs }));
  return new Response(null, { status: 204 });
}
let interruption;
const nativeDisconnect = process.env.KRATOS_NATIVE_DISCONNECT === 'true';
async function waitForInterruption() {
  const pending = interruption;
  if (!pending) return new Response(null, { status: 204 });
  return new Response(null, { status: await pending.promise ? 409 : 204 });
}
function observeAbort(boundary) {
  return () => {
    if (loginTrace) console.log(JSON.stringify({event:'kratos.local.abort', trace:loginTrace,
      boundary, duplicate:disconnects.has(boundary)}));
    if (matrix) matrix.observe(boundary);
    disconnects.add(boundary);
    return new Response(null, { status: 204 });
  };
}
let verifier;
function fixtureFetch(path, options = {}) {
  if (hostedBase) {
    const headers = new Headers(options.headers);
    headers.set('x-mapi-fixture-gate', hostedGate);
    return fetch(`${base}${path}`, { ...options, headers });
  }
  return runtime.dispatchFetch(`${base}${path}`, options);
}

const server = tls ? (await import('node:https')).createServer.bind(null, tls) : createServer;
const ui = server(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1:4455');
    if (url.pathname === '/identity.schema.json') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(await readFile('identity.schema.json'));
      return;
    }
    if (url.pathname !== '/login' || !url.searchParams.has('flow')) {
      res.writeHead(200, { 'content-type': 'text/html' });
      res.end('<html><body>Fixture</body></html>');
      return;
    }
    const response = await fetch(`${base}/self-service/login/flows?id=${encodeURIComponent(url.searchParams.get('flow'))}`, { headers: { cookie: req.headers.cookie || '' } });
    assert.equal(response.status, 200);
    const flow = await response.json();
    const inputs = flow.ui.nodes.filter(node => node.type === 'input').map(({ attributes: a }) => {
      if (!a.name || a.type === 'submit') return '';
      return `<input name="${escape(a.name)}" type="${escape(a.type)}" value="${escape(a.value)}">`;
    }).join('');
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(`<form method="${escape(flow.ui.method)}" action="${escape(flow.ui.action)}">${inputs}<button name="method" value="password">Sign in</button></form>`);
  } catch (error) {
    console.error('Fixture UI error:', error.message);
    res.writeHead(500);
    res.end('Fixture UI failed');
  }
});

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`${stockBase}/health/ready`)).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  throw new Error('Kratos did not become ready');
}

async function run() {
  if (hostedPostgres) {
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', join(tlsDir, 'postgres.key'), '-out', join(tlsDir, 'postgres.crt'), '-subj', '/CN=localhost', '-days', '1'], { stdio: 'ignore' });
  }
  compose('up', '-d', '--wait', 'postgres');
  execFileSync('docker', [...composeArgs, 'run', '--rm', '--no-deps', 'kratos', 'migrate', 'sql', '-c', '/etc/kratos/kratos.yml', '-e', '--yes'], { env, stdio: ['ignore', 'ignore', 'inherit'] });
  compose('up', '-d', 'kratos');
  await waitForServer();
  await new Promise(resolve => ui.listen(4455, '127.0.0.1', resolve));
  const created = await fetch(`${admin}/identities`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ schema_id: 'default', traits: { email: 'fixture@example.invalid' }, credentials: { password: { config: { password } } } }) });
  assert.equal(created.status, 201, `identity creation returned ${created.status}`);
  const identity = await created.json();
  const credential = await fetch(`${admin}/identities/${identity.id}?include_credential=password`);
  assert.equal(credential.status, 200);
  const hash = (await credential.json()).credentials?.password?.config?.hashed_password;
  assert.ok(typeof hash === 'string' && hash.startsWith('$argon2id$'), 'stock identity must use Argon2id');
  if (workerBuild) {
    verifier = spawn(join(workerBuild, 'kratos-verifier'), [], { env: { ...process.env, VERIFIER_ADDRESS: '127.0.0.1:18473',
      ...(matrix && {VERIFIER_TIMINGS:'true', KRATOS_LOCAL_COMPARE_EVENTS:'true'}) }, stdio:matrix ? ['ignore','ignore','pipe'] : 'ignore' });
    if (matrix) {
      const {createInterface} = await import('node:readline');
      createInterface({input:verifier.stderr}).on('line', line => {
        if (['compare-start','compare-end','compare-canceled'].includes(line)) matrix.observe(line);
      });
    }
    for (let i = 0; i < 50; i++) {
      try { if ((await fetch('http://127.0.0.1:18473/health')).status === 204) break; } catch {}
      if (i === 49) throw new Error('verifier did not become ready');
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    const dbPort = execFileSync('docker', [...composeArgs, 'port', 'postgres', '5432'], { env, encoding: 'utf8' }).trim().split(':').at(-1);
    postgresPort = Number(dbPort);
    const dsn = `postgres://kratos:${env.FIXTURE_DATABASE_PASSWORD}@127.0.0.1:${dbPort}/kratos?sslmode=disable`;
    if (profile?.endsWith('-fenced')) {
      const { postgresFence } = await import('./cancellation-postgres.mjs');
      fence = await postgresFence(postgresPort,env.FIXTURE_DATABASE_PASSWORD);
    }
    const { Miniflare, convertV4MiniflareOptions } = await import('miniflare');
    const modules = await Promise.all(['worker.mjs', 'runtime.mjs', 'telemetry.mjs', 'wasm_exec.js', 'sql.js'].map(async path => ({ type: 'ESModule', path, contents: await readFile(join(workerBuild, path), 'utf8') })));
    modules.push({ type: 'Text', path: 'identity.schema.txt', contents: await readFile(join(workerBuild, 'identity.schema.txt'), 'utf8') });
    modules.push({ type: 'Text', path: 'kratos.memory.txt', contents: await readFile(join(workerBuild, 'kratos.memory.txt'), 'utf8') });
    modules.push({ type: 'CompiledWasm', path: 'kratos.wasm', contents: await readFile(join(workerBuild, 'kratos.wasm')) });
    const runtimeOptions = enableEmailFlows => convertV4MiniflareOptions({ host: '127.0.0.1', port: 0, telemetry: { enabled: false }, workers: [
      // Route Chromium directly to the caller socket. Miniflare's development
      // proxy can outlive a disconnected navigation. The private Worker
      // and verifier bindings still execute in workerd.
      { name: 'kratos-local-caller', unsafeDirectSockets: [{ host: '127.0.0.1', port: bridge || ingress ? 0 : 4456 }], compatibilityDate: '2026-11-25', compatibilityFlags: ['request_signal_passthrough', ...(nativeProbe ? ['enable_request_signal'] : [])], modules: [{ type: 'ESModule', path: 'caller.mjs', contents: `export default { async fetch(req, env, ctx) { try {
        if (req.method === 'POST' && new URL(req.url).pathname === '/self-service/login') {
          const controller = new AbortController();
          const signal = AbortSignal.any([req.signal, controller.signal]);
          // Register the telemetry lifetime before disconnect. The observer
          // never owns cancellation and cannot resolve the database barrier.
          let done;
          if (${nativeProbe}) {
            const observed = new Promise(resolve => { done = resolve; });
            const timer = setTimeout(done, 6000);
            ctx.waitUntil(observed.finally(() => clearTimeout(timer)));
          }
          signal.addEventListener('abort', () => ctx.waitUntil(env.OBS.fetch('http://probe/')), {once:true});
          // The local test driver may explicitly cancel the binding after
          // Chromium stops. The native control has no such callback.
          if (env.CANCEL) {
            const headers = new Headers(req.headers);
            const id = headers.get('x-local-disconnect');
            headers.delete('x-local-disconnect');
            req = new Request(req, {headers});
            ctx.waitUntil(env.CANCEL.fetch('http://probe/', {headers: id ? {'x-local-disconnect': id} : {}}).then(r => {
              if (r.status !== 204) controller.abort();
            }, () => controller.abort()));
          }
          try { return await env.PUBLIC.fetch(req, { signal }); }
          catch (error) { if (signal.aborted) return new Response(null, {status:499}); throw error; }
          finally { done?.(); }
        }
        const url = new URL(req.url); if (url.pathname === '/__fixture/init') { await env.FIXTURE.initialize(await req.json()); return new Response(null, {status:204}); } if (url.pathname === '/__fixture/sessions') return Response.json(await env.FIXTURE.sessionStates(await req.json())); if (url.pathname === '/__fixture/commit-check') return Response.json(await env.FIXTURE.commitCheck()); if (url.pathname === '/__fixture/counts') return Response.json(await env.FIXTURE.counts()); if (url.pathname === '/__fixture/instance') return Response.json(await env.FIXTURE.instance()); if (url.pathname === '/__fixture/restart') { try { await env.FIXTURE.restart(); } catch {} return new Response(null, {status:204}); } if (url.pathname.startsWith('/__admin/')) { url.pathname = url.pathname.slice('/__admin'.length); return await env.ADMIN.fetch(new Request(url, req)); } return await env.PUBLIC.fetch(req, { signal: AbortSignal.any([req.signal]) }); } catch (error) { console.error('local caller failed'); return new Response('local caller failed', { status: 500 }); } } };` }], serviceBindings: { OBS: observeAbort('caller'), ...(bridge ? { CANCEL: bridge.watch } : !nativeDisconnect && !sqliteMode && { CANCEL: waitForInterruption }), PUBLIC: 'kratos-local-engine', ADMIN: { name: 'kratos-local-engine', entrypoint: 'KratosAdmin' }, ...(sqliteMode ? { FIXTURE: { name: 'kratos-local-engine', entrypoint: 'KratosFixture' } } : {}) } },
      { name: 'kratos-local-engine', compatibilityDate: '2026-11-25', modules, ...(sqliteMode ? { compatibilityFlags: ['enable_abortsignal_rpc'], durableObjects: { KRATOS_SQLITE: { className: 'KratosSQLite', useSQLite: true } } } : { hyperdrives: { KRATOS_POSTGRES: dsn } }), serviceBindings: { OBS: observeAbort('engine'), ...(matrix && {PROBE:matrix.probe}), ...(fence && {COMMIT_FENCE:fence.binding}), ...((bridge || nativeProbe) && sqliteMode && { OBS_SQLITE: observeAbort('sqlite') }), KRATOS_VERIFIER: 'kratos-local-verifier' }, bindings: { KRATOS_PUBLIC_URL: base, KRATOS_UI_URL: uiOrigin, LOCAL_STAGED_LOGIN:String(profile?.endsWith('staged') === true), KRATOS_SECRET: env.FIXTURE_COOKIE_SECRET, KRATOS_FIXTURE: 'true', LOCAL_COMMIT_PROBE: 'true', KRATOS_EMAIL_FLOWS: String(enableEmailFlows), KRATOS_TIMINGS: String(env.KRATOS_TIMINGS === 'true') } },
      { name: 'kratos-local-verifier', compatibilityDate: '2026-11-25', serviceBindings: { SAMPLE: observeComparison, ...(matrix && { NOTICE:matrix.verifier }) },
        modules: [{ type: 'ESModule', path: 'verifier.mjs', contents: `export default {
          async fetch(req, env, ctx) {
            const path = new URL(req.url).pathname;
            const start = performance.now();
            if (env.NOTICE) req.signal.addEventListener('abort', () => ctx.waitUntil(env.NOTICE.fetch('http://probe/')), {once:true});
            const response = await fetch(new Request('http://127.0.0.1:18473' + path, req),
              env.NOTICE ? {signal:AbortSignal.any([req.signal])} : undefined);
            if (path === '/compare') await env.SAMPLE.fetch('http://probe/', {
              method: 'POST', body: JSON.stringify({ status: response.status, elapsedMs: performance.now() - start }),
            });
            return response;
          }
        };` }] },
    ] });
    restartRuntime = async (enableEmailFlows = emailFlows) => {
      await runtime?.dispose();
      runtime = new Miniflare(runtimeOptions(enableEmailFlows));
      await runtime.ready;
      const target = await runtime.unsafeGetDirectURL('kratos-local-caller');
      if (ingress) await ingress.listen(target);
      else if (bridge) await bridge.listen(target);
      else assert.equal(target.origin, base);
    };
    await restartRuntime();
    if (sqliteMode) {
      const fixture = execFileSync('python3', ['export-sqlite.py', join(sqliteDir, 'kratos.sqlite')], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
      const init = await runtime.dispatchFetch(`${base}/__fixture/init`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: fixture });
      assert.equal(init.status, 204, 'initialize SQLite Durable Object from stock migration and fixture');
    }
  }
  if (hostedBase && sqliteMode) {
    const fixture = execFileSync('python3', ['export-sqlite.py', join(sqliteDir, 'kratos.sqlite')], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
    const init = await fixtureFetch('/__fixture/init', { method: 'POST', headers: { 'content-type': 'application/json' }, body: fixture });
    assert.equal(init.status, 204, 'initialize hosted SQLite Durable Object');
  }
  if (hostedPostgres) {
    const port = execFileSync('docker', [...composeArgs, 'port', 'postgres', '5432'], { env, encoding: 'utf8' }).trim().split(':').at(-1);
    await new Promise((resolve, reject) => {
      const socket = createConnection({ host: '127.0.0.1', port: Number(port) });
      socket.once('connect', () => { socket.destroy(); resolve(); });
      socket.once('error', reject);
    });
    const runtimePassword = randomBytes(24).toString('hex');
    const grants = `CREATE ROLE kratos_runtime LOGIN PASSWORD '${runtimePassword}'; GRANT CONNECT ON DATABASE kratos TO kratos_runtime; GRANT USAGE ON SCHEMA public TO kratos_runtime; GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO kratos_runtime; GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO kratos_runtime;`;
    execFileSync('docker', [...composeArgs, 'exec', '-T', 'postgres', 'psql', '-U', 'kratos', '-d', 'kratos', '-v', 'ON_ERROR_STOP=1'], { env, input: grants, stdio: ['pipe', 'ignore', 'ignore'] });
    const { provisionPostgres } = await import('./hosted-postgres.mjs');
    await provisionPostgres({ fixtureDir: hostedPostgres, port, password: runtimePassword, secret: env.FIXTURE_COOKIE_SECRET });
  }
  const browser = await chromium.launch(tls ? {args:['--ignore-certificate-errors-spki-list=' + process.env.KRATOS_MATRIX_SPKI]} : {});
  try {
    let contract;
    async function login(pass = password, removeCsrf = false, fault) {
      const headers = {};
      if (hostedBase) headers['x-mapi-fixture-gate'] = hostedGate;
      if (fault === 'device') headers['x-mapi-fixture-device-fault'] = '1';
      if (fault === 'cancel') headers['x-mapi-fixture-abort-before-device'] = '1';
      if (fault === 'commit') headers['x-mapi-fixture-abort-at-commit'] = '1';
      const context = await browser.newContext({ extraHTTPHeaders: headers });
      const page = await context.newPage();
      const response = await page.goto(`${base}/self-service/login/browser`);
      assert.equal(response.status(), 200, `login UI returned ${response.status()} at ${new URL(page.url()).pathname}`);
      await page.locator('input[name=identifier]').fill('fixture@example.invalid');
      await page.locator('input[name=password]').fill(pass);
      if (removeCsrf) await page.locator('input[name=csrf_token]').evaluate(node => node.remove());
      loginTrace = matrix?.trace?.() ?? crypto.randomUUID();
      const started = performance.now();
      const [submission] = await Promise.all([page.waitForResponse(response => response.request().method() === 'POST' && new URL(response.url()).pathname === '/self-service/login'), page.locator('button').click()]);
      if (workerBuild && !hostedBase) {
        console.log(JSON.stringify({ event: 'kratos.local.login', trace: loginTrace, backend: sqliteMode ? 'sqlite' : 'postgres',
          step: fault ?? (removeCsrf ? 'csrf' : pass === password ? 'login' : 'invalid'),
          status: submission.status(), elapsedMs: performance.now() - started }));
      }
      loginTrace = undefined;
      if (fault === 'commit') assert.ok(submission.status() >= 400, 'no successful login response after commit guard');
      if (contract && !contract.browserFormSubmit && pass === password && !removeCsrf && !fault) {
        contract.browserFormSubmit = await normalizeResponse(submission);
      }
      if (fault === 'device') assert.equal(submission.headers()['x-mapi-fixture-fault-triggered'], '1', 'device fault must occur inside session transaction');
      if (fault === 'cancel') {
        assert.equal(submission.headers()['x-mapi-fixture-abort-observed'], '1', 'Go must observe cancellation after session insertion and before device insertion');
        const sockets = submission.headers()['x-mapi-fixture-abort-sockets'];
        if (sqliteMode) assert.equal(sockets, '0', 'SQLite must not open a PostgreSQL transport');
        else assert.ok(Number(sockets) >= 1, 'abort must close the request-owned PostgreSQL transport');
      }
      return context;
    }
    if (matrix) {
      const witness = async () => {
        const ns = await runtime.getDurableObjectNamespace('KRATOS_SQLITE','kratos-local-engine');
        return ns.get(ns.idFromName('fixture')).witness();
      };
      await matrix.run({browser, base, password, sqliteMode, fixtureFetch, restartRuntime, login, witness,
        port:postgresPort, dbPassword:env.FIXTURE_DATABASE_PASSWORD, revokeBase});
      return;
    }
    if (emailFlows) {
      const query = sql => execFileSync('docker', [...composeArgs, 'exec', '-T', 'postgres', 'psql', '-U', 'kratos', '-d', 'kratos', '-X', '-At', '-v', 'ON_ERROR_STOP=1'], { env, input: sql, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
      const readHash = async () => {
        const response = await fetch(`${admin}/identities/${identity.id}?include_credential=password`);
        assert.equal(response.status, 200, 'read active synthetic credential');
        const current = (await response.json()).credentials?.password?.config?.hashed_password;
        assert.ok(typeof current === 'string' && current.startsWith('$argon2id$'), 'credential must use Argon2id');
        return current;
      };
      await testEmailFlows({ browser, login, password, query, readHash, stockHash: hash, restartRuntime });
      return;
    }
    if (process.env.KRATOS_RECORD_CONTRACT) {
      const extraHTTPHeaders = hostedBase ? { 'x-mapi-fixture-gate': hostedGate } : {};
      const contractContext = await browser.newContext({ extraHTTPHeaders });
      try {
        contract = await recordBrowserContract(contractContext, base, password, extraHTTPHeaders, !workerMode);
      } finally {
        await contractContext.close();
      }
    }
    const bad = await login('incorrect-password');
    assert.equal((await bad.request.get(`${base}/sessions/whoami`)).status(), 401);
    await bad.close();
    const noCsrf = await login(password, true);
    assert.equal((await noCsrf.request.get(`${base}/sessions/whoami`)).status(), 401);
    await noCsrf.close();
    const expired = await browser.newContext({ extraHTTPHeaders: hostedBase ? { 'x-mapi-fixture-gate': hostedGate } : {} });
    const expiredPage = await expired.newPage();
    await expiredPage.goto(`${base}/self-service/login/browser`);
    await expiredPage.locator('input[name=identifier]').fill('fixture@example.invalid');
    await expiredPage.locator('input[name=password]').fill(password);
    const flowID = new URL(expiredPage.url()).searchParams.get('flow');
    assert.ok(flowID, 'login UI must identify the flow');
    const flowResponse = await expired.request.get(`${base}/self-service/login/flows?id=${encodeURIComponent(flowID)}`);
    assert.equal(flowResponse.status(), 200);
    const expiresAt = Date.parse((await flowResponse.json()).expires_at);
    assert.ok(Number.isFinite(expiresAt), 'login flow must have a valid expiration');
    const waitMs = Math.max(0, expiresAt - Date.now()) + 1000;
    assert.ok(waitMs <= 60000, 'fixture flow expiration must be bounded');
    await new Promise(resolve => setTimeout(resolve, waitMs));
    await Promise.all([expiredPage.waitForEvent('framenavigated'), expiredPage.locator('button').click()]);
    assert.equal((await expired.request.get(`${base}/sessions/whoami`)).status(), 401);
    await expired.close();
    const a = await login();
    const b = await login();
    const beforeA = await a.request.get(`${base}/sessions/whoami`);
    const beforeB = await b.request.get(`${base}/sessions/whoami`);
    assert.equal(beforeA.status(), 200);
    assert.equal(beforeB.status(), 200);
    const session = await beforeA.json();
    const neighbor = await beforeB.json();
    if (workerMode) {
      async function counts() {
        if (sqliteMode) {
          const response = await fixtureFetch('/__fixture/counts');
          assert.equal(response.status, 200);
          return response.json();
        }
        const value = execFileSync('docker', [...composeArgs, 'exec', '-T', 'postgres', 'psql', '-U', 'kratos', '-d', 'kratos', '-At', '-c', 'SELECT (SELECT count(*) FROM sessions), (SELECT count(*) FROM session_devices)'], { env, encoding: 'utf8' });
        return value.trim().split('|').map(Number);
      }
      const beforeFault = await counts();
      assert.ok(beforeFault[1] > 0, 'successful login must create a device');
      const fault = await login(password, false, 'device');
      assert.equal((await fault.request.get(`${base}/sessions/whoami`)).status(), 401);
      assert.deepEqual(await counts(), beforeFault, 'failed device write must roll back the session');
      await fault.close();
      const retry = await login();
      assert.equal((await retry.request.get(`${base}/sessions/whoami`)).status(), 200);
      assert.deepEqual(await counts(), [beforeFault[0] + 1, beforeFault[1] + 1]);
      await retry.close();
      if (workerBuild && !hostedBase) {
        const beforeAbort = await counts();
        const canceled = await login(password, false, 'cancel');
        assert.equal((await canceled.request.get(`${base}/sessions/whoami`)).status(), 401);
        assert.deepEqual(await counts(), beforeAbort, 'canceled transaction must leave no partial session or device');
        await canceled.close();
        if (sqliteMode) {
          if (bridge || nativeProbe) {
            const { cancelAtComparison } = await import('./cancel-login.mjs');
            loginTrace = crypto.randomUUID();
            disconnects.clear();
            comparison = { entered: false, release: Promise.withResolvers() };
            try {
              await cancelAtComparison({ browser, base, password, disconnects, comparison, nativeProbe, trace: loginTrace });
              assert.deepEqual(await counts(), beforeAbort);
            } finally {
              comparison.release.resolve();
              comparison = undefined;
              loginTrace = undefined;
            }
          }
          const late = await login(password, false, 'commit');
          try {
            const check = await fixtureFetch('/__fixture/commit-check');
            assert.equal(check.status, 200);
            assert.deepEqual(await check.json(), {
              bothWritesObserved: true, aborted: true, rolledBack: true, credentialUnchanged: true,
            });
            assert.equal((await late.request.get(base + '/sessions/whoami')).status(), 401);
            assert.deepEqual(await counts(), beforeAbort);
            console.log('PASS SQLite packed login rolled back both visible writes at host guard with unchanged credential');
          } finally { await late.close(); }
        } else {
          const { cancelLogin } = await import('./cancel-login.mjs');
          loginTrace = crypto.randomUUID();
          disconnects.clear();
          if (!nativeDisconnect && !bridge) interruption = Promise.withResolvers();
          try {
            await cancelLogin({ browser, base, password, disconnects, port: postgresPort,
              dbPassword: env.FIXTURE_DATABASE_PASSWORD, interruption, bridgeMode, trace: loginTrace });
          } finally {
            loginTrace = undefined;
            interruption?.resolve(false);
            interruption = undefined;
          }
          assert.deepEqual(await counts(), beforeAbort, 'disconnected login left session state');
        }

        assert.equal((await b.request.get(`${base}/sessions/whoami`)).status(), 200);
        if (!sqliteMode) {
          const currentCredential = await fetch(`${admin}/identities/${identity.id}?include_credential=password`);
          assert.equal(currentCredential.status, 200);
          assert.ok((await currentCredential.json()).credentials?.password?.config?.hashed_password === hash, 'cancellation must preserve the stored credential');
        }

        const fresh = await login();
        const whoAmI = () => fresh.request.get(`${base}/sessions/whoami`);
        const initial = await whoAmI();
        assert.equal(initial.status(), 200);
        const sessionId = (await initial.json()).id;
        assert.deepEqual(await counts(), [beforeAbort[0] + 1, beforeAbort[1] + 1]);
        if (sqliteMode) {
          const prior = await (await fixtureFetch('/__fixture/instance')).json();
          assert.equal((await fixtureFetch('/__fixture/restart', { method: 'POST' })).status, 204);
          assert.notEqual(await (await fixtureFetch('/__fixture/instance')).json(), prior);
        } else await restartRuntime();
        const restored = await whoAmI();
        assert.equal(restored.status(), 200);
        assert.ok((await restored.json()).id === sessionId, 'restart must preserve the committed session');
        assert.deepEqual(await counts(), [beforeAbort[0] + 1, beforeAbort[1] + 1]);
        await fresh.close();
        console.log('PASS ' + (sqliteMode ? 'SQLite DO' : 'PostgreSQL') + ' pre-commit cancellation, neighbor, clean retry and committed session after restart');
      }
    }
    const revoke = await fetch(`${revokeBase}/sessions/${session.id}`, { method: 'DELETE', headers: hostedBase ? { 'x-mapi-fixture-gate': hostedGate } : {} });
    if (revoke.status !== 204) {
      const detail = await revoke.json().catch(() => ({}));
      const message = String(detail.error?.reason || detail.error?.message || 'no error details').replaceAll(env.FIXTURE_DATABASE_PASSWORD, '[redacted]').replaceAll(env.FIXTURE_COOKIE_SECRET, '[redacted]');
      throw new Error(`admin revoke returned ${revoke.status}: ${message}`);
    }
    assert.equal((await a.request.get(`${base}/sessions/whoami`)).status(), 401);
    assert.equal((await b.request.get(`${base}/sessions/whoami`)).status(), 200);
    if (sqliteMode) {
      const instance = await (await fixtureFetch('/__fixture/instance')).json();
      assert.equal((await fixtureFetch('/__fixture/restart', { method: 'POST' })).status, 204);
      assert.notEqual(await (await fixtureFetch('/__fixture/instance')).json(), instance);
      assert.equal((await a.request.get(`${base}/sessions/whoami`)).status(), 401);
      assert.equal((await b.request.get(`${base}/sessions/whoami`)).status(), 200);
    }
    assert.match(session.id, /^[0-9a-f-]{36}$/);
    assert.match(neighbor.id, /^[0-9a-f-]{36}$/);
    if (sqliteMode) {
      const readback = await fixtureFetch('/__fixture/sessions', { method: 'POST', body: JSON.stringify([session.id, neighbor.id]) });
      assert.equal(readback.status, 200);
      assert.deepEqual(await readback.json(), [false, true]);
    } else {
      const rows = execFileSync('docker', [...composeArgs, 'exec', '-T', 'postgres', 'psql', '-U', 'kratos', '-d', 'kratos', '-At', '-c', `SELECT id, active FROM sessions WHERE id IN ('${session.id}', '${neighbor.id}') ORDER BY id`], { env, encoding: 'utf8' });
      const states = new Map(rows.trim().split('\n').map(line => line.split('|')));
      assert.equal(states.get(session.id), 'f');
      assert.equal(states.get(neighbor.id), 't');
    }
    const logout = await b.request.get(`${base}/self-service/logout/browser`);
    assert.equal(logout.status(), 200);
    const logoutUrl = (await logout.json()).logout_url;
    const page = await b.newPage();
    await page.goto(logoutUrl);
    assert.equal((await b.request.get(`${base}/sessions/whoami`)).status(), 401);
    if (workerBuild) {
      const survivor = await login();
      const live = await survivor.request.get(`${base}/sessions/whoami`);
      assert.equal(live.status(), 200);
      const liveSession = await live.json();
      const exited = once(verifier, 'exit');
      verifier.kill();
      await exited;
      assert.equal((await survivor.request.get(`${base}/sessions/whoami`)).status(), 200);
      assert.equal((await fetch(`${revokeBase}/sessions/${liveSession.id}`, { method: 'DELETE' })).status, 204);
      assert.equal((await survivor.request.get(`${base}/sessions/whoami`)).status(), 401);
      const unavailable = await login();
      assert.equal((await unavailable.request.get(`${base}/sessions/whoami`)).status(), 401);
      await survivor.close();
      await unavailable.close();
    }
    await a.close();
    await b.close();
    if (contract) console.log('KRATOS_CONTRACT ' + JSON.stringify(contract));
    console.log(`PASS ${hostedPostgres ? 'hosted Hyperdrive' : hostedBase ? 'hosted SQLite Durable Object' : sqliteMode ? 'local SQLite Durable Object' : workerBuild ? 'local Worker Hyperdrive' : 'stock'} Argon2, password login, invalid password, CSRF, flow expiry, logout and immediate admin revocation with storage readback`);
  } finally { await browser.close(); }
}

try { await run(); } finally {
  if (runtime) await runtime.dispose();
  if (verifier) verifier.kill();
  await fence?.close();
  ui.close();
  compose('down', '-v', '--remove-orphans');
  await rm(fixtureDir, { recursive: true, force: true });
  await bridge?.close();
  if (ingress) await ingress.close();
}
