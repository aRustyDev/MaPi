import assert from 'node:assert/strict';
import { safeCapture } from './cancellation-review.mjs';
import { nativeMatrix } from './native-matrix.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

// Optional process-level proxies. The dev server can own several workerd
// processes. Include exactly this process tree, omit PIDs and command lines.
function runtimeUsage(rootPid) {
  try {
    const children = execFileSync('ps', ['-A', '-o', 'pid=,ppid=,rss=,time=,comm='],
      { encoding:'utf8', stdio:['ignore','pipe','ignore'], maxBuffer:8*1024*1024 })
      .trim().split('\n').map(line => line.trim().split(/\s+/));
    const tree = new Set([String(rootPid)]);
    let size;
    do {
      size = tree.size;
      for (const [pid, parent] of children) if (tree.has(parent)) tree.add(pid);
    } while (size !== tree.size);
    const processes = children.filter(([pid,,,, ...cmd]) =>
      tree.has(pid) && /(^|\/)workerd$/.test(cmd.join(' ')));
    if (!processes.length) return null;
    const cpuMs = processes.reduce((sum, [,,,clock]) =>
      sum + 1000 * clock.split(':').reduce((n, field) => n*60 + Number(field), 0), 0);
    return { processes:processes.length, cpuMs:Math.round(cpuMs),
      rssBytes:processes.reduce((n, [,,rss]) => n+Number(rss)*1024, 0) };
  } catch { return null; }
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const state = mkdtempSync(resolve(tmpdir(), 'keto-scoped-'));
async function freePort() {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}
let worker;
let logs = '';
try {
  const port = await freePort(), inspector = await freePort();
  const envFile = resolve(state, 'empty.env');
  const args = process.argv.slice(2);
  const sample = args.length === 2 && args[0] === '--sample' && ['sync','restart'].includes(args[1]);
  assert.ok(!args.length || sample || (args.length === 1 && ['--native', '--interrupt', '--suspend', '--guarded'].includes(args[0])));
  writeFileSync(envFile, sample ? 'KETO_LOCAL_SAMPLE=' + args[1] : '');
  worker = spawn(process.execPath, [resolve(root, 'node_modules/wrangler/bin/wrangler.js'), 'dev', '--local', '--config', resolve(root, 'src/experiments/keto-sqlite-do/cancellation-test.wrangler.jsonc'), '--env-file', envFile, '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(inspector), '--persist-to', resolve(state, 'storage')], { env: { ...process.env, WRANGLER_LOG_PATH: resolve(state, 'wrangler.log'), WRANGLER_SEND_METRICS: 'false' }, stdio: ['ignore', 'pipe', 'pipe'] });
  worker.stdout.on('data', (data) => { logs += data; });
  worker.stderr.on('data', (data) => { logs += data; });
  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let n = 0; n < 200; n++) {
    if (worker.exitCode !== null) throw new Error('local worker exited');
    try { if ((await fetch(`${base}/health`)).ok) { ready = true; break; } } catch {}
    await delay(100);
  }
  if (!ready) throw new Error('local worker did not start');
  if (sample) {
    const before = runtimeUsage(worker.pid);
    const response = await fetch(base + '/sample', {signal:AbortSignal.timeout(30000)});
    assert.equal(response.status, 200);
    const report = await response.json();
    assert.equal(report.arm, args[1]);
    assert.equal(report.rows.length, 11);
    safeCapture(JSON.stringify(report));
    console.log(JSON.stringify({ ...report, before, after:runtimeUsage(worker.pid) }));
  } else if (args[0] === '--suspend') {
    const response = await fetch(base + '/suspension',{signal:AbortSignal.timeout(20000)});
    const text = await response.text();
    safeCapture(text);
    assert.equal(response.status,200,text);
    const report = JSON.parse(text);
    assert.equal(report.spans.length,9);
    assert.ok(report.spans.every(s => s.trace === report.trace && s.neighbor));
    console.log(text);
  } else if (args[0] === '--interrupt') {
    const rows = await verifyGraph(base);
    const queued = rows.find(s => s.operation === 'queued');
    const normal = rows.find(s => s.operation === 'normal');
    const pass = queued.atReturn && queued.unwinds === 1 && queued.queries < normal.queries;
    console.log(JSON.stringify({event:'keto.local.queued', queued, normalQueries:normal.queries, pass}));
    if (!pass) process.exitCode = 1;
  } else if (args.length) {
    const guarded = args[0] === '--guarded';
    const postCommit = await verifySettlement(base,guarded);
    const transport = await nativeMatrix(base,guarded);
    console.log(JSON.stringify({ event:guarded ? 'keto.local.guarded' : 'keto.local.native', postCommit, transport, pass:postCommit && transport }));
    if (!postCommit || !transport) process.exitCode = 1;
  } else {
    await verifySafety(base);
  }
} finally {
  if (worker && worker.exitCode === null && worker.signalCode === null) { const exited = once(worker, 'exit'); worker.kill('SIGTERM'); await exited; }
  rmSync(state, { recursive: true, force: true });
  // Wrangler's own start-up messages include paths and URLs. Never export
  // them or interpolate a potentially sensitive line into assertion output.
  if (/redaction-sentinel|Bearer |__Host-zitadel_session/i.test(logs)) throw Error('unsafe runtime log');
}

async function verifySafety(base) {
  const response = await fetch(base, { signal: AbortSignal.timeout(15000) });
  const body = await response.text();
  assert.equal(response.status, 200, body);
  const sample = JSON.parse(body);
  assert.match(sample.trace, /^[a-f0-9-]{36}$/);
  assert.ok(Number.isFinite(sample.elapsedMs) && sample.elapsedMs >= 0);
  assert.deepEqual(sample, { event:'keto.local.revocation', trace:sample.trace,
    lookups:0, stale:503, denied:true, elapsedMs:sample.elapsedMs });
  console.log(JSON.stringify(sample));
  await verifyGraph(base);
  await verifySettlement(base);
}

async function verifyGraph(base) {
  const cases = await fetch(base + '/safety', {signal:AbortSignal.timeout(15000)});
  const safe = await cases.text();
  assert.equal(cases.status, 200, safe);
  safeCapture(safe);
  const {trace,spans,metrics} = JSON.parse(safe);
  assert.equal(metrics.neighborSuccesses, 14);
  assert.equal(metrics.evaluations, 12);
  assert.equal(metrics.injectedTimeouts, 1);
  assert.ok(spans.length && spans.every((row,i) => row.trace === trace && row.sequence === i + 1));
  for (const mode of ['withdraw','change-back','abort','unchanged']) {
    const rows = spans.filter(row => row.operation === 'release-' + mode);
    assert.equal(rows.length, 1);
    const row = rows[0];
    assert.deepEqual(row.fenceSamples, mode === 'abort' ? [true] :
      [true, mode === 'unchanged']);
    assert.equal(row.samples, row.fenceSamples.length);
    assert.equal(row.suppressed, mode !== 'unchanged');
    assert.equal(row.outcome, mode === 'unchanged' ? 'recovered' : 'unavailable');
  }
  for (const role of ['ingress','authority','evaluation']) {
    const rows = spans.filter(row => row.role === role);
    assert.ok(rows.some(row => ['allow','recovered'].includes(row.outcome)));
    assert.ok(rows.some(row => ['rollback','unavailable'].includes(row.outcome)));
  }
  console.log(safe);
  return spans;
}

async function verifySettlement(base,guarded=false) {
  const initial = await fetch(`${base}/transport/check`);
  assert.equal(initial.status, 200);
  assert.equal((await initial.json()).allowed, false, 'transport graph begins denied');
  const abort = new AbortController();
  const held = fetch(`${base}/transport/hold`, { signal: abort.signal });
  // Attach the rejection handler before aborting so it cannot become unhandled.
  const result = held.then(response => ({ kind: 'response', status: response.status }), error => ({ kind: 'error', name: error.name }));
  let committed = false;
  for (let n = 0; n < 100; n++) {
    const status = await (await fetch(`${base}/transport/status`, { signal: AbortSignal.timeout(1000) })).json();
    if (status.committed) { committed = true; break; }
    await delay(50);
  }
  assert.ok(committed, 'transport transaction did not commit');
  // Allow workerd to detect a hold with no pending event before aborting.
  await delay(1000);
  const armed = await (await fetch(base+'/transport/status')).json();
  assert.equal(armed.joinedStop,false,'deadline fired before client abort');
  abort.abort();
  assert.deepEqual(await result, { kind: 'error', name: 'AbortError' }, 'held request must abort before any response');
  // Keep the hold armed for the same observation window as the socket matrix.
  await delay(1000);
  assert.equal((await fetch(`${base}/transport/release`)).status, 204);
  const check = await fetch(`${base}/transport/check`);
  assert.equal(check.status, 200);
  assert.equal((await check.json()).allowed, true, 'committed graph before replay');
  const replay = await fetch(`${base}/transport/replay`);
  assert.equal(replay.status, 204, 'same operation replay');
  const conflict = await fetch(`${base}/transport/replay?changed=1`);
  assert.equal(conflict.status, 409, 'different operation body');
  const observed = await (await fetch(`${base}/transport/status`)).json();
  assert.equal(observed.committed, true);
  console.log(JSON.stringify({ event:'keto.local.settlement', committed: observed.committed,
    callerAborted: true, incomingObserved: observed.aborted, joinedStop:observed.joinedStop, releasedStatus:observed.releasedStatus, identical: replay.status, conflict: conflict.status }));
  assert.ok(observed.joinedStop && observed.releasedStatus === 503, 'postcommit response escaped');
  return guarded || observed.aborted === true;
}
