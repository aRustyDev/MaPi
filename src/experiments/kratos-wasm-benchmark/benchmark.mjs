import assert from 'node:assert/strict';
import { request } from 'playwright';
import { runWhoAmIParity } from './whoami-parity.mjs';
import { runLoginParity } from './login-parity.mjs';
import { runBrowserJourney } from './browser-journey.mjs';

const noRedirect = { maxRedirects: 0, timeout: 10_000 };
const publicPath = '/self-service/login';
const whoamiPath = '/sessions/whoami';
const fixtureEmail = 'fixture@example.invalid';

function phase(response) {
  const value = response.headers()['x-mapi-local-benchmark'];
  return value ? JSON.parse(value) : undefined;
}

async function submit(context, base, password, identifier = fixtureEmail) {
  const timings = {};
  const started = performance.now();
  let start = started;
  const init = await context.get(base + publicPath + '/browser', noRedirect);
  const body = await init.body();
  timings.init = performance.now() - start;
  assert.equal(init.status(), 303, 'stock flow init status');
  const flowId = new URL(init.headers().location, base).searchParams.get('flow');
  assert.ok(flowId && body.length < 65536, 'stock flow has an id and bounded response');

  start = performance.now();
  const read = await context.get(base + publicPath + '/flows?id=' + encodeURIComponent(flowId), noRedirect);
  assert.equal(read.status(), 200, 'stock flow read status');
  const flow = await read.json();
  timings.flow = performance.now() - start;
  const csrf = flow.ui.nodes.find(node => node.attributes.name === 'csrf_token')?.attributes.value;
  const action = new URL(flow.ui.action, base);
  assert.ok(csrf && action.origin === base && action.pathname === publicPath, 'local stock form action and CSRF');

  start = performance.now();
  const response = await context.post(action.href, {
    ...noRedirect,
    headers: { accept: 'application/json', origin: base },
    data: { method: 'password', identifier, password, csrf_token: csrf },
  });
  const result = await response.json();
  timings.submit = performance.now() - start;
  return { response, result, timings, elapsed: performance.now() - started,
    phases: { init: phase(init), flow: phase(read), submit: phase(response) } };
}

async function readSession(context, base, expected = 200) {
  const start = performance.now();
  const response = await context.get(base + whoamiPath, noRedirect);
  const session = await response.json();
  const elapsed = performance.now() - start;
  assert.equal(response.status(), expected, 'WhoAmI status');
  if (expected === 200) assert.ok(session.active && session.id, 'WhoAmI returns an active session');
  return { session, elapsed, phase: phase(response) };
}

function measure(samples) {
  const sorted = samples.toSorted((a, b) => a - b);
  const percentile = p => Number(sorted[Math.ceil(p * sorted.length) - 1].toFixed(3));
  return sorted.length ? { n: sorted.length, p50: percentile(.5), p95: percentile(.95), p99: percentile(.99) } : { n: 0 };
}

function summarizePhases(samples) {
  const byPhase = new Map();
  for (const phases of samples) {
    for (const [operation, phaseData] of Object.entries(phases)) {
      if (!phaseData) continue;
      for (const [metric, value] of Object.entries(phaseData)) {
        if (!Number.isFinite(value)) continue;
        const key = operation + '.' + metric;
        if (!byPhase.has(key)) byPhase.set(key, []);
        byPhase.get(key).push(value);
      }
    }
  }
  return Object.fromEntries([...byPhase].map(([key, values]) => [key, measure(values)]));
}

