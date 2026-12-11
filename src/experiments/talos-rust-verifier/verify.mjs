import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { access, mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const server = createServer().listen(0, '127.0.0.1');
await once(server, 'listening');
const port = server.address().port;
await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
const state = await mkdtemp(join(tmpdir(), 'talos-rust-verifier-'));
const url = `http://127.0.0.1:${port}`;
const projectA = 'project-a';
const projectB = 'project-b';
const headers = { 'Authorization': 'Bearer talos-local-only', 'Content-Type': 'application/json' };
const issued = '/v2alpha1/admin/issuedApiKeys';
const deny = { decision: 'deny' };
const unavailable = { decision: 'unavailable' };
const cases = [];
let child;
let comparison;

async function call(op, input, object = projectA, principal) {
  const response = await fetch(url, {
    method: 'POST', headers, body: JSON.stringify({ op, input, object, principal }),
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error(`Synthetic ${op} failed with HTTP ${response.status}`);
  return await response.json();
}

async function stop() {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, 'exit');
  child.kill('SIGTERM');
  await exited;
}

async function start() {
  child = spawn('node_modules/.bin/wrangler', [
    'dev', '--local', '--config', 'src/experiments/talos-rust-verifier/wrangler.jsonc',
    '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', '0', '--persist-to', state,
  ], {
    stdio: ['ignore', 'ignore', 'inherit'],
    env: { ...process.env, XDG_CONFIG_HOME: state, WRANGLER_SEND_METRICS: 'false' },
  });
  for (let attempt = 0; attempt < 120; attempt++) {
    try { await call('snapshot'); return; } catch {
      if (child.exitCode !== null || child.signalCode !== null) break;
      await delay(100);
    }
  }
  throw new Error('Loopback workerd did not start');
}

function authorityRequest(path, fields, project = projectA) {
  return { project, method: 'POST', url: path, body: Buffer.from(JSON.stringify(fields)).toString('base64') };
}

async function createKey(name, project = projectA, extra = {}) {
  const request = authorityRequest(issued, {
    name, actor_id: 'synthetic-actor', scopes: ['project:read', 'project:inspect'],
    ttl: '3600s', request_id: randomUUID(), ...extra,
  }, project);
  const response = await call('issue', request, project);
  assert.equal(response.status, 201, 'key issue');
  const payload = JSON.parse(Buffer.from(response.body, 'base64'));
  assert.ok(payload.secret, 'first issuance returns a secret');
  return { keyId: payload.issued_api_key.key_id, credential: payload.secret, request };
}

async function paired(label, input, expected, object = projectA) {
  const before = await call('snapshot', undefined, object);
  const go = await call('verify-go', input, object);
  const rust = await call('verify-rust', input, object);
  assert.deepEqual(rust, go, label);
  if (typeof expected === 'function') expected(rust);
  else assert.deepEqual(rust, expected, label);
  assert.equal(await call('snapshot', undefined, object), before, `${label} is read-only`);
  cases.push({ label, decision: rust.decision });
  return rust;
}

function allowFor(key, project = projectA) {
  return actual => {
    assert.equal(typeof actual.generation, 'string');
    assert.ok(actual.generation);
    assert.deepEqual(actual, {
      decision: 'allow', project, keyId: key.keyId, actorId: 'synthetic-actor',
      scopes: ['project:read', 'project:inspect'], generation: actual.generation,
    });
  };
}

const proof = (key, project = projectA) => ({ project, credential: key.credential });

function processTreeUsage(rootPid) {
  const rows = execFileSync('ps', ['-axo', 'pid=,ppid=,rss=,time='], { encoding: 'utf8' })
    .trim().split('\n').map(line => line.trim().split(/\s+/));
  const included = new Set([rootPid]);
  let previous;
  do {
    previous = included.size;
    for (const [pid, parent] of rows) if (included.has(Number(parent))) included.add(Number(pid));
  } while (previous !== included.size);
  let rssBytes = 0;
  let cpuSeconds = 0;
  for (const [pid, , rss, cpu] of rows) {
    if (!included.has(Number(pid))) continue;
    rssBytes += Number(rss) * 1024;
    cpuSeconds += cpu.split(':').reduce((seconds, part) => seconds * 60 + Number(part), 0);
  }
  return { rssBytes, cpuSeconds };
}

function summarize(samples) {
  samples.sort((a, b) => a - b);
  const percentile = p => samples[Math.ceil(samples.length * p) - 1] ?? null;
  return { p50Ms: percentile(.5), p95Ms: percentile(.95), p99Ms: percentile(.99) };
}

async function measure(arm, key) {
  await stop();
  await start();
  const begin = processTreeUsage(child.pid);
  const baseline = await call('linear-memory', {});
  assert.deepEqual(baseline, { go: 0, rust: 0 }, 'first-use trial must start with no reactor');
  const check = allowFor(key);
  const op = `verify-${arm}`;
  const coldStart = performance.now();
  const first = await call(op, proof(key));
  const coldMs = performance.now() - coldStart;
  check(first);
  const samples = [];
  const concurrency = 4;
  const scheduled = 96;
  let completed = 0;
  let failures = 0;
  let timeouts = 0;
  const resources = [];
  let elapsedMs = 0;
  for (let batch = 0; batch < scheduled; batch += concurrency) {
    const batchStart = performance.now();
    await Promise.all(Array.from({ length: concurrency }, async () => {
      const started = performance.now();
      try {
        check(await call(op, proof(key)));
        samples.push(performance.now() - started);
        completed++;
      } catch (error) {
        if (error.name === 'TimeoutError') timeouts++;
        else failures++;
      }
    }));
    elapsedMs += performance.now() - batchStart;
    if (batch % 16 === 12) resources.push(processTreeUsage(child.pid));
  }
  const after = processTreeUsage(child.pid);
  const linearBytes = await call('linear-memory', {});
  return {
    arm, coldMs, coldCompleted: 1,
    warm: { scheduled, completed, failures, timeouts, concurrency, elapsedMs, ...summarize(samples) },
    workerCpuSeconds: after.cpuSeconds - begin.cpuSeconds,
    sampledPeakProcessTreeRssBytes: Math.max(begin.rssBytes, after.rssBytes, ...resources.map(x => x.rssBytes)),
    linearBytes,
  };
}

try {
  await start();
  assert.equal((await fetch(url, { method: 'POST', body: '{}' })).status, 404);
  await paired('cold malformed key', { project: projectA, credential: 'invalid' }, deny);
  const first = await createKey('initial');
  await paired('cold other project storage error', proof(first, projectB), unavailable, projectB);
  const neighbor = await createKey('neighbor', projectB);
  await paired('neighbor key in own project', proof(neighbor, projectB), allowFor(neighbor, projectB), projectB);
  await paired('project mismatch', proof(first, projectB), deny);
  await paired('foreign key on warm scope', proof(first, projectB), deny, projectB);
  await paired('outside credential family', { project: projectA, credential: 'eyJabc.def.ghi' }, deny);
  const changedChecksum = first.credential.slice(0, -1) + (first.credential.endsWith('1') ? '2' : '1');
  await paired('changed authentication proof', { project: projectA, credential: changedChecksum }, deny);

  const initialClaim = await paired('issued key with scopes', proof(first), allowFor(first));
  const { project, keyId, generation } = initialClaim;
  assert.deepEqual(await call('check-generation', { project, keyId, generation }), { decision: 'allow' });
  assert.deepEqual(await call('check-generation', { project, keyId, generation: 'stale' }), deny);
  const issueReplay = await call('issue', first.request);
  assert.equal(issueReplay.status, 201);
  const replayPayload = JSON.parse(Buffer.from(issueReplay.body, 'base64'));
  assert.equal(replayPayload.issued_api_key.key_id, first.keyId);
  assert.ok(!replayPayload.secret);
  assert.equal((await call('issue', first.request, projectA, 'principal-b')).status, 409);
  const changedIssuePayload = JSON.parse(Buffer.from(first.request.body, 'base64'));
  changedIssuePayload.name = 'changed';
  assert.equal((await call('issue', authorityRequest(issued, changedIssuePayload))).status, 409);

  const expired = await createKey('expired');
  await call('set', { keyId: expired.keyId, field: 'expired' });
  await paired('expired persisted row', proof(expired), deny);
  const invalidScopes = await createKey('corrupt-scopes');
  await call('set', { keyId: invalidScopes.keyId, field: 'scopes' });
  await paired('invalid persisted scopes', proof(invalidScopes), unavailable);
  const missingActor = await createKey('missing-actor');
  await call('set', { keyId: missingActor.keyId, field: 'actor' });
  await paired('actor is required', proof(missingActor), deny);
  const badGeneration = await createKey('invalid-generation');
  await call('set', { keyId: badGeneration.keyId, field: 'generation' });
  await paired('invalid persisted generation', proof(badGeneration), unavailable);
  const ipBound = await createKey('restricted-ip', projectA, { ip_restriction: { allowed_cidrs: ['192.0.2.0/24'] } });
  await paired('IP restricted key without private client address', proof(ipBound), deny);

  await call('fault', true);
  await paired('issued-key read fault', proof(first), unavailable);
  await call('fault', false);
  await paired('after read-fault recovery', proof(first), allowFor(first));

  const rotateRequest = authorityRequest(`${issued}/${first.keyId}:rotate`, {});
  const rotated = await call('rotate', rotateRequest);
  assert.equal(rotated.status, 201);
  const rotationPayload = JSON.parse(Buffer.from(rotated.body, 'base64'));
  const successor = { keyId: rotationPayload.issued_api_key.key_id, credential: rotationPayload.secret };
  assert.ok(successor.credential);
  assert.equal((await call('rotate', rotateRequest)).status, 409);
  const receiptInput = { project: projectA, keyId: first.keyId };
  const receipt = { predecessor: first.keyId, successor: successor.keyId };
  assert.deepEqual(await call('rotation-receipt', receiptInput, projectA, 'principal-b'), null);
  assert.deepEqual(await call('rotation-receipt', receiptInput, projectB), null);
  assert.deepEqual(await call('rotation-receipt', receiptInput), receipt);
  assert.deepEqual(await call('check-generation', { project, keyId, generation }), deny);
  await paired('rotated predecessor', proof(first), deny);
  await paired('rotation successor', proof(successor), allowFor(successor));
  assert.equal((await call('revoke', authorityRequest(`${issued}/${successor.keyId}:revoke`, {}))).status, 204);
  await paired('revoked successor', proof(successor), deny);

  const beforeRestart = await call('snapshot');
  await stop();
  await start();
  assert.equal(await call('snapshot'), beforeRestart);
  assert.deepEqual(await call('rotation-receipt', receiptInput), receipt);
  await paired('revoked successor after restart', proof(successor), deny);
  await paired('neighbor still allowed after restart', proof(neighbor, projectB), allowFor(neighbor, projectB), projectB);
  const retireNeighbor = authorityRequest(`${issued}/${neighbor.keyId}:revoke`, {}, projectB);
  assert.equal((await call('revoke', retireNeighbor, projectB)).status, 204);
  await paired('retired neighbor', proof(neighbor, projectB), deny, projectB);
  if (process.argv.includes('--bench')) {
    const key = await createKey('timing');
    const trialOrder = [['go', 'rust'], ['rust', 'go'], ['go', 'rust']];
    comparison = [];
    for (const order of trialOrder) {
      const sameStorage = [];
      for (const arm of order) sameStorage.push(await measure(arm, key));
      comparison.push(sameStorage);
    }
    // Explicitly retire the measurement key before deleting the state.
    const retire = authorityRequest(`${issued}/${key.keyId}:revoke`, {});
    assert.equal((await call('revoke', retire)).status, 204);
    await paired('retired timing key', proof(key), deny);
  }
} finally {
  await stop();
  await rm(state, { recursive: true, force: true });
  await assert.rejects(access(state), { code: 'ENOENT' });
  await assert.rejects(fetch(url, { signal: AbortSignal.timeout(1_000) }));
}

console.log(JSON.stringify({ cases, issueReplayRedacted: true, rotationReceiptScoped: true, restarted: true, fixtureRetired: true, comparison }));
