import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync, readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { FRAME, parseScopedRecords } from './scoped-record-parser.mjs';
import { fixtureIds, fixtureName } from './scoped-fixture-ids.mjs';
import { validateGraphWitness } from './scoped-witness.mjs';
import { validateExternalReceiptTimes } from './scoped-external-time.mjs';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { createIndependentAccessValidator } from './scoped-independent-witness.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const state = mkdtempSync(resolve(tmpdir(), 'keto-scoped-'));
async function freePort() {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}
let worker, workerClosed, workerFailed = false, unexpectedExit = false, stopping = false, summary;
async function waitForWorkerClose() {
  if (!workerClosed) return true;
  let timer;
  try {
    return await Promise.race([
      workerClosed.then(() => true),
      new Promise(resolveTimeout => { timer = setTimeout(() => resolveTimeout(false), 5000); }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
let stdout = '', stderr = '', partial = '';
const arrivals = new Map();
const sentinels = ['redaction-sentinel', 'query-marker-sentinel', 'auth-marker-sentinel'];
try {
  const port = await freePort(), inspector = await freePort();
  const envFile = resolve(state, 'empty.env');
  writeFileSync(envFile, '');
  // The pinned local collector captures incoming URL queries. Keep it off until
  // a reviewed capture path can enforce the project's redaction requirements.
  const mode = process.argv[2] ?? 'baseline';
  if (!['baseline', 'pre-denial', 'misroute', 'alternate', 'raw-alias', 'lookup-throws',
    'deferred-deny', 'deferred-allow', 'deferred-observed', 'drain-timeout',
    'observer-sync-reject', 'observer-sync-timeout', 'graph-sync-reject', 'graph-sync-timeout'].includes(mode)) {
    throw Error('invalid observer control');
  }
  const ids = await fixtureIds();
  worker = spawn(process.execPath, [resolve(root, 'node_modules/wrangler/bin/wrangler.js'), 'dev', '--local', '--config', resolve(root, 'src/experiments/keto-sqlite-do/scoped-independent.wrangler.jsonc'), '--env-file', envFile, '--var', 'KETO_INGRESS_OBSERVE:1', '--var', `KETO_OBSERVER_CONTROL:${mode}`, '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(inspector), '--persist-to', resolve(state, 'storage')], { env: { ...process.env, WRANGLER_LOG_PATH: resolve(state, 'wrangler.log'), WRANGLER_SEND_METRICS: 'false', CLOUDFLARE_TELEMETRY_DISABLED: '1', CLOUDFLARE_CF_FETCH_ENABLED: 'false', X_LOCAL_OBSERVABILITY: 'false' }, stdio: ['ignore', 'pipe', 'pipe'] });
  workerClosed = new Promise(resolveClosed => {
    worker.once('exit', () => { if (!stopping) unexpectedExit = true; });
    worker.on('error', () => { workerFailed = true; });
    worker.once('close', resolveClosed);
  });
  worker.stdout.setEncoding('utf8');
  worker.stdout.on('data', (data) => {
    const now = process.hrtime.bigint();
    stdout += data;
    const parts = (partial + data).split('\n');
    partial = parts.pop();
    for (const line of parts) {
      if (!line.startsWith(FRAME)) continue;
      try {
        const row = JSON.parse(line.slice(FRAME.length));
        if (row.event !== 'keto.fixture.settlement' || typeof row.ref !== 'string' ||
            !['observer', 'graph'].includes(row.source)) continue;
        const key = `${row.source}:${row.ref}`;
        if (!arrivals.has(key)) arrivals.set(key, []);
        arrivals.get(key).push(now);
      } catch { /* The full record parser reports malformed frames. */ }
    }
  });
  worker.stderr.on('data', (data) => { stderr += data; });
  worker.stdout.on('error', () => { workerFailed = true; });
  worker.stderr.on('error', () => { workerFailed = true; });
  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let n = 0; n < 200; n++) {
    if (worker.exitCode !== null) throw new Error('worker exited during startup');
    try { if ((await fetch(`${base}/health`)).ok) { ready = true; break; } } catch {}
    await delay(100);
  }
  if (!ready) throw new Error('worker did not start');
  const witnesses = [], timingAttempts = [];
  async function call(identity, path, body) {
    const query = path === '/fixture/check' ? '?probe=query-marker-sentinel' : '';
    const observerAttempt = randomUUID();
    const startedNs = process.hrtime.bigint();
    const response = await fetch(`${base}${path}${query}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-test-identity': identity, 'x-local-observer-attempt': observerAttempt, authorization: 'Bearer auth-marker-sentinel' }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) });
    const text = await response.text();
    if (path === '/fixture/check') {
      const trace = response.headers.get('x-keto-local-trace');
      assert.match(trace ?? '', /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      witnesses.push({ trace, observerAttempt, identity, target: body.target, result: JSON.parse(text).decision, fault: !!body.fault });
      timingAttempts.push({ trace, observerAttempt, startedNs });
    }
    return { status: response.status, body: text ? JSON.parse(text) : null };
  }
  const target = (tenantId, projectId) => ({ tenantId, projectId, action: 'read', resourceType: 'file', resourceId: 'design' });
  const check = (identity, selected, extra = {}) => call(identity, '/fixture/check', { target: selected, ...extra });
  const alpha = target('tenant-a', 'project-a'), beta = target('tenant-a', 'project-b'), gamma = target('tenant-b', 'project-a');
  const decision = (value) => ({ status: value === 'unavailable' ? 503 : 200, body: { decision: value } });
  const withoutObserver = await fetch(base + '/fixture/check', { method: 'POST',
    headers: { 'content-type': 'application/json', 'x-test-identity': 'alpha' },
    body: JSON.stringify({ target: alpha }), signal: AbortSignal.timeout(10000) });
  assert.equal(withoutObserver.status, 400);
  assert.equal((await call('alpha', '/fixture/grant', { grant: true })).status, 204);
  assert.deepEqual(await check('alpha', alpha), decision('allow'));
  assert.deepEqual(await check('beta', beta), decision('deny'));
  assert.deepEqual(await check('gamma', gamma), decision('deny'));
  assert.deepEqual(await check('alpha', { ...beta, resourceId: 'redaction-sentinel' }), decision('deny'));
  assert.deepEqual(await check('alpha', gamma), decision('deny'));
  assert.deepEqual(await check('alpha', { ...alpha, action: 'write' }), decision('deny'));
  assert.deepEqual(await check('alpha', { ...alpha, resourceType: 'unknown' }), decision('unavailable'));
  assert.deepEqual(await check('alpha', alpha, { fault: true }), decision('unavailable'));
  assert.deepEqual(await check('alpha', alpha), decision('allow'), 'recovery after backend fault');
  const malformedAttempt = randomUUID();
  const malformedStartedNs = process.hrtime.bigint();
  const malformed = await fetch(base + '/fixture/check', { method: 'POST',
    headers: { 'content-type': 'application/json', 'x-test-identity': 'alpha', 'x-local-observer-attempt': malformedAttempt },
    body: '{redaction-sentinel', signal: AbortSignal.timeout(10000) });
  assert.equal(malformed.status, 400);
  assert.equal((await call('delta', '/fixture/grant', { grant: true })).status, 204);
  assert.deepEqual(await check('delta', target('a:b', 'c')), decision('allow'));
  assert.deepEqual(await check('epsilon', target('a', 'b:c')), decision('deny'));
  assert.equal((await call('alpha', '/fixture/grant', { grant: false })).status, 204);
  assert.deepEqual(await check('alpha', alpha), decision('deny'), 'first check after acknowledged revoke');
  // HTTP completion is independent of witness settlement. Wait for each
  // reference, including the malformed request, before stopping the runtime.
  const expectedDispatches = [1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1];
  const observedAttempts = [...witnesses, { observerAttempt: malformedAttempt, identity: 'alpha', trace: null }];
  const refs = [...observedAttempts.map(row => row.observerAttempt),
    ...witnesses.filter((_, i) => expectedDispatches[i]).map(row => row.trace)];
  // Retain a separate runner-owned snapshot before any worker journal is read.
  // Its custody is outside the observed Worker, but not outside this process.
  const freeze = value => {
    if (value && typeof value === 'object') {
      Object.values(value).forEach(freeze);
      Object.freeze(value);
    }
    return value;
  };
  const reference = freeze(JSON.parse(JSON.stringify({ attempts: observedAttempts, dispatches: [...expectedDispatches, 0], ids })));
  const validateIndependentAccess = createIndependentAccessValidator(reference);
  const deadline = Date.now() + 5000;
  while (true) {
    const settled = new Set(stdout.split('\n').slice(0, -1)
      .filter(line => line.startsWith(FRAME + '{"event":"keto.fixture.settlement",'))
      .map(line => JSON.parse(line.slice(FRAME.length)).ref));
    if (refs.every(ref => settled.has(ref))) break;
    if (Date.now() >= deadline || unexpectedExit) throw Error('witness receipt missing');
    await delay(20);
  }
  // Close streams before validating the complete event sequence.
  if (unexpectedExit || workerFailed || worker.exitCode !== null || worker.signalCode !== null) {
    throw new Error('worker exited unexpectedly');
  }
  stopping = true;
  if (!worker.kill('SIGTERM')) throw new Error('worker termination failed');
  if (!await waitForWorkerClose()) throw new Error('worker close timed out');
  if (workerFailed || unexpectedExit || (worker.exitCode !== null && ![0, 143].includes(worker.exitCode)) ||
      (worker.signalCode !== null && worker.signalCode !== 'SIGTERM')) {
    throw new Error('worker did not shut down cleanly');
  }
  if (sentinels.some(marker => stdout.includes(marker) || stderr.includes(marker))) {
    throw new Error('unsafe local capture');
  }
  const records = parseScopedRecords(stdout, stderr);
  const receipts = records.filter(row => row.event === 'keto.fixture.settlement');
  const lines = records.filter(row => row.event !== 'keto.fixture.settlement');
  assert.equal(new Set(witnesses.map(row => row.trace)).size, witnesses.length);
  assert.equal(lines.filter(row => row.event === 'keto.fixture.ingress').length, witnesses.length);
  const journal = [], observations = [];
  let plainRead = false;
  // SQLite is opened read-only after the local runtime and its streams close.
  for (const entry of readdirSync(resolve(state, 'storage'), { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.sqlite')) continue;
    const file = resolve(entry.parentPath, entry.name);
    const db = new DatabaseSync(file, { readOnly: true });
    try {
      if (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'unexpected_plain_read'").get()) plainRead = true;
      if (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'local_access_witness'").get()) {
        if (entry.parentPath !== resolve(state, 'storage/v3/do', fixtureName + '-KetoGraph')) throw Error('graph database mismatch');
        const rows = db.prepare('SELECT * FROM local_access_witness').all();
        if (rows.some(row => Object.hasOwn(row, 'database'))) throw Error('graph database mismatch');
        journal.push(...rows.map(row => ({ ...row, database: entry.name.slice(0, -7) })));
      }
      if (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'access_observations'").get()) {
        if (file !== resolve(state, 'storage/v3/do', fixtureName + '-LocalAccessWitness', ids.witness + '.sqlite')) {
          throw Error('observer database mismatch');
        }
        observations.push(...db.prepare('SELECT * FROM access_observations').all());
      }
    } finally { db.close(); }
  }
  // Pinned reactor and policy: these are fixture-specific expected completed
  // reads, not a universal performance or cancellation guarantee.
  const expectedQueries = [2, 7, 7, null, null, null, null, 0, 2, 2, 7, 7];
  validateGraphWitness(witnesses, journal, expectedDispatches, expectedQueries);
  const observedDispatches = [...expectedDispatches, 0];
  validateIndependentAccess(observedAttempts, journal, observations, observedDispatches, ids, receipts);
  validateExternalReceiptTimes([...timingAttempts, { observerAttempt: malformedAttempt, trace: null, startedNs: malformedStartedNs }], observedDispatches, arrivals, 1500000000n);
  if (plainRead || lines.some(row => row.event === 'keto.fixture.unattributed')) throw Error('unattributed graph access');
  // Apply the eight historical equal-count swaps to the real readback, keeping
  // each row's original physical database attribution and total count.
  const equalCountSwaps = [[1, 2], [1, 10], [1, 11], [2, 10], [2, 11], [10, 11], [0, 9], [8, 9]];
  for (const [a, b] of equalCountSwaps) {
    const changed = journal.map(row => ({ ...row }));
    const first = changed.find(row => row.trace === witnesses[a].trace);
    const second = changed.find(row => row.trace === witnesses[b].trace);
    assert.equal(first.queries, second.queries);
    assert.notEqual(first.database, second.database);
    [first.trace, second.trace] = [second.trace, first.trace];
    assert.throws(() => validateIndependentAccess(observedAttempts, changed, observations, observedDispatches, ids, receipts),
      /graph database mismatch/);
  }
  const expectedStages = ['backend', 'backend', 'backend', 'scope', 'scope', 'scope',
    'backend', 'backend', 'backend', 'backend', 'backend', 'backend'];
  assert.equal(witnesses.length, expectedDispatches.length);
  assert.equal(lines.length, 2 * witnesses.length + 2 * expectedDispatches.reduce((a, b) => a + b, 0));
  const metrics = lines.filter(row => row.event === 'keto.fixture.metric');
  const counts = rows => rows.reduce((map, row) => {
    const key = `${row.stage}:${row.outcome}`;
    map.set(key, (map.get(key) ?? 0) + 1);
    return map;
  }, new Map());
  for (const row of metrics) {
    assert.deepEqual(Object.keys(row).sort(), ['event', 'outcome', 'stage']);
    assert.ok(['allow', 'deny', 'unavailable'].includes(row.outcome));
    assert.ok(['scope', 'backend', 'cancelled'].includes(row.stage));
  }
  assert.deepEqual(counts(metrics), counts(lines.filter(row => row.event === 'keto.fixture.ingress')));
  for (const [index, witness] of witnesses.entries()) {
    const events = lines.filter(row => row.trace === witness.trace);
    const ingress = events.filter(row => row.event === 'keto.fixture.ingress');
    const graph = events.filter(row => row.event === 'keto.fixture.graph');
    assert.equal(ingress.length, 1, 'one ingress observation');
    assert.deepEqual(Object.keys(ingress[0]).sort(),
      ['dispatches', 'durationMs', 'event', 'lookups', 'outcome', 'stage', 'trace']);
    assert.equal(ingress[0].outcome, witness.result);
    assert.ok(Number.isSafeInteger(ingress[0].durationMs) && ingress[0].durationMs >= 0 &&
      ingress[0].durationMs <= 3600000);
    assert.equal(ingress[0].stage, expectedStages[index]);
    assert.equal(ingress[0].lookups, ingress[0].dispatches);
    assert.equal(ingress[0].dispatches, expectedDispatches[index]);
    const foreign = witness.identity === 'alpha' &&
      (witness.target.tenantId !== 'tenant-a' || witness.target.projectId !== 'project-a');
    if (foreign) {
      assert.equal(ingress[0].stage, 'scope');
      assert.equal(ingress[0].lookups, 0);
      assert.equal(ingress[0].dispatches, 0);
      assert.equal(graph.length, 0);
    }
    if (ingress[0].dispatches === 1) {
      assert.deepEqual(graph.map(row => row.phase), ['dispatch', 'return']);
      assert.ok(lines.indexOf(graph[0]) < lines.indexOf(graph[1]) && lines.indexOf(graph[1]) < lines.indexOf(ingress[0]));
      assert.deepEqual(Object.keys(graph[0]).sort(), ['event', 'phase', 'trace']);
      assert.deepEqual(Object.keys(graph[1]).sort(), ['event', 'outcome', 'phase', 'trace']);
      assert.equal(graph[1].outcome, witness.result === 'unavailable' ? 'unavailable' : 'completed');
    } else {
      assert.equal(graph.length, 0);
    }
  }
  summary = { event: 'keto.fixture.summary', requests: witnesses.length,
    ingress: lines.filter(row => row.event === 'keto.fixture.ingress').length,
    graph: lines.filter(row => row.event === 'keto.fixture.graph').length,
    journal: journal.length, observations: observations.length, metrics: metrics.length,
    settlements: receipts.length, equalCountSwapsRejected: equalCountSwaps.length, redaction: 'passed' };
} catch (error) {
  if (error?.message === 'unsafe local capture') throw new Error('unsafe local capture');
  if (['observer count mismatch', 'observer attempt mismatch', 'observer graph id invalid',
    'observer identity mismatch', 'observer calls invalid', 'access before scope denial',
    'observer access mismatch', 'graph database mismatch', 'observer graph partition mismatch',
    'witness count mismatch', 'observer database mismatch', 'witness receipt missing', 'witness receipt mismatch',
    'witness write failed', 'witness timeout', 'unattributed graph access', 'independent reference mismatch', 'external receipt deadline'].includes(error?.message)) {
    console.error(error.message);
  }
  throw new Error('scoped fixture validation failed');
} finally {
  let closed = false, cleanupFailed = false, unsafeCapture = false;
  try {
    if (worker && worker.exitCode === null && worker.signalCode === null) {
      stopping = true;
      worker.kill('SIGTERM');
    }
    closed = await waitForWorkerClose();
    if (!closed && worker) {
      worker.kill('SIGKILL');
      closed = await waitForWorkerClose();
    }
    unsafeCapture = sentinels.some(marker => stdout.includes(marker) || stderr.includes(marker));
    if (closed) {
      for (const entry of readdirSync(state, { recursive: true, withFileTypes: true })) {
        if (!entry.isFile()) continue;
        const bytes = readFileSync(resolve(entry.parentPath, entry.name));
        if (sentinels.some(marker => bytes.includes(marker))) unsafeCapture = true;
      }
    }
  } catch {
    cleanupFailed = true;
  }
  if (closed) {
    try { rmSync(state, { recursive: true, force: true }); } catch { cleanupFailed = true; }
  }
  if (!closed || cleanupFailed) throw new Error(`fixture cleanup pending: ${state}`);
  if (unsafeCapture) throw new Error('unsafe local capture');
}
console.log(JSON.stringify(summary));
console.log('Scoped local adapter and SQLite Durable Object fixture passed.');
