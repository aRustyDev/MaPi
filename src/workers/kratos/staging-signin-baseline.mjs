import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { chromium } from 'playwright';
import { observeVersion, stagingWorkers } from './staging-smoke-deployment.mjs';

const origin = 'http://127.0.0.1:8788';
const stock = 'http://127.0.0.1:8790';
const admin = 'http://127.0.0.1:8789';
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const concurrency = 4;
const batches = 5;

function options(method) {
  return { method, signal: AbortSignal.timeout(15000), redirect: 'error' };
}

async function provision() {
  const password = randomBytes(24).toString('hex');
  const email = `baseline-${randomBytes(12).toString('hex')}@example.invalid`;
  const response = await fetch(`${stock}/identities`, {
    ...options('POST'),
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ schema_id: 'default', traits: { email }, credentials: { password: { config: { password } } } }),
  });
  assert.equal(response.status, 201);
  const { id } = await response.json();
  assert.match(id, uuid);
  return { id, email, password };
}

async function whoami(page) {
  return page.evaluate(async () => {
    const response = await fetch('/sessions/whoami', { cache: 'no-store', signal: AbortSignal.timeout(15000) });
    const session = response.ok ? await response.json() : null;
    return { status: response.status, session: session?.id, identity: session?.identity?.id };
  });
}

async function signIn(page, fixture) {
  const start = performance.now();
  const navigation = await page.goto(`${origin}/self-service/login/browser`);
  assert.equal(navigation.status(), 200);
  await page.locator('input[name=identifier]').fill(fixture.email);
  await page.locator('input[name=password]').fill(fixture.password);
  await Promise.all([
    page.waitForResponse(response => response.request().method() === 'POST' && new URL(response.url()).pathname === '/self-service/login'),
    page.locator('button[name=method][value=password]').click(),
  ]);
  const active = await whoami(page);
  assert.equal(active.status, 200);
  assert.equal(active.identity, fixture.id);
  assert.match(active.session, uuid);
  return { id: active.session, duration: Math.round(performance.now() - start) };
}

function assertDeployment() {
  const workers = stagingWorkers();
  for (const [name, config, version] of [
    [workers.engine, 'KRATOS_ENGINE_CONFIG', 'KRATOS_ENGINE_VERSION'],
    [workers.ingress, 'KRATOS_INGRESS_CONFIG', 'KRATOS_INGRESS_VERSION'],
  ]) {
    assert.ok(process.env[config]);
    assert.match(process.env[version] ?? '', uuid);
    assert.equal(observeVersion(process.env.KRATOS_WRANGLER, process.env[config], name), process.env[version]);
  }
}

async function signInBatch(browser, fixtures, revoke) {
  const contexts = [];
  try {
    for (let index = 0; index < fixtures.length; index++) {
      const context = await browser.newContext();
      context.setDefaultTimeout(30000);
      contexts.push(context);
    }
    const pages = await Promise.all(contexts.map(context => context.newPage()));
    const results = await Promise.allSettled(pages.map((page, index) => signIn(page, fixtures[index])));
    assert.ok(results.every(result => result.status === 'fulfilled'));
    const sessions = results.map(result => result.value);
    assert.equal(new Set(sessions.map(session => session.id)).size, concurrency);
    if (revoke) {
      const response = await fetch(`${admin}/sessions/${sessions[0].id}`, options('DELETE'));
      assert.equal(response.status, 204);
      const after = await Promise.all(pages.map(whoami));
      assert.equal(after[0].status, 401);
      for (let index = 1; index < concurrency; index++) {
        assert.equal(after[index].status, 200);
        assert.equal(after[index].session, sessions[index].id);
      }
      console.log('PASS revoke returns 204, next WhoAmI returns 401, and three adjacent sessions remain active');
    }
    return sessions.map(session => session.duration);
  } finally {
    await Promise.all(contexts.map(context => context.close()));
  }
}

const port = Number(process.env.KRATOS_BROWSER_PROXY_PORT || 8788);
assert.ok(Number.isInteger(port) && port >= 1024 && port <= 65535, 'Invalid loopback browser proxy port');
const args = port === 8788 ? [] : [`--host-resolver-rules=MAP 127.0.0.1:8788 127.0.0.1:${port}`];
const fixtures = [];
const samples = [];
let browser;
let phase = 'initial deployment verification';
try {
  assertDeployment();
  phase = 'synthetic provisioning';
  for (let index = 0; index < concurrency; index++) fixtures.push(await provision());
  browser = await chromium.launch({ args });
  phase = 'initial browser sign-in and private session revocation';
  await signInBatch(browser, fixtures, true);
  for (let batch = 1; batch <= batches; batch++) {
    phase = `measured browser sign-in batch ${batch}`;
    samples.push(...await signInBatch(browser, fixtures, false));
  }
  phase = 'final deployment verification';
  assertDeployment();
} catch {
  console.error(`Staging baseline stopped during ${phase}; private request details suppressed`);
  process.exitCode = 1;
} finally {
  await browser?.close().catch(() => { process.exitCode = 1; });
  const cleanup = await Promise.allSettled(fixtures.map(async ({ id }) => {
    const response = await fetch(`${stock}/identities/${id}`, options('DELETE'));
    assert.equal(response.status, 204);
  }));
  if (cleanup.some(result => result.status === 'rejected')) {
    console.error('Synthetic identity cleanup failed');
    process.exitCode = 1;
  }
}
if (!process.exitCode) {
  samples.sort((left, right) => left - right);
  const p95 = samples[Math.ceil(samples.length * 0.95) - 1];
  console.log(JSON.stringify({ concurrency, samples, p95, gateMs: 3500, cleaned: fixtures.length }));
}
