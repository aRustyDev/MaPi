import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { decodeProjectAdminList } from './list-client.mjs';

const origin = new URL(process.argv[2] ?? 'http://127.0.0.1:8787');
assert.equal(origin.hostname, '127.0.0.1', 'use the loopback smoke caller');
assert.equal(origin.protocol, 'http:', 'use the loopback smoke caller');
const state = new URL('../../../.mapi/keto-admin-private/', import.meta.url);
const owner = JSON.parse(await readFile(new URL('owner.json', state), 'utf8'));
const control = JSON.parse(await readFile(new URL('control.json', state), 'utf8'));
const operator = { authorization: `Bearer ${owner.MAPI_OPERATOR_TOKEN}` };
const projects = new Map();
const run = randomUUID().replaceAll('-', '');
const statuses = {};
const race = process.env.MAPI_ADMIN_HELD_RACE === '1';

async function pauseForOperator(message) {
  if (!process.stdin.isTTY) throw Error('Operator pause requires an interactive terminal');
  const { createInterface } = await import('node:readline/promises');
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  try { await prompt.question(message); } finally { prompt.close(); }
}

async function send(path, { method = 'GET', headers = {}, json, form } = {}) {
  const options = { method, headers: new Headers(headers), redirect: 'manual', signal: AbortSignal.timeout(120_000) };
  if (json !== undefined) {
    options.headers.set('content-type', 'application/json');
    options.body = JSON.stringify(json);
  } else if (form) {
    options.body = new URLSearchParams(form);
  }
  const target = path === '/control' ? path : `/${run}${path}`;
  const response = await fetch(new URL(target, origin), options);
  const text = await response.text();
  return { status: response.status, headers: response.headers, text };
}

function expect(label, response, ...allowed) {
  statuses[label] = response.status;
  assert.ok(allowed.includes(response.status), `${label}: expected ${allowed.join(' or ')}; received ${response.status}`);
  return response;
}

async function provision(lane) {
  const projectOrigin = `https://${lane}-${run}.keto-admin.invalid`;
  const response = expect(`provision project ${lane}`, await send('/a/_mapi/admin/projects', {
    method: 'POST', headers: operator, json: { name: `Private Admin smoke ${lane}`, origin: projectOrigin },
  }), 200);
  const { projectId } = JSON.parse(response.text);
  assert.match(projectId, /^proj_[A-Za-z0-9_-]+$/);
  projects.set(lane, { id: projectId, origin: projectOrigin });
}

async function createUser(lane, label) {
  const email = `keto-admin-${randomUUID()}@example.test`;
  const password = `Example-${randomUUID()}!`;
  const response = expect(`create ${label}`, await send(`/${lane}/_mapi/admin/users`, {
    method: 'POST', headers: operator, json: { email, password },
  }), 200);
  const { userId } = JSON.parse(response.text);
  assert.match(userId, /^user_[A-Za-z0-9_-]+$/);
  return { id: userId, email, password };
}

async function login(lane, user, label) {
  const host = projects.get(lane).origin;
  const response = expect(`login ${label}`, await send(`/${lane}/login`, {
    method: 'POST', headers: { origin: host }, form: { email: user.email, password: user.password },
  }), 303);
  const header = response.headers.getSetCookie().find(value => value.startsWith('__Host-zitadel_session='));
  assert.ok(header, `HTTPS session cookie for ${label}`);
  assert.match(header, /; Secure(?:;|$)/i);
  assert.match(header, /; HttpOnly(?:;|$)/i);
  const cookie = header.split(';', 1)[0];
  const app = expect(`session and CSRF ${label}`, await send(`/${lane}/app`, { headers: { cookie } }), 200);
  const csrf = app.text.match(/name="csrf" value="([A-Za-z0-9_-]+)"/)?.[1];
  assert.ok(csrf, `session CSRF token for ${label}`);
  return { cookie, origin: host, 'sec-fetch-site': 'same-origin', 'x-zitadel-csrf': csrf };
}

