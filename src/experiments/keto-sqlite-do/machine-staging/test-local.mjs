import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
const dir = dirname(fileURLToPath(import.meta.url)), root = resolve(dir, '../../../..');
const state = mkdtempSync(resolve(tmpdir(), 'keto-machine-private-'));
async function port() { const server = createServer().listen(0, '127.0.0.1'); await once(server, 'listening'); const p = server.address().port; await new Promise((done, reject) => server.close(error => error ? reject(error) : done())); return p; }
const rows = [{ tenantId: 'tenant-a', projectId: 'proj_a', principalId: 'alice' }, { tenantId: 'tenant-b', projectId: 'proj_a', principalId: 'alice' }, { tenantId: 'tenant-a', projectId: 'proj_b', principalId: 'alice' }];
const input = row => ({ ...row, action: 'project.read', resourceType: 'project', resourceId: row.projectId });
let child, childClosed, logs = '';
try {
  const config = resolve(state, 'wrangler.json'), envFile = resolve(state, 'empty.env');
  writeFileSync(envFile, '');
  const workerConfig = { name: 'keto-machine-private-test', main: resolve(dir, 'test-worker.js'), compatibility_date: '2026-11-18', workers_dev: false, services: [{ binding: 'PERMISSION', service: 'keto-machine-private-test', entrypoint: 'MachinePermission' }, { binding: 'CONTROL', service: 'keto-machine-private-test', entrypoint: 'FixtureControl' }], durable_objects: { bindings: [{ name: 'GRAPH', class_name: 'TestGraph' }] }, migrations: [{ tag: 'v1', new_sqlite_classes: ['TestGraph'] }] };
  writeFileSync(config, JSON.stringify(workerConfig));
  const p = await port(), inspector = await port(), base = `http://127.0.0.1:${p}`;
  const start = async () => {
    child = spawn(process.execPath, [resolve(root, 'node_modules/wrangler/bin/wrangler.js'), 'dev', '--local', '--config', config, '--env-file', envFile, '--ip', '127.0.0.1', '--port', String(p), '--inspector-port', String(inspector), '--persist-to', resolve(state, 'storage')], { env: { ...process.env, WRANGLER_LOG_PATH: resolve(state, 'wrangler.log'), WRANGLER_SEND_METRICS: 'false' }, stdio: ['ignore', 'pipe', 'pipe'] });
    childClosed = once(child, 'close');
    child.stdout.on('data', x => { logs += x; }); child.stderr.on('data', x => { logs += x; });
    for (let i = 0; i < 200; i++) { if (child.exitCode !== null) throw Error(logs); try { if ((await fetch(`${base}/health`)).ok) return; } catch {} await delay(100); }
    throw Error(logs);
  };
  const stop = async () => { if (child && child.exitCode === null && child.signalCode === null) child.kill('SIGTERM'); if (childClosed) await childClosed; };
  const events = () => [...logs.matchAll(/\{\"event\":\"mapi\.keto\.reactor\"[^}]*\}/g)].map(match => JSON.parse(match[0]));
  const call = async (path, body) => { const response = await fetch(`${base}/${path}`, { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(20000) }); assert.equal(response.status, 200); return response.json(); };
  const logFence = async label => {
    assert.equal(await call('log-fence', { ...rows[0], label }), 'ok');
    const marker = label === 'before' ? 'MAPI_KETO_TEST_FENCE_BEFORE' : 'MAPI_KETO_TEST_FENCE_AFTER';
    for (let i = 0; i < 40 && !logs.includes(marker); i++) await delay(50);
    assert.ok(logs.includes(marker), 'same-object log fence was not observed');
  };
  await start();
  const fresh = await call('snapshot', rows[0]);
  assert.equal(await call('check', input(rows[0])), 'unavailable');
  assert.equal(await call('grant', { index: 0, grant: true }), 'unavailable');
  assert.deepEqual(await call('snapshot', rows[0]), fresh);
  await stop();
  workerConfig.vars = { MAPI_KETO_FIXTURES: JSON.stringify(rows) };
  writeFileSync(config, JSON.stringify(workerConfig));
  await start();
  assert.equal(await call('check', input(rows[0])), 'deny');
  assert.deepEqual(await call('snapshot', rows[0]), fresh);
  assert.equal(await call('grant', { index: -1, grant: true }), 'unavailable');
  assert.equal(await call('grant', { index: 0, grant: true }), 'ok');
  assert.equal(await call('check', input(rows[0])), 'allow');
  await stop();
  assert.deepEqual(events(), [], 'diagnostics must be disabled by default');
  workerConfig.vars.MAPI_KETO_LIFECYCLE_DIAGNOSTICS = '1';
  const invalidPolicy = resolve(state, 'invalid-policy.js');
  writeFileSync(invalidPolicy, "export default 'class File { invalid !!!';\n");
  workerConfig.alias = { './policy.js': invalidPolicy };
  writeFileSync(config, JSON.stringify(workerConfig));
  await start();
  const beforeInvalid = await call('snapshot', rows[0]);
  assert.equal(await call('check', input(rows[0])), 'unavailable');
  assert.equal(await call('check', input(rows[0])), 'unavailable');
  assert.deepEqual(await call('snapshot', rows[0]), beforeInvalid);
  await stop();
  assert.deepEqual(events().map(({phase, reason}) => [phase, reason]), [
    ['start', 'initial'], ['failed', 'initial'], ['start', 'retry'], ['failed', 'retry'],
  ]);
  logs = '';
  delete workerConfig.alias;
  writeFileSync(config, JSON.stringify(workerConfig));
  await start();
  assert.equal(await call('check', input(rows[0])), 'allow');
  const warmSnapshot = await call('snapshot', rows[0]);
  const boundary = {}; const durations = [];
  // The initial allow above is check 1; finish check 256 without recycling.
  for (let i=0; i<255; i++) {
    const started = performance.now();
    assert.equal(await call('check', input(rows[0])), 'allow');
    const elapsed = performance.now()-started; if (i >= 5 && i < 250) durations.push(elapsed); if (i>=253) boundary[i+2] = elapsed;
  }
  assert.deepEqual(await call('snapshot', rows[0]), warmSnapshot);
  await logFence('before');
  assert.equal(events().filter(event => event.phase === 'ready' && event.reason === 'initial').length, 1);
  assert.equal(events().filter(event => event.reason === 'quota').length, 0);
  // Revoke after the last permitted warm read. The very next read must both
  // replace the reactor and deny on fresh SQLite state.
  assert.equal(await call('grant', { index: 0, grant: false }), 'ok');
  const afterRevoke = await call('snapshot', rows[0]);
  let started = performance.now();
  assert.equal(await call('check', input(rows[0])), 'deny');
  boundary[257] = performance.now() - started;
  assert.deepEqual(await call('snapshot', rows[0]), afterRevoke);
  await logFence('after');
  assert.equal(events().filter(event => event.phase === 'start' && event.reason === 'quota').length, 1);
  assert.equal(events().filter(event => event.phase === 'ready' && event.reason === 'quota').length, 1);
  assert.equal(await call('grant', { index: 0, grant: true }), 'ok');
  const afterRegrant = await call('snapshot', rows[0]);
  started = performance.now();
  assert.equal(await call('check', input(rows[0])), 'allow');
  boundary[258] = performance.now() - started;
  for (let i = 0; i < 3; i++) assert.equal(await call('check', input(rows[0])), 'allow');
  assert.deepEqual(await call('snapshot', rows[0]), afterRegrant);
  durations.sort((a,b)=>a-b); console.log('Warm check duration ms:', JSON.stringify({n:durations.length,p50:durations[Math.ceil(durations.length*.5)-1],p95:durations[Math.ceil(durations.length*.95)-1],boundary}));
  assert.equal(await call('poison', rows[0]), 'ok');
  const poisoned = await call('snapshot', rows[0]);
  assert.equal(await call('check', input(rows[0])), 'unavailable');
  assert.deepEqual(await call('snapshot', rows[0]), poisoned, 'failed check must not write');
  assert.equal(await call('repair', rows[0]), 'ok');
  assert.equal(await call('check', input(rows[0])), 'allow');
  assert.equal(await call('check', { ...input(rows[0]), principalId: 'bob' }), 'deny');
  assert.equal(await call('check', input(rows[1])), 'deny');
  assert.equal(await call('check', input(rows[2])), 'deny');
  assert.equal(await call('check', { ...input(rows[0]), tenantId: 'foreign' }), 'unavailable');
  assert.equal(await call('grant', { index: 0, grant: false }), 'ok');
  assert.equal(await call('check', input(rows[0])), 'deny');
  await stop(); await start();
  assert.equal(await call('check', input(rows[0])), 'deny');
  assert.equal(await call('grant', { index: 0, grant: true }), 'ok');
  assert.equal(await call('check', input(rows[0])), 'allow');
  await stop();
  const recorded = events();
  const phases = recorded.map(({phase, reason}) => [phase, reason]);
  assert.deepEqual(phases.slice(0, 6), [
    ['start', 'initial'], ['ready', 'initial'], ['start', 'quota'], ['ready', 'quota'],
    ['start', 'retry'], ['ready', 'retry'],
  ]);
  for (const event of recorded) {
    assert.deepEqual(Object.keys(event).sort(), event.phase === 'ready' ? ['event', 'linearMemoryBytes', 'phase', 'reason'] : ['event', 'phase', 'reason']);
    if (event.phase === 'ready') assert.ok(Number.isSafeInteger(event.linearMemoryBytes) && event.linearMemoryBytes >= 0);
    assert.doesNotMatch(JSON.stringify(event), /tenant-a|proj_a|alice|invalid-json/);
  }
  console.log('Private named bindings, scoped OPL, revoke and restart passed locally.');
} finally {
  if (child && child.exitCode === null && child.signalCode === null) child.kill('SIGTERM');
  if (childClosed) await childClosed;
  rmSync(state, { recursive: true, force: true });
}
