import assert from 'node:assert/strict';
import { readFile, unlink } from 'node:fs/promises';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';

const [root] = process.argv.slice(2);
assert(root, 'usage: node scripts/test-hosted-hydra-races.mjs <private fixture directory>');
const exec = promisify(execFile);
const gate = JSON.parse(await readFile(`${root}/race-gate/secrets.json`, 'utf8')).GATE_SECRET;
const secret = (await readFile(`${root}/client-secret`, 'utf8')).trim();
const auth = 'Basic ' + Buffer.from(`mapi-hydra-132-rp:${secret}`).toString('base64');
const gateURL = process.env.MAPI_HYDRA_RACE_GATE ?? 'https://mapi-hydra-132-race-gate.woven-4d9.workers.dev';
assert(new URL(gateURL).protocol === 'https:', 'test gate must use HTTPS');
const fixtureFile = `${root}/race-fixture.json`;
let fixture;
const selected = process.env.MAPI_HYDRA_RACE_CASE;
assert(!selected || ['rollback', 'after-commit', 'cancellation', 'concurrent'].includes(selected), 'unknown race case');
async function inspect(input) {
  return new Promise((resolve, reject) => {
    const child = spawn(`${root}/inspect-race`, [`${root}/credentials.json`], { stdio: ['pipe', 'pipe', 'ignore'] });
    let result = ''; child.stdout.on('data', data => result += data);
    child.on('error', reject); child.on('close', code => code === 0 ? resolve(JSON.parse(result)) : reject(new Error('scoped database observation failed')));
    child.stdin.end(JSON.stringify(input));
  });
}
async function prepare(name) {
  await exec(process.execPath, ['scripts/test-hosted-hydra.mjs', root, '--prepare-race'], { timeout: 120000 });
  const data = JSON.parse(await readFile(fixtureFile, 'utf8'));
  const found = await inspect({ Refresh: data.refresh });
  assert.equal(found.ProjectID, data.projectId); assert.equal(found.UserID, data.userId); assert.equal(found.Issuer, data.issuer);
  const identity = { projectId: found.ProjectID, userId: found.UserID, sessionId: found.SessionID, issuer: found.Issuer };
  console.log(name + ': prepared verified hosted grant');
  return { ...data, identity, grant: found.Grant };
}
async function control(operation, phase, state) {
  const r = await fetch(gateURL, { method: 'POST', headers: { authorization: 'Bearer ' + gate, 'content-type': 'application/json' }, body: JSON.stringify({ identity: fixture.identity, operation, phase, state }), signal: AbortSignal.timeout(10000) });
  assert.equal(r.status, 200, `private ${operation}`); return r.json();
}
async function observe() { return inspect({ Grant: fixture.grant }); }
async function refresh(signal) {
  const r = await fetch(`${fixture.issuer}/oauth2/token`, { method: 'POST', headers: { authorization: auth }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: fixture.refresh }), signal });
  const body = await r.json().catch(() => ({})); return { status: r.status, body };
}
async function logout() {
  const origin = new URL(fixture.issuer).origin;
  const r = await fetch(`${origin}/__nextgen/api/v1/sessions/me?project_id=${encodeURIComponent(fixture.projectId)}`, { method: 'DELETE', headers: { origin, cookie: fixture.cookie, 'x-zitadel-csrf': fixture.csrf }, signal: AbortSignal.timeout(15000) });
  assert.equal(r.status, 204, 'authoritative SDK logout');
}
async function until(label, sample, pred, timeout = 18000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) { const value = await sample(); if (pred(value)) return value; await new Promise(resolve => setTimeout(resolve, 120)); }
  throw new Error(label + ' timed out');
}
async function reached(phase, pending) {
  await Promise.race([until(phase, () => control('barrier', phase, 'read'), value => value === 'arrived', 7000), pending.then(r => { throw new Error(`refresh ended before ${phase}: HTTP ${r.status}`); })]);
}
function denied(response) {
  assert(response.status >= 400, 'token request must be denied');
  for (const key of ['access_token', 'refresh_token', 'id_token']) assert(!(key in response.body), 'denied response leaked token');
}
async function cleanup() {
  const evidence = await until('durable cleanup', () => control('evidence'), value => value.cleanup === 'complete', 30000);
  assert(evidence.attempts.every(attempt => attempt.released === 0 || attempt.outcome === 'committed'));
  const counts = await observe(); assert.equal(counts.access, 0, 'grant access cleanup'); assert.equal(counts.refresh, 0, 'grant refresh cleanup');
  return { evidence, counts };
}
async function reset() { fixture = undefined; await unlink(fixtureFile).catch(() => {}); }
try {
  if (!selected || selected === 'rollback') {
  fixture = await prepare('rollback');
  const before = await observe(); await control('barrier', 'before_commit', 'armed');
  const rollback = refresh(); await reached('before_commit', rollback);
  assert.deepEqual(await observe(), before, 'uncommitted token changes and receipt stay invisible');
  await control('barrier', 'before_commit', 'rollback'); denied(await rollback);
  assert.deepEqual(await observe(), before, 'rollback leaves token rows and receipt unchanged');
  await logout();
  const rolled = await cleanup(); assert.equal(rolled.counts.committed, before.committed); assert.equal(rolled.counts.cancelled, before.cancelled + 1);
  console.log('Rollback: uncommitted mint rolled back, durable cancellation recorded, and grant cleanup completed.'); await reset();
  }

  if (!selected || selected === 'after-commit') {
  fixture = await prepare('after-commit race');
  const beforeLate = await observe(); await control('barrier', 'after_commit', 'armed');
  const late = refresh(); await reached('after_commit', late); assert.equal((await observe()).committed, beforeLate.committed + 1);
  await logout(); await control('barrier', 'after_commit', 'pass');
  const lateResult = await late; denied(lateResult);
  assert.equal(lateResult.status, 400, 'post-commit logout status');
  assert.equal(lateResult.body.error, 'invalid_grant', 'post-commit logout error');
  const settled = await cleanup(); assert(settled.evidence.attempts.some(a => a.outcome === 'committed' && a.released === 0));
  console.log('After-commit race: logout prevented release and cleanup removed the grant.'); await reset();
  }

  if (!selected || selected === 'cancellation') {
  fixture = await prepare('cancellation');
  const priorAttempts = new Set((await control('evidence')).attempts.map(attempt => attempt.id));
  await control('barrier', 'before_commit', 'armed'); const abort = new AbortController();
  const cancelled = refresh(abort.signal).catch(error => ({ status: 0, body: {}, error: error.name }));
  await reached('before_commit', cancelled); abort.abort(); await logout(); await control('barrier', 'before_commit', 'pass');
  assert.equal((await cancelled).status, 0, 'caller observed cancellation');
  const cancelledState = await cleanup();
  const cancelledAttempts = cancelledState.evidence.attempts.filter(attempt => !priorAttempts.has(attempt.id));
  assert.equal(cancelledAttempts.length, 1, 'one interrupted mint attempt');
  assert.equal(cancelledAttempts[0].released, 0, 'cancelled mint never released');
  console.log('Cancellation: aborted caller received no token and cleanup reconciled the outcome.'); await reset();
  }

  if (!selected || selected === 'concurrent') {
  fixture = await prepare('concurrent refresh');
  const results = await Promise.all([refresh(), refresh()]);
  assert.equal(results.filter(r => r.status === 200 && r.body.access_token && r.body.refresh_token).length, 1, 'exactly one refresh succeeds');
  for (const result of results.filter(r => r.status !== 200)) denied(result);
  await logout(); await cleanup();
  console.log('Concurrent refresh: exactly one of two uses succeeded, then logout cleaned the grant.');
  }
} finally { await reset(); }
