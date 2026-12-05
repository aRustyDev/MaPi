import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { generateKeyPairSync, randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { verifyReceiptLifecycle } from '../src/workers/keto-admin/receipt-cases.mjs';

async function port() {
  const socket = createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const number = socket.address().port;
  await new Promise(done => socket.close(done));
  return number;
}

async function readJSON(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

const admin = 'src/workers/keto-admin';
const manifest = await readJSON('worker/generated/phase1-owner-manifest.json');
assert.ok(manifest.tags.includes('mapi_admin_owner') && manifest.tags.includes('mapi_keto_split'),
  'Build the split Admin owner first');

const run = randomUUID().replaceAll('-', '');
const operatorToken = randomBytes(32).toString('hex');
const ownerToken = randomBytes(32).toString('hex');
const directory = await mkdtemp(resolve(tmpdir(), 'mapi-b3-receipt-'));
const envFile = resolve(directory, 'owner.env');
const origin = `http://127.0.0.1:${await port()}`;
const inspector = await port();
const { privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});
const masterKey = Buffer.from(JSON.stringify({ id: 'b3-receipt-local', pem: privateKey })).toString('base64');
await writeFile(envFile, `MAPI_MASTER_KEY=${masterKey}\n`, { mode: 0o600 });

const ownerConfig = await readJSON(`${admin}/wrangler.receipt-owner.jsonc`);
ownerConfig.name = 'mapi-b3-receipt-local';
ownerConfig.main = resolve('scripts/admin-receipt-lifecycle-test-worker.mjs');
const controlConfig = await readJSON(`${admin}/wrangler.receipt-control.jsonc`);
controlConfig.name = 'mapi-b3-receipt-control-local';
controlConfig.main = resolve(admin, 'receipt-control.mjs');
for (const binding of controlConfig.durable_objects.bindings) binding.script_name = ownerConfig.name;
const evaluatorConfig = await readJSON('scripts/admin-grant-receipts-evaluator-test.wrangler.jsonc');
const evaluatorPath = resolve('scripts/admin-grant-receipts-evaluator-test.wrangler.jsonc');
ownerConfig.services = [
  { binding: 'MAPI_KETO_EVALUATOR', service: evaluatorConfig.name },
  { binding: 'RECEIPT_CONTROL', service: controlConfig.name },
];

let worker;
async function start(scope = {}) {
  const ownerPath = resolve(directory, 'owner.json');
  const controlPath = resolve(directory, 'control.json');
  await writeFile(ownerPath, JSON.stringify({
    ...ownerConfig, vars: { ...ownerConfig.vars, ...scope, MAPI_LOCAL_TEST: '1',
      MAPI_B3_OWNER_TOKEN: ownerToken, MAPI_B3_ROLLBACK_ENABLED: '1' },
  }), { mode: 0o600 });
  await writeFile(controlPath, JSON.stringify({
    ...controlConfig, vars: { ...controlConfig.vars, ...scope,
      MAPI_B3_OWNER_TOKEN: ownerToken, MAPI_B3_OPERATOR_TOKEN: operatorToken },
  }), { mode: 0o600 });
  worker = spawn(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'dev', '--local',
    '--config', ownerPath, '--config', controlPath, '--config', evaluatorPath,
    '--env-file', envFile, '--ip', '127.0.0.1', '--port', new URL(origin).port,
    '--inspector-port', String(inspector), '--persist-to', resolve(directory, 'state'),
  ], { stdio: 'ignore', env: { ...process.env, WRANGLER_SEND_METRICS: 'false',
    WRANGLER_LOG_PATH: resolve(directory, 'wrangler.log') } });
  for (let attempt = 0; attempt < 150; attempt++) {
    if (worker.exitCode !== null) throw Error('Local receipt fixture exited before readiness');
    try {
      if ((await fetch(origin + '/ready', { signal: AbortSignal.timeout(500) })).status === 204) return;
    } catch {}
    await delay(200);
  }
  throw Error('Local receipt fixture not ready');
}

async function stop() {
  if (!worker || worker.exitCode !== null || worker.signalCode !== null) return;
  const exited = once(worker, 'exit');
  worker.kill('SIGTERM');
  await exited;
}

function control(body, token = operatorToken) {
  return fetch(origin + '/receipt-lifecycle', {
    method: 'POST', body: JSON.stringify(body), headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10_000),
  });
}

try {
  await start();
  assert.equal((await control({ action: 'observe', scenario: 'primary' })).status, 404, 'fixture disabled by default');
  const setup = await fetch(origin + '/setup', {
    method: 'POST', body: JSON.stringify({ run }), signal: AbortSignal.timeout(30_000),
  });
  assert.equal(setup.status, 200, 'synthetic provisioning and login');
  const fixture = await setup.json();
  await stop();
  // Apply the exact scope on both local service configs over the same state.
  // The later isolate replacement is requested separately via the fixture RPC.
  await start({
    MAPI_B3_RECEIPT_LIFECYCLE: '1', MAPI_B3_ORIGIN: fixture.origin,
    MAPI_B3_PROJECT: fixture.projectId, MAPI_B3_ACTOR: fixture.actor, MAPI_B3_TARGET: fixture.target,
  });

  assert.equal((await control({ action: 'observe', scenario: 'primary' }, '0'.repeat(64))).status, 404, 'wrong operator token');
  assert.equal((await control({ action: 'observe', scenario: 'primary', projectId: fixture.projectId })).status, 400, 'body cannot override scope');
  assert.equal((await control({ action: 'observe', scenario: 'arbitrary' })).status, 400, 'unknown scenario');
  assert.equal((await control({ action: 'arm-delete', grantId: 'asgn_b3_fixture_actor' })).status, 503, 'fault cannot target bootstrap actor');
  assert.equal((await fetch(origin + '/check-owner-guard', {
    method: 'POST', signal: AbortSignal.timeout(10_000),
  })).status, 204, 'owner independently authenticates and matches scope');
  console.log(JSON.stringify({ label: 'fixture admission and rollback target guard', verdict: 'passed' }));

  function mutate(key, { grantId, ...body }) {
    const path = grantId ? `/grants/${encodeURIComponent(grantId)}` : '/grants';
    return fetch(`${origin}/${run}/api/v1${path}?project_id=${encodeURIComponent(fixture.projectId)}`, {
      method: grantId ? 'DELETE' : 'POST',
      headers: { origin: fixture.origin, cookie: fixture.cookie, 'x-zitadel-csrf': fixture.csrf,
        'content-type': 'application/json', 'idempotency-key': key },
      body: grantId ? undefined : JSON.stringify({ relation: 'admin', ...body }),
      signal: AbortSignal.timeout(15_000),
    });
  }
  await verifyReceiptLifecycle({
    run, target: fixture.target, alternate: fixture.alternate, identifier: fixture.targetEmail, mutate, control,
    checkpoint: row => console.log(JSON.stringify(row)),
  });
} finally {
  await stop();
  await rm(directory, { recursive: true, force: true });
}
