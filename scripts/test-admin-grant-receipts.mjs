import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

async function port() {
  const socket = createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const number = socket.address().port;
  await new Promise(done => socket.close(done));
  return number;
}

const split = process.argv[2] === '--split';
const manifest = JSON.parse(await readFile('worker/generated/phase1-owner-manifest.json', 'utf8'));
assert.ok(manifest.tags.includes('mapi_admin_owner'), 'Build the phase1 owner with MAPI_ADMIN_OWNER_ENABLED=1');
assert.equal(manifest.tags.includes('mapi_keto_owner'), split, 'Use --split only with the split Keto owner artifact');
const directory = await mkdtemp(resolve(tmpdir(), 'mapi-grant-receipts-'));
const variables = resolve(directory, 'owner.env');
const listen = await port();
const inspector = await port();
const origin = `http://127.0.0.1:${listen}`;
const { privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});
const master = Buffer.from(JSON.stringify({ id: 'grant-receipts-test', pem: privateKey })).toString('base64');
await writeFile(variables, `MAPI_MASTER_KEY=${master}\n`, { mode: 0o600 });

const ownerConfig = resolve('scripts/admin-grant-receipts-test.wrangler.jsonc');
const configs = ['--config', ownerConfig];
if (split) {
  const config = JSON.parse(await readFile(ownerConfig, 'utf8'));
  config.main = resolve('scripts/admin-grant-receipts-test-worker.mjs');
  config.services = [{ binding: 'MAPI_KETO_EVALUATOR', service: 'mapi-admin-grant-receipts-test-evaluator' }];
  const path = resolve(directory, 'owner.json');
  await writeFile(path, JSON.stringify(config));
  configs.splice(1, 1, path);
  configs.push('--config', resolve('scripts/admin-grant-receipts-evaluator-test.wrangler.jsonc'));
}

let owner;
let diagnostics = '';
async function start() {
  owner = spawn(process.execPath, [
    resolve('node_modules/wrangler/bin/wrangler.js'), 'dev', '--local',
    ...configs, '--env-file', variables,
    '--ip', '127.0.0.1', '--port', String(listen), '--inspector-port', String(inspector),
    '--persist-to', resolve(directory, 'state'),
  ], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, WRANGLER_LOG_PATH: resolve(directory, 'owner.log'), WRANGLER_SEND_METRICS: 'false' },
  });
  for (const stream of [owner.stdout, owner.stderr]) stream.on('data', bytes => { diagnostics = (diagnostics + bytes).slice(-8000); });
  for (let attempt = 0; attempt < 150; attempt++) {
    if (owner.exitCode !== null) throw Error('local owner exited');
    try {
      if ((await fetch(`${origin}/ready`, { signal: AbortSignal.timeout(1000) })).status === 204) return;
    } catch {}
    await delay(200);
  }
  throw Error('local owner did not start');
}

async function stop() {
  if (!owner || owner.exitCode !== null || owner.signalCode !== null) return;
  const stopped = once(owner, 'exit');
  owner.kill('SIGTERM');
  await stopped;
}

async function post(path, data) {
  const response = await fetch(`${origin}${path}`, {
    method: 'POST', ...(data ? { body: JSON.stringify(data) } : {}), signal: AbortSignal.timeout(120_000),
  });
  const result = await response.json();
  assert.equal(response.status, 200, result.error);
  if (path === '/churn/cycle') {
    const { spans } = result;
    delete result.spans; // timings vary across restarts, durable receipts must not
    const expected = [
      ...(data.retryId ? [['delegate',404]] : []), ['create',201],
      ...(data.retryId ? [['delegate',404]] : []), ['revoke',204],
      ...(data.cycle >= 99 ? [['replay',204]] : []), ['delegate',404],
    ];
    assert.deepEqual(spans.map(s => [s.step, s.status]), expected);
    const trace = crypto.randomUUID();
    for (const [i, span] of spans.entries()) {
      const { step, status, elapsedMs } = span;
      assert.deepEqual(span, { step, status, elapsedMs });
      assert.ok(Number.isFinite(elapsedMs) && elapsedMs >= 0);
      console.log(JSON.stringify({ event: 'keto.local.grant', trace, sequence: i + 1,
        step, status, elapsedMs, retried: Boolean(data.retryId) }));
    }
  }
  return result;
}

async function verifyChurn() {
  assert.ok(split, 'The churn diagnostic requires the split owner');
  const churn = await post('/churn/start');
  let previous;
  for (let cycle = 1; cycle <= 100; cycle++) {
    const { id, ...result } = await post('/churn/cycle', { ...churn, cycle });
    if (cycle >= 98) console.log(JSON.stringify(result));
    // Keep the same persistent owner state and caller across the boundary.
    if (cycle === 99) {
      await stop();
      await start();
      assert.ok(id, 'missing pre-restart grant');
      const { id: retried, ...after } = await post('/churn/cycle', { ...churn, cycle, retryId: id });
      assert.ok(retried === id, 'restart replaced the grant');
      assert.deepEqual(after, result);
      console.log(JSON.stringify({ restart: cycle, sameGrant: true, ...after }));
      previous = { id, result };
    }
    if (cycle === 100) {
      // A later revoke must not evict, alias or reopen the earlier grant.
      assert.notEqual(id, previous.id);
      await stop();
      await start();
      for (const receipt of [previous, { id, result }, previous]) {
        const { id: observed, ...replay } = await post('/churn/cycle', {
          ...churn, cycle: receipt.result.cycle, retryId: receipt.id,
        });
        assert.equal(observed, receipt.id);
        assert.deepEqual(replay, receipt.result);
      }
      console.log(JSON.stringify({ restart: cycle, replayed: [99, 100, 99], distinctGrants: true, fresh: 404 }));
    }
  }
}

async function verifyReceipts() {
  const fixture = await post('/run');
  const deleteFixture = await post('/run-delete');
  await stop();
  await start();
  const afterRestart = await post('/replay', fixture);
  assert.equal(afterRestart.responseEquivalent, true);
  const deleteReplays = await post('/replay-delete', deleteFixture);
  assert.equal(deleteReplays.committingGenerationVerified, true);
  console.log(JSON.stringify({ profile: split ? 'split' : 'native', create: [...fixture.cases, afterRestart],
    delete: [...deleteFixture.cases, ...deleteReplays.cases], distinctActions: deleteReplays.distinctActions }));
  console.log('Create and delete receipt replay, scoping, audit and receipt rollback, and owner restart passed.');
}

try {
  await start();
  if (process.argv.includes('--churn')) await verifyChurn();
  else await verifyReceipts();
} catch (error) {
  console.error(diagnostics);
  throw error;
} finally {
  await stop();
  await rm(directory, { recursive: true, force: true });
}
