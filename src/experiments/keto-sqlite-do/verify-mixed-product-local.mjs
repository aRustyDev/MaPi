import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash, generateKeyPairSync, randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { basename, dirname, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { createMixedProductFixture } from './mixed-product-fixture.mjs';
import {
  controlledStopMs, fixtureAlias, localDurationMs, localMaxOutstanding, localRates,
  localTuplesPerGraph, scopes,
} from './mixed-product-manifest.mjs';
import { aggregateProfile, runMixedLoad } from './mixed-scheduler.mjs';

const mode = process.argv[2] ?? 'ordinary';
const cancellation = mode === 'cancellation';
assert.ok(process.argv.length <= 3 && ['ordinary', 'partial', 'cancellation'].includes(mode),
  'use ordinary, partial or cancellation');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const admin = 'src/workers/keto-admin/';
const keto = 'src/experiments/keto-sqlite-do/';
const evidenceDir = resolve(root, '.mapi/keto-d1-evidence');
const evidencePath = resolve(evidenceDir, mode + '.json');
const scratch = await mkdtemp(resolve(tmpdir(), 'mapi-keto-d1-'));
const report = {
  fixture: fixtureAlias,
  mode,
  revision: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  sourceDirty: Boolean(execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' })),
  scopeCount: scopes.length,
  tuplesPerGraph: localTuplesPerGraph,
  runtime: 'workerd on loopback with local service bindings',
  versions: { node: process.version },
  configurations: [],
  stages: {},
};
const children = new Set();
let fixture, stage = 'configuration';

async function localPort() {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise((done, reject) => server.close((error) => error ? reject(error) : done()));
  return port;
}

async function localConfig(path, vars = {}) {
  const originalPath = resolve(root, path);
  const raw = JSON.parse(await readFile(originalPath, 'utf8'));
  assert.equal(raw.workers_dev, false);
  assert.equal(raw.preview_urls, false);
  assert.ok(!raw.routes);
  raw.main = resolve(dirname(originalPath), raw.main);
  if (cancellation && path === admin + 'wrangler.split-staging.jsonc') {
    raw.main = resolve(root, keto + 'cancellation-owner.js');
    raw.compatibility_flags = ['nodejs_als', 'enable_abortsignal_rpc'];
  }
  if (cancellation && path === keto + 'owner-snapshot/wrangler.evaluator-staging.jsonc') {
    raw.main = resolve(root, keto + 'cancellation-evaluator.js');
  }
  for (const binding of raw.services ?? []) binding.remote = false;
  raw.vars = { ...raw.vars, ...vars };
  const local = resolve(scratch, report.configurations.length + '-' + basename(path));
  await writeFile(local, JSON.stringify(raw), { mode: 0o600 });
  report.configurations.push(path);
  return local;
}

async function start(configs, store, ready, reusePort) {
  const port = reusePort ?? await localPort();
  const inspector = await localPort();
  const origin = 'http://127.0.0.1:' + port;
  const child = spawn(process.execPath, [
    resolve(root, 'node_modules/wrangler/bin/wrangler.js'), 'dev', '--local',
    '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(inspector),
    '--persist-to', resolve(scratch, store), ...configs.flatMap((config) => ['--config', config]),
  ], {
    cwd: root, stdio: 'ignore',
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: resolve(scratch, store + '.log') },
  });
  children.add(child);
  for (let i = 0; i < 160; i++) {
    if (child.exitCode !== null || child.signalCode !== null) break;
    try {
      const response = await fetch(origin + ready, { signal: AbortSignal.timeout(1000) });
      if (response.ok) {
        await response.body?.cancel();
        return { child, port, origin };
      }
    } catch {}
    await sleep(125);
  }
  throw new Error('local workerd did not start');
}

async function stop(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const stopped = once(child, 'exit');
  child.kill('SIGTERM');
  await stopped;
}

async function buildOwner(split) {
  execFileSync(process.execPath, [resolve(root, 'scripts/build-phase1-owner.mjs')], {
    cwd: root, stdio: ['ignore', 'ignore', 'inherit'],
    env: {
      ...process.env, MAPI_ADMIN_OWNER_ENABLED: '1', MAPI_KETO_OWNER_EXPERIMENT: '0',
      MAPI_KETO_OWNER_SPLIT_EXPERIMENT: split ? '1' : '0',
    },
  });
  const manifest = JSON.parse(await readFile(resolve(root, 'worker/generated/phase1-owner-manifest.json'), 'utf8'));
  assert.equal(manifest.mapiCommit, report.revision);
  report.versions[split ? 'splitOwner' : 'nativeOwner'] = {
    nextgenCommit: manifest.nextgenCommit,
    go: manifest.go,
    wasmSha256: manifest.wasmSha256,
  };
}

await mkdir(evidenceDir, { recursive: true, mode: 0o700 });
await writeFile(evidencePath, JSON.stringify(report) + '\n', { mode: 0o600 });

try {
  const sha256 = async (path) => createHash('sha256').update(await readFile(resolve(root, path))).digest('hex');
  report.versions.graphWasmSha256 = await sha256('.mapi/keto-sqlite-do/reactor.wasm');
  report.versions.graphPolicyModuleSha256 = await sha256('.mapi/keto-sqlite-do/policy.js');
  report.versions.sqliteBaselineSha256 = await sha256('worker/generated/baseline.json');
  report.versions.wrangler = JSON.parse(await readFile(resolve(root, 'node_modules/wrangler/package.json'), 'utf8')).version;

  const { privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048, privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  });
  const controlToken = randomBytes(32).toString('base64url');
  const owner = {
    MAPI_MASTER_KEY: Buffer.from(JSON.stringify({ id: 'keto-d1-local', pem: privateKey })).toString('base64'),
    MAPI_OPERATOR_TOKEN: randomBytes(32).toString('base64url'),
    MAPI_PHASE1_CONTROL_TOKEN: controlToken,
  };
  const control = {
    MAPI_OPERATOR_TOKEN: randomBytes(32).toString('base64url'),
    MAPI_PHASE1_CONTROL_TOKEN: controlToken,
  };
  const relay = await localConfig(admin + 'wrangler.smoke.jsonc');
  const nativeOwner = await localConfig(admin + 'wrangler.staging.jsonc', owner);
  const splitOwner = await localConfig(admin + 'wrangler.split-staging.jsonc', owner);
  const ownerControl = await localConfig(admin + 'wrangler.control.jsonc', control);
  const evaluator = await localConfig(keto + 'owner-snapshot/wrangler.evaluator-staging.jsonc');
  const graphRelay = await localConfig(keto + 'wrangler.soak.jsonc');
  const graph = await localConfig(keto + 'wrangler.staging.jsonc');

  stage = 'native bootstrap';
  await buildOwner(false);
  const native = await start([relay, nativeOwner, ownerControl], 'admin', '/ready');
  const graphWorker = await start([graphRelay, graph], 'graph', '/health');
  const traces = [];
  async function observe(url, init) {
    const response = await fetch(url, init);
    const raw = response.headers.get('x-keto-local-trace');
    if (raw) {
      assert.doesNotMatch(raw, /bearer|cookie|credential|principal|secret|session|@|https?:/i);
      const row = JSON.parse(raw);
      assert.match(row.trace, /^[a-f0-9-]{36}$/);
      traces.push({ ...row, status:response.status });
    }
    return response;
  }
  if (cancellation) report.traces = traces;
  fixture = createMixedProductFixture({
    fetchRequest: cancellation ? observe : fetch,
    adminRelay: native.origin, graphRelay: graphWorker.origin, tuplesPerGraph: localTuplesPerGraph,
    operatorToken: owner.MAPI_OPERATOR_TOKEN, controlToken: control.MAPI_OPERATOR_TOKEN,
  });
  await fixture.prepareAdmin();
  report.stages[stage] = 'passed';
  await stop(native.child);

  stage = 'split owner and seeded fixture';
  await buildOwner(true);
  await start([relay, splitOwner, ownerControl, evaluator], 'admin', '/ready', native.port);
  await fixture.verifyAdminReady();
  await fixture.seedGraphs();
  report.stages[stage] = 'passed';

  if (cancellation) {
    stage = 'private evaluation cancellation';
    traces.length = 0;
    await fixture.operations.adminList();
    await fixture.operations.mutation();
    await fixture.operations.mutation();
    assert.equal(new Set(traces.map(row => row.trace)).size, 4);
    assert.deepEqual(traces.slice(0,3).map(row => row.spans[2].deltas), [[0,0,0],[1,1,1],[0,1,1]]);
    assert.equal(traces[2].spans[3].status, 204);
    assert.deepEqual(traces[2].spans[3].deltas, [0,0,0]);
    assert.deepEqual(traces.map(row => row.method), ['GET','POST','DELETE','GET']);
    for (const row of traces.slice(0,3)) {
      const [deadline, held, recovery] = row.spans;
      const modes = ['deadline','held','recovery'];
      if (row.method === 'DELETE') modes.push('reconcile');
      assert.deepEqual(row.spans.map(s => s.mode), modes);
      for (const sample of [deadline, held]) {
        assert.equal(sample.status, 503);
        assert.equal(sample.empty, true);
        assert.deepEqual(sample.deltas, [0,0,0]);
      }
      assert.ok(deadline.expired && deadline.dispatches === 0);
      assert.ok(held.observed && held.completed && held.dispatches === 1);
      assert.ok(recovery.completed && recovery.dispatches === 1 && recovery.status === row.status);
    }
    assert.ok([403,404].includes(traces[3].status));
    report.stages[stage] = 'passed';
  } else {
    stage = 'mixed load';
    const controller = new AbortController();
    const stopOffers = () => controller.abort();
    const timer = mode === 'partial' ? setTimeout(stopOffers, controlledStopMs) : undefined;
    process.once('SIGINT', stopOffers);
    process.once('SIGTERM', stopOffers);
    try {
      const operations = aggregateProfile(fixture.operations);
      for (const [name, rate] of Object.entries(localRates)) operations[name].rate = rate;
      report.load = await runMixedLoad({ operations, durationMs: localDurationMs, maxOutstanding: localMaxOutstanding, signal: controller.signal });
    } finally {
      clearTimeout(timer);
      process.removeListener('SIGINT', stopOffers);
      process.removeListener('SIGTERM', stopOffers);
    }
    // Persist elapsed and partial counters even if an audit check fails later.
    await writeFile(evidencePath, JSON.stringify(report) + '\n', { mode: 0o600 });
    for (const metrics of Object.values(report.load.operations)) {
      assert.equal(metrics.offered, metrics.achieved + metrics.errors + metrics.skipped);
      assert.equal(metrics.attempted, metrics.achieved + metrics.errors);
      assert.ok(metrics.achieved > 0 && metrics.errors === 0 && metrics.retries === 0);
    }
    assert.equal(report.load.interrupted, mode === 'partial');
    report.stages[stage] = 'passed';
  }

  stage = 'audit and cold project verification';
  await fixture.verifyAudit();
  const outcomes = fixture.report();
  assert.equal(outcomes.acknowledgedSeedRows, scopes.length * localTuplesPerGraph);
  assert.equal(outcomes.postRevokeAllows, 0);
  assert.equal(outcomes.productRevocationProbeFailed, 0);
  if (mode === 'ordinary' || cancellation) {
    assert.ok(outcomes.createAcknowledged && outcomes.revokeAcknowledged);
    assert.equal(outcomes.firstProductRevocationDenied, 1);
    assert.ok(outcomes.auditsVerified);
  }
  report.stages[stage] = 'passed';
} catch {
  report.stages[stage] = 'failed';
  process.exitCode = 1;
} finally {
  if (fixture) {
    report.fixtureResult = fixture.report();
    report.logout = await fixture.logout();
    if (!report.logout) process.exitCode = 1;
  }
  await Promise.all([...children].map(stop));
  await rm(scratch, { force: true, recursive: true });
  await writeFile(evidencePath, JSON.stringify(report) + '\n', { mode: 0o600 });
  console.log(JSON.stringify(report));
}
