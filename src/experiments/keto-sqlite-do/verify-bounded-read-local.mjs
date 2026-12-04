import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { localRates, scopes } from './mixed-product-manifest.mjs';

const mode = process.argv[2] ?? 'bounded';
assert.ok(process.argv.length <= 3 && ['bounded', 'baseline-only'].includes(mode));
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const config = 'src/experiments/keto-sqlite-do/wrangler.staging.jsonc';
const workerConfig = JSON.parse(readFileSync(resolve(root, config), 'utf8'));
assert.equal(workerConfig.main, 'staging-worker.js');
assert.equal(workerConfig.workers_dev, false);
assert.equal(workerConfig.preview_urls, false);
assert.ok(!workerConfig.routes && !workerConfig.services);
const evidenceDir = resolve(root, '.mapi/keto-d2-evidence');
const evidencePath = resolve(evidenceDir, mode + '.json');
const state = await mkdtemp(resolve(tmpdir(), 'keto-d2-local-'));
const graphDirectory = resolve(state, 'v3/do', workerConfig.name + '-KetoGraph');
const checkPath = '/relation-tuples/check/openapi';
const run = randomUUID().replaceAll('-', '');
const selectors = { bounded: run + '-' + scopes[0], cold: run + '-' + scopes[2] };
const maxRowsPerQuery = 100;
const boundedRows = 101;
const coldRows = 3;
const timeoutMs = 5000;
const report = {
  fixture: 'keto-d2-local', mode,
  revision: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  sourceDirty: Boolean(execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' })),
  config, topology: 'workerd loopback with independent local SQLite objects',
  workload: {
    maxRowsPerQuery, matchingRows: { bounded: boundedRows, cold: coldRows },
    maxBoundedChecks: 1, maxColdChecks: 3, coldChecksPerSecond: localRates.coldControl,
    maxConcurrentChecks: 2, timeoutMs, retries: 0,
  },
  verdict: 'running', stopReason: null, observations: [],
};

mkdirSync(evidenceDir, { recursive: true, mode: 0o700 });
function save() {
  writeFileSync(evidencePath + '.tmp', JSON.stringify(report) + '\n', { mode: 0o600 });
  renameSync(evidencePath + '.tmp', evidencePath);
}
save();

const digest = (path) => createHash('sha256').update(readFileSync(resolve(root, path))).digest('hex');
const tuple = (namespace, object, relation, subject_set) => ({ namespace, object, relation, subject_set });
const subject = { namespace: 'User', object: 'reader' };
const resource = 'design';
const cold = [
  tuple('File', resource, 'parents', { namespace: 'Folder', object: 'root' }),
  tuple('Folder', 'root', 'viewers', { namespace: 'Group', object: 'staff', relation: 'members' }),
  tuple('Group', 'staff', 'members', subject),
];
const bounded = Array.from({ length: boundedRows }, (_, index) =>
  tuple('File', resource, 'parents', { namespace: 'Folder', object: 'parent-' + index }));
const check = tuple('File', resource, 'view', subject);
const controller = new AbortController();
let child, origin, baseline, lastColdStarted;
let stage = 'start local workerd';

async function localPort() {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise((done, reject) => server.close((error) => error ? reject(error) : done()));
  return port;
}

async function launch() {
  const port = await localPort();
  const inspector = await localPort();
  const envFile = resolve(state, 'empty.env');
  writeFileSync(envFile, '', { mode: 0o600 });
  origin = 'http://127.0.0.1:' + port;
  child = spawn(process.execPath, [
    resolve(root, 'node_modules/wrangler/bin/wrangler.js'), 'dev', '--local',
    '--config', resolve(root, config), '--env-file', envFile,
    '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(inspector),
    '--persist-to', state,
  ], {
    cwd: root, stdio: 'ignore',
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: resolve(state, 'wrangler.log') },
  });
  for (let i = 0; i < 120; i++) {
    if (child.exitCode !== null || child.signalCode !== null) break;
    try {
      const response = await fetch(origin + '/', { signal: AbortSignal.timeout(500) });
      await response.body?.cancel();
      if (response.status === 404) return;
    } catch {}
    await sleep(125);
  }
  throw new Error('local graph Worker did not start');
}

async function observe(label, scope, path, method, json) {
  const started = performance.now();
  const observation = { label, scope, method };
  let completed;
  try {
    const response = await fetch(origin + path, {
      method, headers: { 'content-type': 'application/json', 'x-keto-fixture-project': selectors[scope] },
      body: JSON.stringify(json), redirect: 'manual',
      signal: AbortSignal.any([AbortSignal.timeout(timeoutMs), controller.signal]),
    });
    const body = await response.text();
    observation.status = response.status;
    observation.bytes = Buffer.byteLength(body);
    if (response.status === 200) {
      const decision = JSON.parse(body);
      if (typeof decision.allowed === 'boolean' && Object.keys(decision).length === 1) {
        observation.allowed = decision.allowed;
      }
    }
  } catch (error) {
    observation.error = error?.name === 'TimeoutError' ? 'timeout' : 'request or response failure';
    throw error;
  } finally {
    completed = performance.now();
    observation.elapsedMs = +((completed - started).toFixed(2));
    report.observations.push(observation);
    save();
  }
  return { observation, started, completed };
}

