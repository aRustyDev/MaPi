import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as sleep } from 'node:timers/promises';
import { decisionPolicy, listPolicyDigest } from './keto-policy.mjs';

const sha256 = value => createHash('sha256').update(value).digest('hex');
const directory = 'src/experiments/keto-sqlite-do/owner-snapshot';
const artifacts = '.mapi/keto-sqlite-do';
const profiles = {
  go: { config: 'wrangler.evaluator.jsonc', wasm: 'reactor.wasm' },
  rust: { config: 'wrangler.rust-evaluator.jsonc', wasm: 'rust-admin/keto_admin_evaluator_bg.wasm' },
};
const policyDigest = await listPolicyDigest();
const catalog = 'cat_sys_1';
const principal = 'alice';
const repetitions = [['go', 'rust'], ['rust', 'go'], ['go', 'rust']];
const operations = {
  listViewer: { action: 'list', role: 'viewer', allowed: true },
  createAdmin: { action: 'create', role: 'admin', allowed: true },
  deleteGrant: { action: 'delete', role: 'admin', allowed: true },
  createViewer: { action: 'create', role: 'viewer', allowed: false },
  neighboringDeny: { action: 'list', role: 'viewer', neighbor: true, allowed: false },
};

function makeCheck(operation, index) {
  const { action, role, neighbor, allowed } = operations[operation];
  const project = neighbor ? 'neighbor' : 'local';
  const route = { projectId: project, origin: `https://${project}.invalid`, objectName: project, generation: 1 };
  const assignment = ['grant', catalog, 'user', principal, 'project', role, 'project', null, null, null, null];
  const binding = { project, principalType: 'user', principal, action, route };
  if (action === 'list') binding.policyDigest = policyDigest;
  const snapshot = JSON.stringify({
    version: 1, route, principal, catalog: [[catalog, 'system', 'system', '1', 'active', null]],
    user: [[principal, 'active']], assignments: neighbor ? [] : [assignment], members: [],
    closure: [], expressions: [], adminRevision: '1', policyDigest, datasetEpoch: 'fixture',
  });
  const nonce = '00000000-0000-4000-8000-' + index.toString(16).padStart(12, '0');
  const body = JSON.stringify({ nonce, binding, snapshot });
  return { body, expected: { digest: sha256(body), allowed, ...(action === 'list' ? { policyDigest } : {}) } };
}

async function port() {
  const reservation = createServer().listen(0, '127.0.0.1');
  await once(reservation, 'listening');
  const selected = reservation.address().port;
  await new Promise(done => reservation.close(done));
  return selected;
}

function processTotals(pid) {
  const rows = execFileSync('ps', ['-axo', 'pid=,ppid=,time=,rss='], { encoding: 'utf8' })
    .trim().split('\n').map(row => row.trim().split(/\s+/));
  const descendants = [String(pid)];
  for (const parent of descendants) {
    descendants.push(...rows.filter(row => row[1] === parent).map(row => row[0]));
  }
  const family = rows.filter(row => descendants.includes(row[0]));
  return {
    rssKiB: family.reduce((sum, row) => sum + Number(row[3]), 0),
    cpuSeconds: family.reduce((sum, row) =>
      sum + row[2].split(':').reduce((clock, part) => clock * 60 + Number(part), 0), 0),
  };
}

function summary(samples) {
  const ordered = samples.slice().sort((a, b) => a - b);
  const percentile = p => +ordered[Math.ceil(ordered.length * p) - 1].toFixed(3);
  return { n: ordered.length, p50: percentile(0.50), p95: percentile(0.95), p99: percentile(0.99) };
}

async function run(arm, repetition) {
  const state = await mkdtemp(resolve(tmpdir(), 'mapi-keto-admin-profile-'));
  let child;
  try {
    const listen = await port();
    const inspector = await port();
    const start = performance.now();
    child = spawn(process.execPath, [
      resolve('node_modules/wrangler/bin/wrangler.js'), 'dev', '--local',
      '--config', resolve(directory, profiles[arm].config), '--ip', '127.0.0.1', '--port', String(listen),
      '--inspector-port', String(inspector), '--persist-to', state,
    ], {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: resolve(state, 'wrangler.log'), CI: '1' },
    });
    const diagnostics = [];
    let ready = false;
    for (const stream of [child.stdout, child.stderr]) {
      createInterface({ input: stream }).on('line', line => {
        if (line.includes('Ready on http://127.0.0.1:')) ready = true;
        if (diagnostics.length < 24) diagnostics.push(line);
      });
    }
    for (let i = 0; !ready && i < 300 && child.exitCode === null; i++) await sleep(100);
    assert.ok(ready, diagnostics.join('\n'));
    const startupMs = +(performance.now() - start).toFixed(3);
    const before = processTotals(child.pid);
    let sequence = 0;
    async function check(operation) {
      const { body, expected } = makeCheck(operation, ++sequence);
      const sent = performance.now();
      const response = await fetch(`http://127.0.0.1:${listen}/check`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body, signal: AbortSignal.timeout(20_000),
      });
      assert.equal(response.status, 200, operation);
      const result = await response.json();
      const elapsed = +(performance.now() - sent).toFixed(3);
      assert.deepEqual(result, expected, operation);
      return elapsed;
    }
    const coldMs = await check('listViewer');
    const afterCold = processTotals(child.pid);
    const samples = new Map(Object.keys(operations).map(name => [name, []]));
    for (let i = 0; i < 16; i++) {
      for (const [operation, values] of samples) values.push(await check(operation));
    }
    const afterWarm = processTotals(child.pid);
    return {
      arm, repetition, startupMs, coldMs, first: 'listViewer', warm: summary([...samples.values()].flat()),
      warmByOperation: Object.fromEntries([...samples].map(([name, values]) => [name, summary(values)])),
      scheduled: 81, completed: sequence, failedOrMissed: 0,
      cpuSecondsObserved: +(afterWarm.cpuSeconds - before.cpuSeconds).toFixed(2),
      processRssKiB: { ready: before.rssKiB, afterCold: afterCold.rssKiB, afterWarm: afterWarm.rssKiB },
    };
  } finally {
    if (child && child.exitCode === null && child.signalCode === null) {
      const stopped = once(child, 'exit');
      child.kill('SIGTERM');
      await stopped;
    }
    await rm(state, { recursive: true, force: true });
  }
}

const wasm = {};
for (const [profile, settings] of Object.entries(profiles)) {
  const bytes = await readFile(resolve(artifacts, settings.wasm));
  wasm[profile] = { bytes: bytes.length, sha256: sha256(bytes) };
}
console.log(JSON.stringify({
  fixture: 'five serial private evaluator operations on two synthetic scopes, followed by local teardown',
  scope: 'loopback request to the private evaluator only; excludes Nextgen owner and SQLite from timed path',
  revision: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  node: process.version,
  wrangler: JSON.parse(await readFile('node_modules/wrangler/package.json', 'utf8')).version,
  workerd: JSON.parse(await readFile('node_modules/workerd/package.json', 'utf8')).version,
  wasm,
  policy: { mutation: sha256(decisionPolicy('create')), roster: policyDigest },
}));
for (const [index, pair] of repetitions.entries()) {
  for (const arm of pair) console.log(JSON.stringify(await run(arm, index + 1)));
}
