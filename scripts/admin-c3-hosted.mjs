import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { appendFile, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { decodeProjectAdminList } from '../src/workers/keto-admin/list-client.mjs';
import { verifyIntegratedAdmin } from './admin-integrated-cases.mjs';
import { c3MemberIds, c3UserId } from '../src/workers/keto-admin/c3-fixture.mjs';

const [address, state, ownerFile, controlFile, mode] = process.argv.slice(2);
assert(mode === undefined || mode === '--integrated', 'unknown runner mode');
const integrated = mode === '--integrated';
assert(state && ownerFile && controlFile,
  'Usage: node scripts/admin-c3-hosted.mjs LOOPBACK_URL PRIVATE_STATE_DIR OWNER_JSON CONTROL_JSON');
const loopback = new URL(address);
assert(loopback.protocol === 'http:' && loopback.hostname === '127.0.0.1' && loopback.pathname === '/' &&
  !loopback.username && !loopback.password && !loopback.search && !loopback.hash, 'use the loopback C3 relay');
const directory = await stat(state);
assert(directory.isDirectory() && (directory.mode & 0o077) === 0, 'use a private runner directory');
const jsonFile = async path => JSON.parse(await readFile(path, 'utf8'));
const [owner, control] = await Promise.all([jsonFile(ownerFile), jsonFile(controlFile)]);
const auth = token => ({ authorization: `Bearer ${token}` });
const [ownerAuth, controlAuth] = [owner.MAPI_OPERATOR_TOKEN, control.MAPI_OPERATOR_TOKEN].map(auth);
const [run, emptyRun] = Array.from({ length: 2 }, () => randomUUID().replaceAll('-', ''));
const projects = {
  alpha: { alias: 'Alpha', prefix: `/${run}/a`, origin: `https://a-${run}.keto-admin.invalid` },
  beta: { alias: 'Beta', prefix: `/${run}/b`, origin: `https://b-${run}.keto-admin.invalid` },
  empty: { alias: 'Empty', prefix: `/${emptyRun}/b`, origin: `https://b-${emptyRun}.keto-admin.invalid` },
};
const { alpha, beta, empty } = projects;
const evidence = join(state, 'cases.jsonl');
await writeFile(evidence, '', { flag: 'wx', mode: 0o600 });
const checkpoint = data => appendFile(evidence, JSON.stringify(data) + '\n');
let currentCase = 'Bootstrap';
let restorePolicy;
let revokeGraphGrant;

async function request(path, { method = 'GET', headers = {}, json, form, timeout = 45_000 } = {}) {
  const init = { method, headers: new Headers(headers), redirect: 'manual', signal: AbortSignal.timeout(timeout) };
  if (json !== undefined) {
    init.headers.set('content-type', 'application/json');
    init.body = JSON.stringify(json);
  } else if (form) {
    init.body = new URLSearchParams(form);
  }
  return fetch(new URL(path, loopback), init);
}

async function send(path, options) {
  const response = await request(path, options);
  return { status: response.status, headers: response.headers, text: await response.text() };
}

function expect(response, status) {
  assert.equal(response.status, status);
  return response;
}

async function adminControl(json) {
  return JSON.parse(expect(await send('/control', { method: 'POST', headers: controlAuth, json }), 200).text).result;
}

async function provision(project) {
  const response = await send(`${alpha.prefix}/_mapi/admin/projects`, {
    method: 'POST', headers: ownerAuth, json: { name: `Private Admin C3 ${project.alias}`, origin: project.origin },
  });
  project.id = JSON.parse(expect(response, 200).text).projectId;
  assert.match(project.id, /^proj_[A-Za-z0-9_-]{1,128}$/);
}

async function user(project) {
  const email = `keto-c3-${randomUUID()}@example.test`;
  const password = `Example-${randomUUID()}!`;
  const response = await send(`${project.prefix}/_mapi/admin/users`, { method: 'POST', headers: ownerAuth, json: { email, password } });
  const { userId } = JSON.parse(expect(response, 200).text);
  assert.match(userId, c3UserId);
  const login = expect(await send(`${project.prefix}/login`, {
    method: 'POST', headers: { origin: project.origin }, form: { email, password },
  }), 303);
  const session = login.headers.getSetCookie().find(value => value.startsWith('__Host-zitadel_session='));
  assert(session && /; Secure(?:;|$)/i.test(session) && /; HttpOnly(?:;|$)/i.test(session));
  const cookie = session.split(';', 1)[0];
  const app = expect(await send(`${project.prefix}/app`, { headers: { cookie } }), 200);
  const csrf = app.text.match(/name="csrf" value="([A-Za-z0-9_-]+)"/)?.[1];
  assert(csrf);
  return { id: userId, email, headers: { cookie, origin: project.origin, 'sec-fetch-site': 'same-origin', 'x-zitadel-csrf': csrf } };
}

async function grant(project, id, headers, relation) {
  const response = await send(`${project.prefix}/api/v1/grants?project_id=${project.id}`, {
    method: 'POST', headers, json: { relation, user: { user_id: id } },
  });
  const grantId = JSON.parse(expect(response, 201).text).id;
  assert.match(grantId, /^asgn_[A-Za-z0-9_-]{1,128}$/);
  return grantId;
}

async function revoke(project, grantId) {
  const response = await send(`${project.prefix}/api/v1/grants/${grantId}?project_id=${project.id}`, {
    method: 'DELETE', headers: project.writer.headers,
  });
  assert.equal(expect(response, 204).text, '');
}

async function audit(project, grantId, revoked) {
  assert.deepEqual(await adminControl({ action: 'grant-audit', origin: project.origin, grantId }), { granted: 1, revoked });
}

async function provisionActors() {
  for (const project of Object.values(projects)) {
    await provision(project);
    project.writer = await user(project);
    project.reader = await user(project);
    const key = await adminControl({ action: 'project-token', origin: project.origin });
    assert(typeof key === 'string' && key.length > 0);
    project.bootstrapGrant = await grant(project, project.writer.id, auth(key), 'admin');
  }
  alpha.outage = await user(alpha);
  alpha.denied = await user(alpha);
  let integratedScope;
  if (integrated) {
    alpha.delegate = await user(alpha);
    alpha.receiptTarget = await user(alpha);
    alpha.alternate = await user(alpha);
    integratedScope = {
      MAPI_ADMIN_RACE_PROJECT: alpha.id,
      MAPI_ADMIN_RACE_PRINCIPAL: alpha.delegate.id,
      MAPI_B3_RECEIPT_LIFECYCLE: '1',
      MAPI_B3_ORIGIN: alpha.origin,
      MAPI_B3_PROJECT: alpha.id,
      MAPI_B3_ACTOR: alpha.writer.id,
      MAPI_B3_TARGET: alpha.receiptTarget.id,
      MAPI_INTEGRATED_STORAGE_ENABLED: '1',
      MAPI_INTEGRATED_STORAGE_ACTOR: alpha.writer.id,
    };
  }
  await writeFile(join(state, 'scope.json'), JSON.stringify({
    MAPI_C3_FIXTURE_ENABLED: '1',
    MAPI_C3_FIXTURE_ORIGIN: alpha.origin,
    MAPI_C3_FIXTURE_PROJECT: alpha.id,
    MAPI_C3_BETA_ORIGIN: beta.origin,
    MAPI_C3_BETA_PROJECT: beta.id,
    MAPI_C3_EMPTY_ORIGIN: empty.origin,
    MAPI_C3_EMPTY_PROJECT: empty.id,
    MAPI_C3_OUTAGE_USER: alpha.outage.id,
    MAPI_C3_DENIED_USER: alpha.denied.id,
    ...integratedScope,
  }), { flag: 'wx', mode: 0o600 });
}

function fixtureControl(token) {
  return async action => {
    const response = await send('/c3-fixture', { method: 'POST', headers: auth(token), json: { action }, timeout: action.startsWith('state') ? 3000 : 45_000 });
    return JSON.parse(expect(response, 200).text);
  };
}

async function awaitCandidate(fixture, versions, action) {
  for (let i = 0; i < 60; i++) {
    try {
      const actual = await fixture(action);
      if (actual.ownerVersion === versions.ownerVersion && actual.controlVersion === versions.controlVersion &&
          actual.proxyVersion === versions.proxyVersion && Number.isSafeInteger(actual.generation)) return actual;
    } catch {
      // Old code can serve the object while the candidate version propagates.
    }
    await delay(1000);
  }
  throw Error('C3 runtime versions failed to converge');
}

const signed = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const restartCode = 'mapi.admin_list_restart';
let aliases;
let preflightComplete = false;

async function page(label, project, actor, { status = 200, expected = [], next = false, token } = {}) {
  currentCase = label;
  const query = new URLSearchParams({ limit: '2' });
  if (token) query.set('page_token', token);
  const observed = await send(`${project.prefix}/api/v1/projects/${project.id}/admins?${query}`, { headers: actor.headers });
  let body;
  try { body = observed.text ? JSON.parse(observed.text) : {}; } catch { body = null; }
  const decoded = decodeProjectAdminList(observed.status, observed.text);
  const rows = Array.isArray(body?.admins) ? body.admins.map(row => aliases.get(row?.user?.user_id) ?? 'unexpected') : [];
  const wireNext = body?.next_page_token;
  const hasNext = typeof wireNext === 'string' && wireNext.length > 0;
  const wire = typeof body?.code === 'string' && /^[a-z][a-z_.]{0,80}$/.test(body.code) ? body.code : null;
  const passed = observed.status === status && JSON.stringify(rows) === JSON.stringify(expected) &&
    hasNext === next && (next ? signed.test(wireNext) && decoded.nextPageToken === wireNext : wireNext == null) &&
    (status === 200 ? decoded.type === 'page' : status === 409
      ? wire === restartCode && decoded.type === 'list_restart_required' && decoded.admins.length === 0
      : decoded.type === 'error' && (body?.admins == null || Array.isArray(body.admins)));
  if (preflightComplete || !passed) {
    await checkpoint({ case: label, status: observed.status, wire, client: decoded.type,
      rows, continuation: hasNext, verdict: passed ? 'pass' : 'fail' });
  }
  assert(passed);
  return next ? wireNext : undefined;
}

async function main() {
  await provisionActors();
  const input = createInterface({ input: process.stdin, output: process.stdout });
  try {
    await input.question('Native bootstrap ready. Activate the reviewed C3 candidate and refresh the relay, then press Enter. ');
  } finally {
    input.close();
  }
  currentCase = 'Candidate readiness';
  const versions = await jsonFile(join(state, 'versions.json'));
  for (const key of ['ownerVersion', 'controlVersion', 'proxyVersion']) {
    assert.match(versions[key], /^[a-f0-9-]{36}$/);
  }
  assert.match(versions.policyDigest, /^[a-f0-9]{64}$/);
  const token = (await readFile(join(state, 'operator-token'), 'utf8')).trim();
  assert.match(token, /^[a-f0-9]{64}$/);
  const fixture = fixtureControl(token);
  async function recordCandidate(action, label) {
    currentCase = label;
    const candidate = await awaitCandidate(fixture, versions, action);
    assert.equal(candidate.schemaVersion, 2);
    await checkpoint({ case: label, schemaVersion: candidate.schemaVersion, ownerVersion: candidate.ownerVersion,
      controlVersion: candidate.controlVersion, proxyVersion: candidate.proxyVersion,
      ownerGeneration: candidate.generation, verdict: 'pass' });
    return candidate;
  }
  const candidate = await recordCandidate('state', currentCase);

  currentCase = 'Scoped roster setup';
  for (const [project, action] of [[alpha, 'seed-alpha'], [beta, 'seed-beta']]) {
    assert.deepEqual((await fixture(action)).members, c3MemberIds);
    for (const member of c3MemberIds) await grant(project, member, project.writer.headers, 'admin');
  }
  for (const project of Object.values(projects)) await grant(project, project.reader.id, project.writer.headers, 'viewer');
  await grant(alpha, alpha.outage.id, alpha.writer.headers, 'viewer');
  await revoke(beta, beta.bootstrapGrant);
  await revoke(empty, empty.bootstrapGrant);
  aliases = new Map([[alpha.writer.id, 'A'], [c3MemberIds[0], 'B'], [c3MemberIds[1], 'C']]);
  assert(alpha.writer.id < c3MemberIds[0], 'fixture A must sort before B');

  const first = label => page(label, alpha, alpha.reader, { expected: ['A', 'B'], next: true });
  const next = (label, token) => page(label, alpha, alpha.reader, { expected: ['C'], token });
  const betaPage = label => page(label, beta, beta.reader, { expected: ['B', 'C'] });
  const restart = (label, token) => page(label, alpha, alpha.reader, { status: 409, token });
  await first('Split signed preflight');
  preflightComplete = true;
  await checkpoint({ case: 'Split signed preflight', signed: true, verdict: 'pass' });

  const before = await first('Alpha page 1');
  await next('Alpha page 2', before);
  await betaPage('Beta overlap');
  await page('Beta replay of Alpha cursor', beta, beta.reader, { status: 400, token: before });
  await recordCandidate('state-empty', 'Empty candidate readiness');
  await page('Authorized empty', empty, empty.reader);
  for (const [action, decision] of [['point-denied', 'deny'], ['point-outage', 'allow']]) {
    currentCase = action;
    assert.equal((await fixture(action)).decision, decision);
    await checkpoint({ case: action, decision, verdict: 'pass' });
  }
  await page('Scoped denial', alpha, alpha.denied, { status: 404 });
  await page('Scoped evaluator failure', alpha, alpha.outage, { status: 503 });
  await first('Alpha healthy control');
  await betaPage('Beta healthy control');

  currentCase = 'Graph grant';
  const grantId = await grant(alpha, alpha.denied.id, alpha.writer.headers, 'viewer');
  revokeGraphGrant = () => revoke(alpha, grantId);
  await audit(alpha, grantId, 0);
  await checkpoint({ case: 'Graph grant audit', granted: 1, revoked: 0, verdict: 'pass' });
  await restart('Graph change restart', before);
  currentCase = 'Graph revoke';
  await revokeGraphGrant();
  revokeGraphGrant = undefined;
  await audit(alpha, grantId, 1);
  await checkpoint({ case: 'Graph revoke audit', granted: 1, revoked: 1, verdict: 'pass' });
  await restart('Reverted grant restart', before);
  const policyToken = await first('Graph restart page 1');
  await next('Graph restart page 2', policyToken);

  currentCase = 'Policy activation';
  const pin = (await fixture('state')).list;
  assert.equal(pin.policyDigest, versions.policyDigest);
  restorePolicy = async () => {
    assert.equal((await fixture('restore-policy')).policyDigest, versions.policyDigest);
  };
  const earlier = await fixture('earlier-policy');
  assert.notEqual(earlier.policyDigest, pin.policyDigest);
  assert.equal(BigInt(earlier.revision), BigInt(pin.revision) + 1n);
  await restart('Policy revision restart', policyToken);
  currentCase = 'Policy reactivation';
  const after = await fixture('state');
  assert.equal(after.list.policyDigest, pin.policyDigest);
  assert.equal(BigInt(after.list.revision), BigInt(earlier.revision) + 1n);
  for (const key of ['ownerVersion', 'controlVersion', 'proxyVersion']) assert.equal(after[key], versions[key]);
  assert.equal(after.generation, candidate.generation);
  assert.equal(after.schemaVersion, candidate.schemaVersion);
  restorePolicy = undefined;
  await checkpoint({ case: currentCase, before: pin, earlier, after: after.list, verdict: 'pass' });
  await next('Policy restart page 2', await first('Policy restart page 1'));
  if (integrated) {
    currentCase = 'Integrated operator credentials';
    const [receipts, race] = await Promise.all(['receipt-token', 'race-token'].map(async name => {
      const value = (await readFile(join(state, name), 'utf8')).trim();
      assert.match(value, /^[a-f0-9]{64}$/);
      return value;
    }));
    assert.equal(new Set([token, receipts, race]).size, 3, 'separate operator credentials');
    await verifyIntegratedAdmin({ alpha, beta, run, request, page, grant, revoke, audit, auth, checkpoint,
      currentCase: label => { currentCase = label; }, version: versions, tokens: { fixture: token, receipts, race } });
    currentCase = 'Integrated candidate final readiness';
    await recordCandidate('state', currentCase);
  }
  await checkpoint({ case: integrated ? 'Integrated product matrix complete' : 'Product matrix complete', verdict: 'pass' });
}

try {
  await main();
} catch {
  // Product exceptions can contain IDs, credentials, or opaque tokens.
  await checkpoint({ case: currentCase, verdict: 'fail' });
  console.error(`C3 stopped in ${currentCase}. See the redacted case journal.`);
  process.exitCode = 1;
} finally {
  for (const [label, cleanup] of [['Restore policy pin', restorePolicy], ['Revoke graph grant', revokeGraphGrant]]) {
    if (!cleanup) continue;
    try {
      await cleanup();
      await checkpoint({ case: label, verdict: 'pass' });
    } catch {
      await checkpoint({ case: label, verdict: 'fail' });
      process.exitCode = 1;
    }
  }
}
