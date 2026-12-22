import assert from 'node:assert/strict';
import { nativeMatrix } from './native-matrix.mjs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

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
  writeFileSync(envFile, '');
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
  const args = process.argv.slice(2);
  assert.ok(!args.length || (args.length === 1 && args[0] === '--native'));
  if (args.length) {
    const postCommit = await verifySettlement(base);
    const transport = await nativeMatrix(base);
    console.log(JSON.stringify({ event:'keto.local.native', postCommit, transport, pass:postCommit && transport }));
    if (!postCommit || !transport) process.exitCode = 1;
  } else {
    await verifySafety(base);
  }
} finally {
  if (worker && worker.exitCode === null && worker.signalCode === null) { const exited = once(worker, 'exit'); worker.kill('SIGTERM'); await exited; }
  rmSync(state, { recursive: true, force: true });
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
  const cases = await fetch(base + '/safety', {signal:AbortSignal.timeout(15000)});
  const safe = await cases.text();
  assert.equal(cases.status, 200, safe);
  assert.doesNotMatch(safe + logs, /redaction-sentinel|Bearer |__Host-zitadel_session/i);
  const {trace,spans} = JSON.parse(safe);
  assert.ok(spans.length && spans.every((row,i) => row.trace === trace && row.sequence === i + 1));
  for (const role of ['ingress','authority','evaluation']) {
    const rows = spans.filter(row => row.role === role);
    assert.ok(rows.some(row => ['allow','recovered'].includes(row.outcome)));
    assert.ok(rows.some(row => ['rollback','unavailable'].includes(row.outcome)));
  }
  console.log(safe);
  await verifySettlement(base);
}

async function verifySettlement(base) {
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
    callerAborted: true, incomingObserved: observed.aborted, identical: replay.status, conflict: conflict.status }));
  return observed.aborted === true;
}
