import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { copyFile, mkdir, mkdtemp, readFile, rm, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Run only against the disposable staging project and test-only fence gate.
const root = process.argv[2];
assert(root, 'usage: node scripts/test-hosted-hydra-admin.mjs <private staging fixture>');
const exec = promisify(execFile);
const config = JSON.parse(await readFile(`${root}/app/wrangler.json`, 'utf8'));
const origin = new URL(config.vars.MAPI_APP_ORIGIN).origin;
const operator = JSON.parse(await readFile(`${root}/app/.mapi/app-staging-secrets.json`, 'utf8')).MAPI_OPERATOR_TOKEN;
const gateSecret = JSON.parse(await readFile(`${root}/race-gate/secrets.json`, 'utf8')).GATE_SECRET;
const gateURL = process.env.MAPI_HYDRA_RACE_GATE ?? 'https://mapi-hydra-132-race-gate.woven-4d9.workers.dev';
const clientSecret = (await readFile(`${root}/client-secret`, 'utf8')).trim();
const basic = 'Basic ' + Buffer.from(`mapi-hydra-132-rp:${clientSecret}`).toString('base64');
const projectId = JSON.parse(await readFile(`${root}/app/.mapi/test-user.json`, 'utf8')).projectId;
const dir = await mkdtemp(join(tmpdir(), 'mapi-hydra-admin-hosted-'));
const created = [];
let stage = 'setup', pendingBarrier, activeTarget, adminPosts = 0;
async function post(path, body, auth = operator) {
  if (path === '/_mapi/admin/hydra/delete' && auth === operator) adminPosts++;
  return fetch(origin + path, { method: 'POST', headers: { authorization: 'Bearer ' + auth, 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(25000) });
}
async function addUser() {
  const email = `admin-probe-${randomBytes(12).toString('hex')}@example.test`;
  const password = `Probe-${randomBytes(24).toString('base64url')}!`;
  const response = await post('/_mapi/admin/users', { email, password });
  assert.equal(response.status, 200, 'create synthetic user');
  const { userId } = await response.json(); assert.match(userId, /^user_[A-Za-z0-9_-]+$/);
  const user = { email, password, projectId, userId }; created.push(user); return user;
}
async function inspect(input) {
  return new Promise((resolve, reject) => {
    const child = spawn(`${root}/inspect-race`, [`${root}/credentials.json`], { stdio: ['pipe', 'pipe', 'ignore'] });
    let output = ''; child.stdout.on('data', data => output += data);
    child.on('error', reject); child.on('close', code => code === 0 ? resolve(JSON.parse(output)) : reject(Error('database observation failed')));
    child.stdin.end(JSON.stringify(input));
  });
}
async function prepare(user) {
  await writeFile(`${dir}/app/.mapi/test-user.json`, JSON.stringify(user), { mode: 0o600 });
  await exec(process.execPath, ['scripts/test-hosted-hydra.mjs', dir, '--prepare-race'], { timeout: 120000 });
  const data = JSON.parse(await readFile(`${dir}/race-fixture.json`, 'utf8'));
  await unlink(`${dir}/race-fixture.json`);
  const found = await inspect({ Refresh: data.refresh });
  assert.equal(found.ProjectID, projectId); assert.equal(found.UserID, user.userId);
  return { ...data, identity: { projectId, userId: found.UserID, sessionId: found.SessionID, issuer: found.Issuer }, grant: found.Grant };
}
async function control(fixture, state) {
  const r = await fetch(gateURL, { method: 'POST', headers: { authorization: 'Bearer ' + gateSecret, 'content-type': 'application/json' }, body: JSON.stringify({ identity: fixture.identity, operation: 'barrier', phase: 'after_commit', state }), signal: AbortSignal.timeout(10000) });
  assert.equal(r.status, 200, 'private barrier'); return r.json();
}
async function refresh(fixture) {
  const r = await fetch(`${fixture.issuer}/oauth2/token`, { method: 'POST', headers: { authorization: basic }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: fixture.refresh }), signal: AbortSignal.timeout(45000) });
  return { status: r.status, body: await r.json().catch(() => ({})) };
}
async function awaitBarrier(fixture, pending) {
  const deadline = Date.now() + 12000;
  while (Date.now() < deadline) {
    const state = await Promise.race([control(fixture, 'read'), pending.then(() => { throw Error('refresh ended before barrier'); })]);
    if (state === 'arrived') return;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw Error('barrier timed out');
}
async function deleteTarget(kind, id) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const r = await post('/_mapi/admin/hydra/delete', { kind, id });
    if (r.status === 204) return;
    if (r.status !== 202 && r.status !== 503) throw Error(`administrative deletion returned ${r.status}`);
    if (r.status === 503) await new Promise(resolve => setTimeout(resolve, 200));
  }
  throw Error('administrative deletion did not complete');
}
function denied(result) {
  assert(result.status >= 400, 'fenced refresh must be denied');
  for (const key of ['access_token', 'refresh_token', 'id_token']) assert(!(key in result.body), 'denial returned token material');
}
async function raceDelete(fixture, kind, id) {
  await control(fixture, 'armed');
  const pending = refresh(fixture); pendingBarrier = fixture;
  await awaitBarrier(fixture, pending);
  const started = performance.now(), beforePosts = adminPosts;
  activeTarget = { kind, id };
  assert.equal((await post('/_mapi/admin/hydra/delete', { kind, id })).status, 202, 'start administrative job');
  const statusResponse = await fetch(origin + '/_mapi/admin/hydra/delete', { headers: { authorization: 'Bearer ' + operator }, signal: AbortSignal.timeout(10000) });
  assert.equal(statusResponse.status, 200, 'administrative job status');
  const status = await statusResponse.json();
  assert(status.active && status.kind === kind && status.id === id, 'administrative job status scope');
  const retries = await Promise.all([post('/_mapi/admin/hydra/delete', { kind, id }), post('/_mapi/admin/hydra/delete', { kind, id })]);
  assert(retries.every(r => [202, 204, 503].includes(r.status)), 'concurrent administrative retry status');
  if (!retries.some(r => r.status === 204)) await deleteTarget(kind, id);
  const elapsedMs = Math.round(performance.now() - started), requests = adminPosts - beforePosts;
  assert.equal(await control(fixture, 'read'), 'arrived', 'race must reach deletion before barrier timeout');
  await control(fixture, 'pass'); pendingBarrier = undefined;
  denied(await pending);
  assert.equal((await post('/_mapi/admin/hydra/delete', { kind, id })).status, 204, 'completed deletion retry');
  const after = await fetch(origin + '/_mapi/admin/hydra/delete', { headers: { authorization: 'Bearer ' + operator }, signal: AbortSignal.timeout(10000) });
  assert.equal(after.status, 200, 'completed job status');
  assert.equal((await after.json()).active, false, 'completed retry must not reopen job');
  activeTarget = undefined;
  console.log(`Hosted ${kind} deletion: ${elapsedMs} ms across ${requests} operator requests, including concurrent retries.`);
}
try {
  await mkdir(`${dir}/app/.mapi`, { recursive: true });
  await copyFile(`${root}/app/wrangler.json`, `${dir}/app/wrangler.json`);
  await copyFile(`${root}/client-secret`, `${dir}/client-secret`);
  stage = 'create'; const user = await addUser(), other = await addUser();
  stage = 'prepare'; const first = await prepare(user), second = await prepare(user), third = await prepare(user), fourth = await prepare(user), unrelated = await prepare(other);
  assert.notEqual(first.identity.sessionId, second.identity.sessionId, 'distinct sessions');
  assert.equal(new Set([first, second, third, fourth].map(value => value.identity.sessionId)).size, 4, 'four distinct sessions');
  stage = 'authorization';
  assert.equal((await post('/_mapi/admin/hydra/delete', { kind: 'session', id: first.identity.sessionId }, 'wrong')).status, 404);
  stage = 'session race'; await raceDelete(first, 'session', first.identity.sessionId);
  let stillValid = await refresh(unrelated); assert.equal(stillValid.status, 200, 'unrelated session after session deletion'); unrelated.refresh = stillValid.body.refresh_token;
  stillValid = await refresh(second); assert.equal(stillValid.status, 200, 'other session survives session deletion'); second.refresh = stillValid.body.refresh_token;
  for (const fixture of [third, fourth]) { stillValid = await refresh(fixture); assert.equal(stillValid.status, 200, 'other session survives session deletion'); fixture.refresh = stillValid.body.refresh_token; }
  stage = 'user race'; await raceDelete(second, 'user', user.userId);
  for (const fixture of [third, fourth]) denied(await refresh(fixture));
  stillValid = await refresh(unrelated); assert.equal(stillValid.status, 200, 'unrelated user after user deletion'); unrelated.refresh = stillValid.body.refresh_token;
  stage = 'cleanup'; await deleteTarget('user', other.userId);
  console.log('Hosted administrative session and user deletion prevented post-commit token release and preserved unrelated sessions.');
} catch {
  console.error(`Hosted administrative deletion test failed at ${stage}.`);
  process.exitCode = 1;
} finally {
  if (pendingBarrier) await control(pendingBarrier, 'pass').catch(() => {});
  if (activeTarget) await deleteTarget(activeTarget.kind, activeTarget.id).catch(() => { console.error('Synthetic deletion cleanup requires retry.'); process.exitCode = 1; });
  for (const user of created) await deleteTarget('user', user.userId).catch(() => { console.error('Synthetic user cleanup requires retry.'); process.exitCode = 1; });
  await rm(dir, { recursive: true, force: true });
}