async function coldCheck(label) {
  const probe = observe(label, 'cold', checkPath, 'POST', check);
  lastColdStarted = performance.now();
  const result = await probe;
  assert.equal(result.observation.status, 200);
  assert.equal(result.observation.allowed, true);
  return result;
}

async function waitColdCadence() {
  const next = lastColdStarted + 1000 / localRates.coldControl;
  while (performance.now() < next) await sleep(Math.max(1, next - performance.now()));
}

function snapshot() {
  return readdirSync(graphDirectory).filter((name) => /^[0-9a-f]{64}\.sqlite$/.test(name)).sort().map((name) => {
    const db = new DatabaseSync(resolve(graphDirectory, name), { readOnly: true });
    try {
      return {
        name,
        tuples: db.prepare('SELECT key, tuple FROM tuples ORDER BY key').all(),
        receipts: db.prepare('SELECT operation_id, body_digest FROM tuple_mutation_receipts ORDER BY operation_id').all(),
      };
    } finally {
      db.close();
    }
  });
}

function verifyUnchanged() {
  const after = snapshot();
  assert.deepEqual(after.map(({ name }) => name), baseline.map(({ name }) => name));
  let tupleRowsChanged = 0, receiptRowsChanged = 0;
  for (const [index, object] of after.entries()) {
    for (const [table, key] of [['tuples', 'key'], ['receipts', 'operation_id']]) {
      const previous = new Map(baseline[index][table].map((row) => [row[key], JSON.stringify(row)]));
      const current = new Map(object[table].map((row) => [row[key], JSON.stringify(row)]));
      const changed = Array.from(new Set([...previous.keys(), ...current.keys()]))
        .filter((rowKey) => previous.get(rowKey) !== current.get(rowKey)).length;
      if (table === 'tuples') tupleRowsChanged += changed;
      else receiptRowsChanged += changed;
    }
  }
  report.protectedEffects = { observedAfter: stage, tupleRowsChanged, receiptRowsChanged };
  save();
  assert.equal(tupleRowsChanged, 0);
  assert.equal(receiptRowsChanged, 0);
}

try {
  report.artifacts = {
    node: process.version,
    wrangler: JSON.parse(readFileSync(resolve(root, 'node_modules/wrangler/package.json'), 'utf8')).version,
    wasmSha256: digest('.mapi/keto-sqlite-do/reactor.wasm'),
    policyModuleSha256: digest('.mapi/keto-sqlite-do/policy.js'),
  };
  await launch();
  stage = 'seed two isolated graphs';
  for (const [scope, rows] of Object.entries({ bounded, cold })) {
    const { observation } = await observe('seed', scope, '/admin/relation-tuples', 'PATCH',
      rows.map((relation_tuple) => ({ action: 'insert', relation_tuple })));
    assert.equal(observation.status, 204);
    assert.equal(observation.bytes, 0);
  }
  baseline = snapshot();
  assert.deepEqual(baseline.map(({ tuples }) => tuples.length).sort((a, b) => a - b), [coldRows, boundedRows]);
  assert.ok(baseline.every(({ receipts }) => receipts.length === 0));
  report.baseline = { tupleRows: { bounded: boundedRows, cold: coldRows }, receiptRows: 0 };

  stage = 'cold before';
  await coldCheck(stage);
  verifyUnchanged();
  if (mode === 'baseline-only') {
    report.stopReason = 'controlled stop after the cold baseline';
    report.verdict = 'stopped';
  } else {
    await waitColdCadence();
    stage = 'bounded read and concurrent cold check';
    const boundedCheck = async () => {
      const result = await observe('bounded read', 'bounded', checkPath, 'POST', check);
      assert.equal(result.observation.status, 503);
      assert.equal(result.observation.bytes, 0);
      return result;
    };
    const stopOnFailure = async (operation) => {
      try { return await operation(); }
      catch (error) { controller.abort(); throw error; }
    };
    const pair = await Promise.allSettled([stopOnFailure(boundedCheck), stopOnFailure(() => coldCheck('cold during'))]);
    assert.ok(pair.every(({ status }) => status === 'fulfilled'));
    const [hot, independent] = pair.map(({ value }) => value);
    report.concurrentAtClient = hot.started < independent.completed && independent.started < hot.completed;
    assert.equal(report.concurrentAtClient, true);
    verifyUnchanged();

    await waitColdCadence();
    stage = 'cold after';
    await coldCheck(stage);
    verifyUnchanged();
    report.stopReason = 'fixed case completed';
    report.verdict = 'passed';
  }
} catch {
  report.stopReason = 'unexpected result at ' + stage;
  report.verdict = 'failed';
  if (baseline) {
    try { verifyUnchanged(); }
    catch {
      if (report.protectedEffects?.observedAfter !== stage) {
        report.protectedEffectsUnavailableAfter = stage;
      }
    }
  }
  process.exitCode = 1;
} finally {
  if (child && child.exitCode === null && child.signalCode === null) {
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  }
  save();
  await rm(state, { recursive: true, force: true });
  console.log(JSON.stringify(report));
}
