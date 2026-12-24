import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const samplerPath = fileURLToPath(new URL('./process-sampler.py', import.meta.url));
const timeout = 15_000;
const loginPath = '/self-service/login';
const fixtureEmail = 'fixture@example.invalid';

function startSampler() {
  const child = spawn('python3', [samplerPath], { stdio: ['pipe', 'pipe', 'inherit'] });
  const ready = once(child, 'spawn');
  const closed = once(child, 'close');
  // The spawn result reports startup errors even if a capture has yet to begin.
  closed.catch(() => {});
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  const send = async message => {
    await ready;
    await new Promise((resolve, reject) => child.stdin.write(JSON.stringify(message) + '\n', error =>
      error ? reject(error) : resolve()));
    const result = await lines.next();
    assert.ok(!result.done, 'host process sampler exited during a capture');
    return JSON.parse(result.value);
  };
  return {
    async capture(pids, operation) {
      assert.equal((await send({ op: 'start', pids })).started, true);
      let resources;
      let result;
      try {
        result = await operation();
      } finally {
        resources = await send({ op: 'stop' });
      }
      return { result, resources };
    },
    async close() {
      child.stdin.end();
      const [exitCode] = await closed;
      assert.equal(exitCode, 0, 'host process sampler exits normally');
    },
  };
}

async function withPage(browser, operation) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(timeout);
    return await operation(page);
  } finally {
    await context.close();
  }
}

async function journey(page, base, password) {
  const start = performance.now();
  const form = await page.goto(base + loginPath + '/browser', { waitUntil: 'domcontentloaded', timeout });
  assert.equal(form?.status(), 200, 'Chromium renders the fixture login form');
  const formReady = performance.now();
  await page.locator('input[name=identifier]').fill(fixtureEmail);
  await page.locator('input[name=password]').fill(password);
  const [submit] = await Promise.all([
    page.waitForResponse(response => response.request().method() === 'POST'
      && new URL(response.url()).origin === base && new URL(response.url()).pathname === loginPath),
    page.waitForURL('http://127.0.0.1:4455/welcome', { waitUntil: 'domcontentloaded' }),
    page.locator('button').click(),
  ]);
  assert.equal(submit.status(), 303, 'browser password submission redirects to welcome');
  const welcome = performance.now();
  const whoami = await page.goto(base + '/sessions/whoami', { waitUntil: 'commit', timeout });
  assert.equal(whoami?.status(), 200, 'Chromium WhoAmI returns an active session');
  const session = await whoami.json();
  const end = performance.now();
  assert.ok(session.active && session.id && session.identity?.traits?.email === fixtureEmail
    && session.authentication_methods?.some(method => method.method === 'password'),
  'WhoAmI returns the password session for the fixture identity');
  return { id: session.id, timings: { formReady: formReady - start, welcome: welcome - start, whoami: end - welcome, journey: end - start } };
}

export async function runBrowserJourney({ options, browser, base, password, restartBoth, processIds, removeSessions, batch, emit }) {
  const sampler = startSampler();
  const ids = [];
  const read = async page => {
    const { id, timings } = await journey(page, base, password);
    assert.ok(!ids.includes(id), 'each fresh browser journey issues its own session');
    ids.push(id);
    return timings;
  };
  const cleanup = () => removeSessions(ids.splice(0));
  try {
    const coldResources = [];
    let previous = await processIds();
    const cold = await batch(() => withPage(browser, async page => {
      const { started, readiness } = await restartBoth();
      const pids = await processIds();
      assert.notEqual(pids.workerd, previous.workerd, 'cold trial starts a new workerd');
      assert.notEqual(pids.verifier, previous.verifier, 'cold trial starts a new verifier');
      previous = pids;
      const { result, resources } = await sampler.capture(pids, async () => {
        const timings = await read(page);
        return { ...timings, launchToWhoami: performance.now() - started };
      });
      coldResources.push(resources);
      return { timings: { ...result, readiness } };
    }), options.cold, 1);
    emit('browser-cold', { concurrency: 1, ...cold, resources: coldResources });
    await cleanup();

    for (const concurrency of options.concurrency) {
      const attempt = () => withPage(browser, async page => ({ timings: await read(page) }));
      const warmup = await batch(attempt, options.warmup, concurrency);
      await cleanup();
      const { result, resources } = await sampler.capture(await processIds(),
        () => batch(attempt, options.samples, concurrency));
      emit('browser-warm', { concurrency, warmupFailures: warmup.failed, ...result, resources });
      await cleanup();
    }
  } finally {
    await sampler.close();
  }
}