async function batch(operation, scheduled, concurrency, collectPhaseWindows = false) {
  const completed = [];
  const failures = {};
  let next = 0;
  async function lane(index) {
    while (next < scheduled) {
      next++;
      try {
        completed.push(await operation(index));
      } catch (error) {
        // Assertion names in this fixture are fixed. Runtime errors may include private request details.
        const key = error.code === 'ERR_ASSERTION' ? 'unexpected-outcome' : 'request-or-fixture-error';
        failures[key] = (failures[key] ?? 0) + 1;
      }
    }
  }
  const start = performance.now();
  await Promise.all(Array.from({ length: concurrency }, (_, index) => lane(index)));
  const failed = Object.values(failures).reduce((sum, count) => sum + count, 0);
  const metricNames = new Set(completed.flatMap(sample => Object.keys(sample.timings)));
  return {
    scheduled, completed: completed.length, failed, missed: scheduled - completed.length - failed,
    elapsedMs: Math.round(performance.now() - start), failures,
    latencyMs: Object.fromEntries([...metricNames].map(key => [key, measure(completed.map(sample => sample.timings[key]))])),
    workerPhases: summarizePhases(completed.map(sample => sample.phases ?? {})),
    ...(collectPhaseWindows ? {
      phaseWindows: completed.flatMap(sample => Object.values(sample.phases ?? {}).flatMap(phase => phase?.phaseWindows ?? [])),
    } : {}),
  };
}