async function bootstrap(lane, userId) {
  const response = expect(`fenced project credential ${lane}`, await send('/control', {
    method: 'POST', headers: { authorization: `Bearer ${control.MAPI_OPERATOR_TOKEN}` },
    json: { action: 'project-token', origin: projects.get(lane).origin },
  }), 200);
  const { result } = JSON.parse(response.text);
  assert.ok(typeof result === 'string' && result.length > 0, 'project credential unavailable');
  await grant(lane, userId, { authorization: `Bearer ${result}` }, `bootstrap project admin ${lane}`, 201);
}

function grantPath(lane, grantId = '') {
  const path = grantId ? `/grants/${encodeURIComponent(grantId)}` : '/grants';
  return `/${lane}/api/v1${path}?project_id=${encodeURIComponent(projects.get(lane).id)}`;
}

async function grant(lane, userId, headers, label, ...allowed) {
  const response = expect(label, await send(grantPath(lane), {
    method: 'POST', headers, json: { relation: 'admin', user: { user_id: userId } },
  }), ...allowed);
  if (response.status === 201) {
    const { id } = JSON.parse(response.text);
    assert.equal(typeof id, 'string');
    return id;
  }
}

async function grantAudit(label, lane, grantId, expected) {
  const response = expect(label, await send('/control', {
    method: 'POST', headers: { authorization: `Bearer ${control.MAPI_OPERATOR_TOKEN}` },
    json: { action: 'grant-audit', origin: projects.get(lane).origin, grantId },
  }), 200);
  assert.deepEqual(JSON.parse(response.text).result, expected);
}

async function list(lane, headers, targetLane = lane, params = '') {
  const response = await send(`/${lane}/api/v1/projects/${encodeURIComponent(projects.get(targetLane).id)}/admins${params}`, { headers });
  return { ...response, list: decodeProjectAdminList(response.status, response.text) };
}

await provision('a');
await provision('b');
const adminA = await createUser('a', 'admin A');
const delegate = await createUser('a', 'delegate A');
const adminB = await createUser('b', 'admin B');
const target = race ? await createUser('a', 'held target') : null;
await bootstrap('a', adminA.id);
await bootstrap('b', adminB.id);
const a = await login('a', adminA, 'admin A');
const b = await login('b', adminB, 'admin B');
const delegated = await login('a', delegate, 'delegate A');
if (process.env.MAPI_KETO_SPLIT_PAUSE === '1') {
  await pauseForOperator('Native synthetic bootstrap complete. Switch the same private owner to the reviewed split build, then press Enter to continue. ');
}

const { 'x-zitadel-csrf': csrf, ...noCsrf } = a;
const wrongCsrf = { ...a, 'x-zitadel-csrf': 'invalid' };