export async function runBenchmark({ browser, base, password, revokeBase, readback, cost, restartRuntime, removeSessions, openProfiler, createIsolationIdentity, stockBase, admin, query, restartBoth, processIds }) {
  assert.ok(['http://127.0.0.1:4433', 'http://127.0.0.1:4456'].includes(base), 'benchmark fixture must be loopback');
  const options = JSON.parse(process.env.MAPI_KRATOS_BENCHMARK_OPTIONS);
  const emit = (caseId, value) => console.log('KRATOS_BENCHMARK ' + JSON.stringify({ caseId, ...value }));
  async function withContext(work) {
    const context = await request.newContext({ timeout: noRedirect.timeout });
    try {
      return await work(context);
    } finally {
      await context.dispose();
    }
  }
  const sessionIds = [];
  function acceptLogin(result) {
    assert.equal(result.response.status(), 200, 'stock password submit status');
    assert.ok(result.result.session?.active && result.result.session.id, 'password submit creates a session');
    sessionIds.push(result.result.session.id);
    return result.result.session.id;
  }
  const login = () => withContext(async context => {
    const result = await submit(context, base, password);
    acceptLogin(result);
    return result;
  });

  if (options.loginOnly || options.browserJourney) {
    const parity = await runLoginParity({ browser, base, stockBase, password, admin, query, readback, restartRuntime,
      removeSessions, createIsolationIdentity });
    emit('login-stock-parity', { ...parity, hashParameters: cost });
    if (options.browserJourney) {
      await runBrowserJourney({ options, browser, base, password, restartBoth, processIds, removeSessions, batch, emit });
      return;
    }
    const completeLogin = async () => {
      const result = await login();
      result.timings.fullLogin = result.elapsed;
      return result;
    };
    const profiler = openProfiler ? await openProfiler() : undefined;
    try {
      if (profiler?.calibration) emit('profiler-calibration', profiler.calibration);
      for (const concurrency of options.concurrency) {
        const warmup = await batch(completeLogin, options.warmup, concurrency);
        const measure = () => batch(completeLogin, options.samples, concurrency);
        const { result, cpu, memory } = profiler ? await profiler.capture(measure) : { result: await measure() };
        emit('login', { concurrency, warmupFailures: warmup.failed, ...result, cpu, memory });
        await removeSessions(sessionIds.splice(0));
      }
    } finally {
      profiler?.close();
    }
    return;
  }

  if (options.whoamiOnly) {
    async function issueStockCookie(context, secret, email, prime) {
      const { result, response } = await submit(context, stockBase, secret, email);
      const id = acceptLogin({ result, response });
      if (prime) await readSession(context, stockBase);
      const { cookies } = await context.storageState();
      const issued = cookies.find(item => item.name === 'ory_kratos_session');
      assert.ok(issued?.value, 'stock issues a browser session cookie');
      return { id, identity: result.session.identity.id, cookie: issued.name + '=' + issued.value };
    }
    const stockLogin = (secret = password, email = fixtureEmail, prime = false) =>
      withContext(context => issueStockCookie(context, secret, email, prime));
    const parity = await runWhoAmIParity({ base, stockBase, admin, stockLogin, createIsolationIdentity, query, readback });
    emit('whoami-stock-parity', parity);
    await removeSessions(sessionIds.splice(0));

    const profiler = openProfiler ? await openProfiler() : undefined;
    try {
      if (profiler?.calibration) emit('profiler-calibration', profiler.calibration);
      for (const concurrency of options.concurrency) {
        const cookies = [];
        for (let lane = 0; lane < concurrency; lane++) cookies.push(await stockLogin(password, fixtureEmail, true));
        await withContext(async context => {
          async function work(lane) {
            const record = cookies[lane];
            const started = performance.now();
            const response = await context.get(base + whoamiPath, { ...noRedirect, headers: { cookie: record.cookie } });
            const body = await response.json();
            const elapsed = performance.now() - started;
            assert.ok(response.status() === 200 && body.active && body.id === record.id, 'WhoAmI resolves the assigned session');
            assert.ok(!response.headers()['set-cookie'], 'warm WhoAmI does not renew the already current cookie');
            return { timings: { whoami: elapsed }, phases: { whoami: phase(response) } };
          }
          const warmup = await batch(work, options.warmup, concurrency);
          const measure = () => batch(work, options.samples, concurrency, Boolean(profiler));
          const { result, cpu, memory } = profiler ? await profiler.capture(measure) : { result: await measure() };
          emit('whoami', { concurrency, warmupFailures: warmup.failed, ...result, cpu, memory });
        });
        await removeSessions(sessionIds.splice(0));
      }
    } finally {
      profiler?.close();
    }
    return;
  }

  await withContext(async bad => {
    const attempt = await submit(bad, base, 'incorrect-password');
    assert.equal(attempt.response.status(), 400, 'password mismatch denied');
    const denied = await readSession(bad, base, 401);
    assert.ok(!denied.session.active, 'mismatch leaves no active session');
  });
  await withContext(target => withContext(async neighbor => {
    const targetId = acceptLogin(await submit(target, base, password));
    const neighborId = acceptLogin(await submit(neighbor, base, password));
    assert.equal((await readSession(target, base)).session.id === targetId, true, 'target matches issued session');
    const revoked = await fetch(revokeBase + '/sessions/' + targetId, { method: 'DELETE', signal: AbortSignal.timeout(noRedirect.timeout) });
    assert.equal(revoked.status, 204, 'Admin revoke acknowledged');
    await readSession(target, base, 401);
    assert.equal((await readSession(neighbor, base)).session.id === neighborId, true, 'neighbor matches issued session');
    assert.deepEqual(await readback([targetId, neighborId]), [false, true], 'independent scope readback');
    if (restartRuntime && options.cold > 0) {
      const firstUses = [];
      try {
        for (let i = 0; i < options.cold; i++) {
          await restartRuntime();
          const result = await readSession(neighbor, base);
          assert.ok(result.phase?.expanded_image_count === 1, 'fresh Worker expands its first memory image');
          firstUses.push({ timings: { whoami: result.elapsed }, phases: { whoami: result.phase } });
        }
      } finally {
        emit('first-use', { scheduled: options.cold, completed: firstUses.length, latencyMs: measure(firstUses.map(s => s.timings.whoami)), workerPhases: summarizePhases(firstUses.map(s => s.phases)) });
      }
    }
  }));
  emit('parity', { wrongPassword: 400, wrongPasswordWhoAmI: 401, revoke: 204, target: 401, neighbor: 200, databaseReadback: true, hashParameters: cost });
  await removeSessions(sessionIds.splice(0));

  if (options.compareSetup) {
    const other = await createIsolationIdentity();
    await withContext(first => withContext(async second => {
      const rejected = await Promise.all([
        submit(first, base, other.password),
        submit(second, base, password, other.email),
      ]);
      for (const attempt of rejected) assert.equal(attempt.response.status(), 400, 'crossed credentials denied');
      await Promise.all([readSession(first, base, 401), readSession(second, base, 401)]);
      const attempts = await Promise.all([
        submit(first, base, password),
        submit(second, base, other.password, other.email),
      ]);
      const [firstID, secondID] = attempts.map(acceptLogin);
      const [firstRead, secondRead] = await Promise.all([readSession(first, base), readSession(second, base)]);
      assert.ok(firstRead.session.id === firstID && secondRead.session.id === secondID && firstID !== secondID, 'each cookie resolves its own session');
      assert.ok(firstRead.session.identity.traits.email === fixtureEmail && secondRead.session.identity.id === other.id, 'each cookie resolves its own identity');
      const revoked = await fetch(revokeBase + '/sessions/' + firstID, { method: 'DELETE', signal: AbortSignal.timeout(noRedirect.timeout) });
      assert.equal(revoked.status, 204, 'revoke first fixture session');
      await Promise.all([readSession(first, base, 401), readSession(second, base)]);
      assert.deepEqual(await readback([firstID, secondID]), [false, true], 'scoped revoke readback');
    }));
    await removeSessions(sessionIds.splice(0));
    emit('request-isolation', { overlappingLogins: 2, crossedCredentialsDenied: 2, independentSessions: true, databaseReadback: true });
  }

  async function timeBrowserJourney() {
    const context = await browser.newContext();
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(noRedirect.timeout);
      const start = performance.now();
      const navigation = await page.goto(base + publicPath + '/browser', { timeout: noRedirect.timeout });
      assert.equal(navigation.status(), 200, 'fixture browser form rendered');
      await page.locator('input[name=identifier]').fill(fixtureEmail);
      await page.locator('input[name=password]').fill(password);
      const [response] = await Promise.all([
        page.waitForResponse(reply => reply.request().method() === 'POST' && new URL(reply.url()).pathname === publicPath),
        page.locator('button').click(),
      ]);
      assert.equal(response.status(), 303, 'browser password submit redirects');
      const firstRead = await readSession(context.request, base);
      const elapsed = performance.now() - start;
      sessionIds.push(firstRead.session.id);
      return { timings: { journey: elapsed, whoami: firstRead.elapsed }, phases: { whoami: firstRead.phase } };
    } finally {
      await context.close();
    }
  }

  async function runWarmCases(concurrency, profiler) {
    const readContexts = [];
    try {
      for (let i = 0; i < concurrency; i++) {
        const context = await request.newContext({ timeout: noRedirect.timeout });
        readContexts.push(context);
        acceptLogin(await submit(context, base, password));
      }
      const workloads = [
        ['login', login],
        ['whoami', async lane => {
          const { elapsed, phase } = await readSession(readContexts[lane], base);
          return { timings: { whoami: elapsed }, phases: { whoami: phase } };
        }],
        ...(options.compareSetup ? [] : [['browser', timeBrowserJourney]]),
      ];
      for (const [name, work] of workloads) {
        const warmup = await batch(work, options.warmup, concurrency);
        const measure = () => batch(work, options.samples, concurrency, Boolean(profiler) && name !== 'browser');
        const { result, cpu, memory } = profiler ? await profiler.capture(measure) : { result: await measure() };
        emit(name, { concurrency, warmupFailures: warmup.failed, ...result, cpu, memory });
      }
    } finally {
      await Promise.all(readContexts.map(context => context.dispose()));
      await removeSessions(sessionIds.splice(0));
    }
  }
  const profiler = openProfiler ? await openProfiler() : undefined;
  try {
    if (profiler?.calibration) emit('profiler-calibration', profiler.calibration);
    for (const concurrency of options.concurrency) await runWarmCases(concurrency, profiler);
  } finally {
    profiler?.close();
  }
}