expect('missing credential', await list('a', {}), 401);
expect('foreign project selector', await list('a', a, 'b'), 403);
expect('foreign project cookie', await list('b', { ...b, cookie: a.cookie }), 401, 403, 404);
await grant('a', delegate.id, delegated, 'unprivileged create', 403, 404);
await grant('a', delegate.id, noCsrf, 'create without CSRF', 403);
await grant('a', delegate.id, wrongCsrf, 'create with invalid CSRF', 403);
const grantId = await grant('a', delegate.id, a, 'create with real session', 201);
await grantAudit('audit after authorized create', 'a', grantId, { granted: 1, revoked: 0 });
if (race) {
  const token = process.env.MAPI_ADMIN_RACE_TOKEN;
  assert.match(token ?? '', /^[a-f0-9]{64}$/, 'race token must be 32 random bytes in hex');
  console.log(JSON.stringify({ raceScope: { project: projects.get('a').id, principal: delegate.id, target: target.id, origin: projects.get('a').origin } }));
  await pauseForOperator('Configure the private race evaluator and owner/control scope, then press Enter to start the race. ');
  async function gate(action, ticket) {
    const response = await fetch(new URL(`/race/${action}`, origin), {
      method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(ticket ? { ticket } : {}), signal: AbortSignal.timeout(5000),
    });
    assert.equal(response.status, 200, `race ${action} failed`);
    return response.json();
  }
  const { ticket } = await gate('arm');
  const held = grant('a', target.id, delegated, 'held delegated create after revoke', 404);
  // Attach a handler immediately so an early failure does not become unhandled.
  held.catch(() => {});
  let seen = false;
  for (let i = 0; i < 100; i++) {
    const { phase } = await gate('state', ticket);
    if (phase === 'held') { seen = true; break; }
    assert.equal(phase, 'armed', `unexpected race phase ${phase}`);
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.ok(seen, 'evaluator did not hold the original allow');
  expect('revoke delegate while allow held', await send(grantPath('a', grantId), { method: 'DELETE', headers: a }), 204);
  await grantAudit('delegate revoke audit', 'a', grantId, { granted: 1, revoked: 1 });
  assert.equal((await gate('release', ticket)).phase, 'released');
  await held;
  expect('first fresh delegated list after revoke', await list('a', delegated), 404);
  const evidence = expect('held target evidence', await send('/control', {
    method: 'POST', headers: { authorization: `Bearer ${control.MAPI_OPERATOR_TOKEN}` },
    json: { action: 'grant-target-evidence', origin: projects.get('a').origin, userId: target.id },
  }), 200);
  const targetEffects = JSON.parse(evidence.text).result;
  assert.deepEqual(targetEffects, { assignments: 0, granted: 0, revoked: 0 });
  expect('revoked delegate still has valid session', await send('/a/app', { headers: { cookie: delegated.cookie } }), 200);
  console.log(JSON.stringify({ run, statuses, heldAllowReleased: true, targetEffects }));
  process.exit(0);
}
await grantAudit('audit in foreign project', 'b', grantId, { granted: 0, revoked: 0 });

const adminIds = response => response.list.admins.map(({ user }) => user.user_id);
const first = expect('list authorized project A', await list('a', a), 200);
assert.deepEqual(adminIds(first).sort(), [adminA.id, delegate.id].sort());
assert.deepEqual(adminIds(expect('list authorized project B', await list('b', b), 200)), [adminB.id]);
expect('delegate sees current grant', await list('a', delegated), 200);
expect('delete without CSRF', await send(grantPath('a', grantId), { method: 'DELETE', headers: noCsrf }), 403);
expect('delete with invalid CSRF', await send(grantPath('a', grantId), { method: 'DELETE', headers: wrongCsrf }), 403);
await grantAudit('audit after denied deletes', 'a', grantId, { granted: 1, revoked: 0 });
expect('delete with real session', await send(grantPath('a', grantId), { method: 'DELETE', headers: a }), 204);
expect('first fresh delegated list after revoke', await list('a', delegated), 403, 404);
await grantAudit('audit after authorized revoke', 'a', grantId, { granted: 1, revoked: 1 });
expect('repeated denied delete', await send(grantPath('a', grantId), { method: 'DELETE', headers: noCsrf }), 403);
await grantAudit('audit after repeated denied delete', 'a', grantId, { granted: 1, revoked: 1 });
assert.deepEqual(adminIds(expect('list after revoke', await list('a', a), 200)), [adminA.id]);
expect('revoked delegate still has valid session', await send('/a/app', { headers: { cookie: delegated.cookie } }), 200);
for (const [lane, label, headers] of [['a', 'admin A', a], ['a', 'delegate A', delegated], ['b', 'admin B', b]]) {
  const { cookie, origin, 'x-zitadel-csrf': token } = headers;
  expect(`logout ${label}`, await send(`/${lane}/logout`, { method: 'POST', headers: { cookie, origin }, form: { csrf: token } }), 303);
}
console.log(JSON.stringify({ run, statuses }));
