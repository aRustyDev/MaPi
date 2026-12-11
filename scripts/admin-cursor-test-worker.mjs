import assert from 'node:assert/strict';
import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';
import app, { ProjectRegistry } from '../worker/phase1-owner.js';
import { NextgenApplication } from '../src/workers/keto-admin/integrated-owner.mjs';
import { initializeOwnerFence } from '../worker/owner-fence.js';
import evaluator from '../src/experiments/keto-sqlite-do/owner-snapshot/evaluator-worker.mjs';
import { projectSnapshot } from '../src/experiments/keto-sqlite-do/owner-snapshot/projection.mjs';
import { sha256 } from '../src/workers/keto-admin/receipt-scope.mjs';
import { decodeProjectAdminList } from '../src/workers/keto-admin/list-client.mjs';
import { c3Evaluate } from '../src/workers/keto-admin/c3-evaluator.mjs';
import c3Control from '../src/workers/keto-admin/c3-fixture-control.mjs';
import c3Relay from '../src/workers/keto-admin/c3-smoke-proxy.mjs';
import integratedControl from '../src/workers/keto-admin/integrated-control.mjs';
import integratedRelay from '../src/workers/keto-admin/integrated-smoke-proxy.mjs';
import { classifyEvaluation } from '../src/experiments/keto-sqlite-do/owner-snapshot/split-owner-host.mjs';

import integratedEvaluator, { AdminRaceHold } from '../src/workers/keto-admin/integrated-evaluator.mjs';

export { ProjectRegistry, AdminRaceHold };


const fixture = {
  alpha: { inserted: ['C', 'A', 'B'], pages: [['A', 'B'], ['C']] },
  beta: { inserted: ['C', 'B'], pages: [['B', 'C']] },
  empty: { inserted: [], pages: [[]] },
};
const pageSize = 2;

const ownerToken = 'a'.repeat(64);
const operatorToken = 'b'.repeat(64);
const localVersion = { id: 'workerd' };

function fixtureScope(route) {
  return {
    MAPI_C3_FIXTURE_TOKEN: ownerToken,
    MAPI_C3_FIXTURE_ENABLED: '1',
    MAPI_C3_FIXTURE_ORIGIN: route.origin,
    MAPI_C3_FIXTURE_PROJECT: route.projectId,
    MAPI_C3_BETA_ORIGIN: route.origin,
    MAPI_C3_BETA_PROJECT: route.projectId,
    MAPI_C3_EMPTY_ORIGIN: route.origin,
    MAPI_C3_EMPTY_PROJECT: route.projectId,
  };
}

function fixtureControl(env, scope, action, token = operatorToken) {
  return c3Relay.fetch(new Request('http://127.0.0.1/c3-fixture', {
    method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify({ action }),
  }), { C3_CONTROL: { fetch: request => c3Control.fetch(request, {
    ...env, ...fixtureScope(scope), MAPI_C3_CONTROL_TOKEN: operatorToken, CF_VERSION_METADATA: localVersion,
  }) } });
}

function storageControl(env, route, action, token = operatorToken) {
  return integratedRelay.fetch(new Request('http://127.0.0.1/integrated-storage', {
    method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify({ action }),
  }), {
    C3_CONTROL: { fetch: request => integratedControl.fetch(request, {
      ...env, ...fixtureScope(route), MAPI_C3_CONTROL_TOKEN: operatorToken,
      MAPI_INTEGRATED_STORAGE_ENABLED: '1', CF_VERSION_METADATA: localVersion,
    }) },
  });
}

export class EvaluationLog extends DurableObject {
  #decisions = [];
  #failure = null;
  #race = null;
  #listHold = null;
  listHold(value) { if (value !== undefined) this.#listHold = value; return this.#listHold; }
  race(value) { if (value !== undefined) this.#race = value; return this.#race; }
  failure(value) { if (value !== undefined) this.#failure = value; return this.#failure; }
  record(decision) { this.#decisions.push(decision); }
  take() { return this.#decisions.splice(0); }
}

export class TestEvaluator extends WorkerEntrypoint {
  async fetch(request) {
    if (new URL(request.url).pathname === '/c3-ready') return c3Evaluate(request, { CF_VERSION_METADATA: localVersion });
    const { binding } = await request.clone().json();
    const recorder = this.env.DECISIONS.getByName('c1');
    const failure = await recorder.failure();
    const race = await recorder.race();
    const response = this.env.MAPI_TEST_EVALUATOR_FAILURE === '1'
      ? new Response(null, { status: 503 })
      : race ? await integratedEvaluator.fetch(request, { ...this.env, ...race, EVALUATOR: evaluator })
        : await c3Evaluate(request, { EVALUATOR: evaluator, ...(failure ?? {}) });
    const result = response.ok ? await response.clone().json() : null;
    const listHold = await recorder.listHold();
    if (listHold && binding.action === 'list' && binding.project === listHold.project && binding.principal === listHold.principal && result?.allowed === true) {
      for (const name of listHold.gates ?? [binding.project]) {
        const gate = this.env.HOLD.getByName(name);
        const ticket = await gate.claim();
        if (!ticket) continue;
        for (let i = 0; i < 600; i++) {
          const { phase } = await gate.consume(ticket);
          if (phase === 'released') break;
          if (phase !== 'held') throw Error('list hold expired');
          await new Promise(resolve => setTimeout(resolve, 50));
        }
        break;
      }
    }
    const decision = !result ? 'unavailable' : result.allowed ? 'allow' : 'deny';
    await this.env.DECISIONS.getByName('c1').record({
      project: binding.project, principal: binding.principal, action: binding.action, decision,
    });
    return response;
  }
}

export class TestOwner extends NextgenApplication {
  #boot = crypto.randomUUID();

  constructor(ctx, env) {
    const initial = !ctx.storage.sql.exec("SELECT 1 FROM sqlite_schema WHERE name = 'mapi_schema_version'").toArray().length;
    super(ctx, initial ? { ...env, MAPI_SCHEMA_TARGET: '1' } : env);
  }

  boot() { return this.#boot; }

  arm(route) { initializeOwnerFence(this.ctx.storage, route); }

  seedAuthority(project, readers, members, existingUser) {
    const { sql } = this.ctx.storage;
    this.ctx.storage.transactionSync(() => {
      const schema = sql.exec('SELECT schema_url FROM mapi_project WHERE project_id = ?', project).one().schema_url;
      const grant = (id, role) => sql.exec(`INSERT INTO authz_assignments
        (id, project_id, catalog_id, principal_type, principal_id, object_type, relation, scope_kind, created_at, updated_at)
        VALUES (?, ?, 'cat_sys_1', 'user', ?, 'project', ?, 'project', 1, 1)`, `asgn_${id}`, project, id, role);
      for (const reader of readers) grant(reader, 'viewer');
      for (const id of members) {
        if (id !== existingUser && !sql.exec('SELECT id FROM users WHERE project_id = ? AND id = ?', project, id).toArray().length) {
          sql.exec(`INSERT INTO users (project_id, id, schema_url, status, created_at, updated_at)
            VALUES (?, ?, ?, 'active', 1, 1)`, project, id, schema);
          sql.exec(`INSERT INTO resource_scope_index (resource_id, resource_kind, project_id, created_at, updated_at)
            VALUES (?, 'user', ?, 1, 1)`, id, project);
        }
        if (id !== 'user_y_c1_b' || !existingUser) grant(id, 'admin');
      }
    });
  }

  configureFixture(route, denied, outage) {
    Object.assign(this.env, fixtureScope(route), {
      CF_VERSION_METADATA: localVersion,
      C3_ORDINARY_EVALUATOR: evaluator,
      MAPI_C3_DENIED_USER: denied,
      MAPI_C3_OUTAGE_USER: outage,
    });
  }

  configureStorage(principal) {
    this.env.MAPI_INTEGRATED_STORAGE_ENABLED = '1';
    this.env.MAPI_INTEGRATED_STORAGE_ACTOR = principal;
  }

  activeGrant(project, user) {
    return this.ctx.storage.sql.exec(`SELECT COUNT(*) AS n FROM authz_assignments
      WHERE project_id = ? AND principal_id = ? AND relation = 'admin' AND revoked_at IS NULL`, project, user).one().n;
  }

  createEffects(project, target, actor, keyHash) {
    const { sql } = this.ctx.storage;
    const grants = sql.exec("SELECT count(*) AS n FROM authz_assignments WHERE project_id = ? AND principal_type = 'user' AND principal_id = ?", project, target).one().n;
    const audits = sql.exec(`SELECT count(*) AS n FROM events WHERE project_id = ? AND event_type = 'authz.granted'
      AND json_extract(payload, '$.principal_type') = 'user' AND json_extract(payload, '$.principal_id') = ?`, project, target).one().n;
    const table = sql.exec("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'mapi_grant_receipts'").toArray();
    const receipts = table.length ? sql.exec(`SELECT count(*) AS n FROM mapi_grant_receipts WHERE project_id = ?
      AND action = 'create' AND actor_type = 'user' AND actor_id = ? AND key_hash = ?`, project, actor, keyHash).one().n : 0;
    return { grants, audits, receipts };
  }

  pointProjection(route, userID) {
    const { sql } = this.ctx.storage;
    return projectSnapshot({ prepare: statement => ({ all: (...args) => sql.exec(statement, ...args).toArray() }) }, route, userID);
  }
}

async function provision(env, name, members, memberIds) {
  const origin = `https://${name === 'alpha' ? 'a' : 'b'}-${name === 'empty' ? '2' : name === 'beta' ? '1' : '0'}${'0'.repeat(31)}.keto-admin.invalid`;
  const registry = env.PROJECT_REGISTRY.getByName('projects');
  const owner = env.NEXTGEN_APPLICATION.getByName(name);
  await registry.reserve(origin, name);
  const { projectId } = await owner.provision(`C1 ${name}`, origin, { projectId: null, origin, objectName: name, generation: 1 });
  await registry.activate(origin, name, projectId);
  const route = { projectId, origin, objectName: name, generation: 1 };
  await owner.arm(route);
  await assert.rejects(() => owner.c3SeedUsers('wrong-token', route), /C3 fixture denied/);
  await owner.configureFixture(route);
  if (name === 'empty') {
    await assert.rejects(() => owner.c3SeedUsers(ownerToken, route, 'empty'), /C3 fixture seed scope denied/);
    const ready = await fixtureControl(env, route, 'state-empty');
    assert.equal(ready.status, 200, 'Empty readiness through the authenticated relay');
    const state = await ready.json();
    assert.equal(state.ownerVersion, localVersion.id);
    assert.equal(state.proxyVersion, localVersion.id);
    assert.equal(state.controlVersion, localVersion.id);
    assert.equal(state.generation, route.generation);
  } else {
    const seed = name === 'beta' ? 'seed-beta' : 'seed-alpha';
    assert.equal((await fixtureControl(env, route, seed, 'wrong')).status, 404, 'wrong relay token');
    const seeded = await fixtureControl(env, route, seed);
    assert.equal(seeded.status, 200, 'relay and scoped owner seed');
    assert.deepEqual((await seeded.json()).members, [memberIds.B, memberIds.C]);
  }
  const login = async alias => {
    const email = `${alias}@${name}.c1.invalid`;
    const password = 'Fixture-password-c1-123!';
    const { userId } = await owner.addUser(email, password, route);
    const session = await owner.login(email, password, '192.0.2.20', route);
    assert(session.status === 200 && session.cookie, `${name} ${alias} fixture login`);
    return { userId, cookie: session.cookie.split(';', 1)[0], alias: `${name} ${alias}` };
  };
  const reader = await login('reader');
  const ungranted = name === 'alpha' ? await login('ungranted') : undefined;
  const secondReader = name === 'alpha' ? await login('second-reader') : undefined;
  const raceActor = name === 'alpha' ? await login('race-delegate') : undefined;
  const writer = name === 'alpha' ? await login('member-a') : undefined;
  if (writer) memberIds.A = writer.userId;
  await owner.seedAuthority(projectId, [reader.userId, ...(secondReader ? [secondReader.userId] : [])],
    members.map(alias => memberIds[alias]), writer?.userId);
  return { owner, route, reader, ungranted, secondReader, raceActor, writer, memberIds };
}

function expectDecision(decisions, scoped, actor, expected) {
  const observation = expected ? [{
    project: scoped.route.projectId, principal: actor.userId, action: 'list', decision: expected,
  }] : [];
  assert(JSON.stringify(decisions) === JSON.stringify(observation), `${actor.alias} decision count, scope or outcome`);
}

async function point(env, scoped, actor, expected) {
  const snapshot = await scoped.owner.pointProjection(scoped.route, actor.userId);
  const binding = { project: scoped.route.projectId, principalType: 'user', principal: actor.userId, action: 'list', route: scoped.route };
  const body = JSON.stringify({ nonce: crypto.randomUUID(), binding, snapshot });
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body))).toHex();
  const response = await env.MAPI_KETO_EVALUATOR.fetch('https://keto-evaluator.internal/check', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body,
  });
  const decision = response.ok ? classifyEvaluation(await response.json(), digest) : 'unavailable';
  assert(decision === expected, `${actor.alias} independent point decision expected ${expected}, observed ${decision}`);
  expectDecision(await env.DECISIONS.getByName('c1').take(), scoped, actor, expected);
  return { viewer: actor.alias, decision };
}

async function page(env, scoped, actor, previous, expected, cases) {
  const { origin, projectId } = scoped.route;
  const url = new URL(`/api/v1/projects/${projectId}/admins`, origin);
  url.searchParams.set('limit', String(expected.limit ?? pageSize));
  if (previous) url.searchParams.set('page_token', previous);
  const response = await app.fetch(new Request(url, { headers: { cookie: actor.cookie } }), env);
  const text = await response.text();
  const body = text ? JSON.parse(text) : {};
  const list = decodeProjectAdminList(response.status, text);
  const aliases = new Map(Object.entries(scoped.memberIds).map(([alias, id]) => [id, alias]));
  const ids = (body.admins ?? []).map(row => aliases.get(row.user.user_id) ?? 'unexpected');
  const continuation = list.nextPageToken ?? null;
  if (expected.next) assert.match(continuation ?? '', /^[A-Za-z0-9_-]+[.][A-Za-z0-9_-]+$/, 'signed continuation shape');
  const decisions = await env.DECISIONS.getByName('c1').take();
  let decision = decisions[0]?.decision ?? 'no evaluator decision';
  if (decisions.length === 0 && response.status === 404) decision = 'native denial';
  if (decisions.length === 0 && response.status === 503) decision = 'owner preflight unavailable';
  const seen = {
    case: expected.label, viewer: actor.alias, status: response.status, wire: body.code ?? null,
    client: list.type, rows: ids.length, members: ids, next: !!continuation, decision,
  };
  cases.push(seen);
  assert.equal(seen.status, expected.status, `${actor.alias} list status`);
  assert.deepEqual(seen.members, expected.members, `${actor.alias} exact ordered membership`);
  assert.equal(seen.next, expected.next, `${actor.alias} client continuation`);
  assert.equal(!!body.next_page_token, expected.next, `${actor.alias} wire continuation`);
  const type = expected.status === 200 ? 'page' : expected.status === 409 ? 'list_restart_required' : 'error';
  assert.equal(list.type, type, `${actor.alias} client outcome type`);
  if (expected.status === 400) assert.equal(body.code, 'req.invalid', `${actor.alias} invalid cursor wire code`);
  if (expected.status === 409) {
    assert.equal(body.code, 'mapi.admin_list_restart', `${actor.alias} restart wire code`);
    assert.equal(list.admins.length, 0, `${actor.alias} restart client row count`);
  }
  expectDecision(decisions, scoped, actor, expected.decision);
  return continuation;
}

async function checkIntegratedRace(env, alpha, cases, { revertUnrelated = false } = {}) {
  const { writer, raceActor: delegate, ungranted: target, owner, route } = alpha;
  async function request(actor, targetUser, grantId, key) {
    const csrf = await owner.session(actor.cookie, 'csrf', '', route);
    const base = new URL('/api/v1/grants', route.origin);
    if (grantId) base.pathname += `/${grantId}`;
    base.searchParams.set('project_id', route.projectId);
    return app.fetch(new Request(base, {
      method: grantId ? 'DELETE' : 'POST',
      headers: { cookie: actor.cookie, origin: route.origin, 'sec-fetch-site': 'same-origin',
        'x-zitadel-csrf': csrf.data.csrf_token, 'content-type': 'application/json',
        ...(key ? { 'idempotency-key': key } : {}) },
      body: grantId ? undefined : JSON.stringify({ relation: 'admin', user: { user_id: targetUser } }),
    }), env);
  }

  const granted = await request(writer, delegate.userId);
  assert.equal(granted.status, 201);
  const { id } = await granted.json();
  const recorder = env.DECISIONS.getByName('c1');
  await recorder.take();
  await recorder.race({ MAPI_ADMIN_RACE_PROJECT: route.projectId, MAPI_ADMIN_RACE_PRINCIPAL: delegate.userId });
  const gate = env.HOLD.getByName(route.projectId);
  const { ticket } = await gate.arm();
  const heldKey = 'held-stale-create';
  const effects = async key => owner.createEffects(route.projectId, target.userId, delegate.userId, await sha256(key));
  const active = async () => JSON.parse(await owner.pointProjection(route, delegate.userId)).assignments.filter(row => row[10] === null);
  const pending = request(delegate, target.userId, undefined, heldKey);
  pending.catch(() => {});
  try {
    let held = false;
    for (let i = 0; i < 100; i++) {
      if ((await gate.state(ticket)).phase === 'held') { held = true; break; }
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    assert(held, 'integrated evaluator held a permitted decision');
    if (revertUnrelated) {
      const before = await active();
      const change = await request(writer, alpha.secondReader.userId);
      assert.equal(change.status, 201);
      assert.equal((await request(writer, null, (await change.json()).id)).status, 204);
      assert.deepEqual(await active(), before, 'active assignments restored while the create is held');
    } else {
      assert.equal((await request(writer, null, id)).status, 204);
    }
    assert.equal((await gate.release(ticket)).phase, 'released');
    assert.equal((await pending).status, 404, 'stale held create rejected');
    assert.deepEqual(await effects(heldKey), { grants: 0, audits: 0, receipts: 0 });
    if (revertUnrelated) {
      const freshKey = 'fresh-create-after-revert';
      const fresh = await request(delegate, target.userId, undefined, freshKey);
      assert.equal(fresh.status, 201);
      assert.deepEqual(await effects(freshKey), { grants: 1, audits: 1, receipts: 1 });
      assert.equal((await request(writer, null, (await fresh.json()).id)).status, 204);
      assert.equal((await request(writer, null, id)).status, 204);
      cases.push({ label: 'reverted unrelated grant', held: 404, fresh: 201, activeSetRestored: true });
    } else {
      cases.push({ label: 'integrated held allow denied after revoke', status: 404, rows: 0 });
    }
  } finally {
    if ((await gate.state(ticket)).phase === 'held') await gate.release(ticket);
    await pending.catch(() => {});
    await recorder.race(null);
    await recorder.take();
  }
}

async function checkIsolatedStorage(env, alpha, beta, cases) {
  const { writer, owner, route, ungranted } = alpha;
  await owner.configureStorage(writer.userId);
  async function command(action) {
    const response = await storageControl(env, route, action);
    assert.equal(response.status, 200, 'storage command status');
    const { controlVersion, ...result } = await response.json();
    assert.equal(controlVersion, localVersion.id);
    return result;
  }
  assert.equal((await storageControl(env, route, 'fail-list', 'wrong')).status, 404);
  try {
    assert.deepEqual(await command('fail-list'), { armed: 'list' });
    await page(env, beta, beta.reader, null, {
      label: 'other owner during snapshot outage', status: 200, members: ['B', 'C'], next: false, decision: 'allow',
    }, cases);
    await page(env, alpha, alpha.reader, null, {
      label: 'other viewer during snapshot outage', status: 200, members: ['A', 'B'], next: true, decision: 'allow',
    }, cases);
    await page(env, alpha, writer, null, {
      label: 'scoped list snapshot outage', status: 503, members: [], next: false,
    }, cases);
    assert.deepEqual(await command('storage-proof'), { action: 'list', hits: 1, expired: false });
  } finally {
    assert.deepEqual(await command('storage-clear'), { cleared: true });
  }

  const csrf = await owner.session(writer.cookie, 'csrf', '', route);
  try {
    assert.deepEqual(await command('fail-create'), { armed: 'create' });
    const response = await app.fetch(new Request(`${route.origin}/api/v1/grants?project_id=${route.projectId}`, {
      method: 'POST',
      headers: {
        cookie: writer.cookie, origin: route.origin, 'sec-fetch-site': 'same-origin',
        'x-zitadel-csrf': csrf.data.csrf_token, 'content-type': 'application/json',
      },
      body: JSON.stringify({ relation: 'admin', user: { user_id: ungranted.userId } }),
    }), env);
    assert.equal(response.status, 503, 'scoped create snapshot outage');
    assert.equal(await response.text(), '', 'storage failure disclosed a response');
    assert.deepEqual(await env.DECISIONS.getByName('c1').take(), []);
    assert.deepEqual(await command('storage-proof'), { action: 'create', hits: 1, expired: false });
    assert.equal(await owner.activeGrant(route.projectId, ungranted.userId), 0);
    cases.push({ label: 'scoped create snapshot outage', status: 503, rows: 0, hits: 1 });
  } finally {
    assert.deepEqual(await command('storage-clear'), { cleared: true });
  }
}

async function checkViewerMutations(env, scoped) {
  const { owner, route, reader, ungranted, memberIds } = scoped;
  const { projectId, origin } = route;
  const proof = await owner.session(reader.cookie, 'csrf', '', route);
  const csrf = proof.status === 200 && proof.data?.csrf_token;
  assert(csrf, 'approved viewer fixture has a current CSRF token');
  const result = [];
  for (const [method, path] of [['POST', '/grants'], ['DELETE', `/grants/asgn_${memberIds.A}`]]) {
    const response = await app.fetch(new Request(`${origin}/api/v1${path}?project_id=${projectId}`, {
      method,
      headers: {
        cookie: reader.cookie, origin, 'sec-fetch-site': 'same-origin',
        'x-zitadel-csrf': csrf, 'content-type': 'application/json',
      },
      body: method === 'POST' ? JSON.stringify({ relation: 'admin', user: { user_id: ungranted.userId } }) : undefined,
    }), env);
    const body = await response.json();
    assert(response.status === 403 && body.code === 'grant.permission_denied',
      `viewer ${method} expected grant permission denial, observed HTTP ${response.status}`);
    expectDecision(await env.DECISIONS.getByName('c1').take(), scoped, reader, undefined);
    result.push({ viewer: reader.alias, method, status: response.status, decision: body.code });
  }
  assert.equal(await owner.activeGrant(projectId, ungranted.userId), 0, 'viewer created a grant');
  assert.equal(await owner.activeGrant(projectId, memberIds.A), 1, 'viewer revoked a grant');
  return result;
}

async function changeGrant(env, scoped, method, { id, expiresAt } = {}) {
  const { writer, owner, route, ungranted } = scoped;
  const { origin, projectId } = route;
  const proof = await owner.session(writer.cookie, 'csrf', '', route);
  assert(proof.status === 200 && proof.data?.csrf_token, 'project admin CSRF unavailable');
  const path = id ? `/grants/${encodeURIComponent(id)}` : '/grants';
  const response = await app.fetch(new Request(`${origin}/api/v1${path}?project_id=${projectId}`, {
    method,
    headers: {
      cookie: writer.cookie, origin, 'sec-fetch-site': 'same-origin',
      'x-zitadel-csrf': proof.data.csrf_token, 'content-type': 'application/json',
    },
    body: method === 'POST' ? JSON.stringify({
      relation: 'viewer', user: { user_id: ungranted.userId }, ...(expiresAt ? { expires_at: expiresAt } : {}),
    }) : undefined,
  }), env);
  assert.equal(response.status, method === 'POST' ? 201 : 204, 'authorized fixture grant mutation');
  const decisions = await env.DECISIONS.getByName('c1').take();
  assert(decisions.length === 1 && decisions[0].decision === 'allow' &&
    decisions[0].action === (method === 'POST' ? 'create' : 'delete') &&
    decisions[0].project === projectId && decisions[0].principal === writer.userId, 'authorized fixture mutation decision');
  return method === 'POST' ? (await response.json()).id : undefined;
}

async function checkListContention(env, alpha, cases, retryExhaustion) {
  const { reader, route } = alpha;
  const recorder = env.DECISIONS.getByName('c1');
  const gate = env.HOLD.getByName(route.projectId);
  const send = token => {
    const url = new URL(`/api/v1/projects/${route.projectId}/admins`, route.origin);
    url.searchParams.set('limit', '2');
    if (token) url.searchParams.set('page_token', token);
    return app.fetch(new Request(url, {headers:{cookie:reader.cookie}}), env);
  };
  async function held(token, expected) {
    await recorder.take();
    await recorder.listHold({project:route.projectId,principal:reader.userId});
    const {ticket} = await gate.arm();
    const pending = send(token);
    pending.catch(() => {});
    try {
      let observed = false;
      for (let i=0; i<200; i++) {
        if ((await gate.state(ticket)).phase === 'held') { observed = true; break; }
        await new Promise(resolve => setTimeout(resolve, 25));
      }
      assert(observed, 'authorized list decision was held');
      const id = await changeGrant(env, alpha, 'POST');
      await gate.release(ticket);
      const response = await pending;
      const text = await response.text();
      const body = text ? JSON.parse(text) : {};
      const client = decodeProjectAdminList(response.status,text);
      assert.equal(response.status,expected);
      const aliases = new Map(Object.entries(alpha.memberIds).map(([alias, id]) => [id, alias]));
      const members = (body.admins ?? []).map(row => aliases.get(row.user.user_id) ?? 'unexpected');
      if (expected === 200) {
        assert.equal(client.type, 'page');
        assert.deepEqual(members, fixture.alpha.pages[0], 'ordered first page after retry');
        assert.match(client.nextPageToken ?? '', /^[A-Za-z0-9_-]+[.][A-Za-z0-9_-]+$/, 'signed continuation after retry');
      } else {
        assert.equal(body.code, 'mapi.admin_list_restart');
        assert.equal(client.type, 'list_restart_required');
        assert.deepEqual(members, []);
      }
      const decisions = await recorder.take();
      const allow = { project: route.projectId, principal: reader.userId, action: 'list', decision: 'allow' };
      assert.deepEqual(decisions, [allow, allow], 're-evaluated current authority');
      cases.push({
        label: token ? 'contention old continuation' : 'contention first page',
        status: response.status, wire: body.code ?? null, client: client.type,
        rows: members.length, members, next: Boolean(client.nextPageToken), decisions: decisions.length,
      });
      await changeGrant(env, alpha, 'DELETE', {id});
    } finally {
      if ((await gate.state(ticket)).phase === 'held') await gate.release(ticket);
      await pending.catch(() => {});
      await recorder.listHold(null);
      await recorder.take();
    }
  }
  await held(null,200);
  const initial = await send(null);
  assert.equal(initial.status,200);
  const token = (await initial.json()).next_page_token;
  assert(token, 'first page issued continuation');
  await recorder.take();
  await held(token,409);

  const actor = alpha.secondReader;
  await recorder.listHold({project:route.projectId,principal:actor.userId});
  const {ticket} = await gate.arm();
  const url = new URL(`/api/v1/projects/${route.projectId}/admins`, route.origin);
  const pending = app.fetch(new Request(url,{headers:{cookie:actor.cookie}}), env);
  pending.catch(() => {});
  try {
    let observed=false;
    for (let i=0;i<200;i++) {
      if ((await gate.state(ticket)).phase === 'held') { observed=true; break; }
      await new Promise(resolve => setTimeout(resolve,25));
    }
    assert(observed,'revoked viewer list allow held');
    const csrf = await alpha.owner.session(alpha.writer.cookie,'csrf','',route);
    const headers = {cookie:alpha.writer.cookie,origin:route.origin,'sec-fetch-site':'same-origin','x-zitadel-csrf':csrf.data.csrf_token,'content-type':'application/json'};
    const grants = `${route.origin}/api/v1/grants`;
    const removed = await app.fetch(new Request(`${grants}/asgn_${actor.userId}?project_id=${route.projectId}`,{method:'DELETE',headers}),env);
    assert.equal(removed.status,204,'viewer revoke acknowledged');
    await recorder.take();
    await gate.release(ticket);
    const denied = await pending;
    assert.equal(denied.status,404,'revoked viewer remains denied');
    const deniedBody = await denied.text();
    const decoded = decodeProjectAdminList(denied.status,deniedBody);
    assert.equal(decoded.type,'error');
    assert.equal((JSON.parse(deniedBody).admins ?? []).length,0);
    cases.push({label:'contention revoked viewer',status:denied.status,client:decoded.type,rows:0});
    await recorder.take();
    const restored = await app.fetch(new Request(`${grants}?project_id=${route.projectId}`,{method:'POST',headers,body:JSON.stringify({relation:'viewer',user:{user_id:actor.userId}})}),env);
    assert.equal(restored.status,201,'restore synthetic viewer');
  } finally {
    if ((await gate.state(ticket)).phase === 'held') await gate.release(ticket);
    await pending.catch(()=>{});
    await recorder.listHold(null);
    await recorder.take();
  }
  if (retryExhaustion) await checkListRetryExhaustion(env, alpha, () => send(null), cases);
}

async function checkListRetryExhaustion(env, alpha, send, cases) {
  const { reader, route } = alpha;
  const recorder = env.DECISIONS.getByName('c1');

  // Arm each attempt before starting the list so retries cannot miss a gate.
  const gateNames = [1, 2, 3].map(attempt => route.projectId + ':list:' + attempt);
  const attempts = [];
  for (const name of gateNames) {
    const gate = env.HOLD.getByName(name);
    const { ticket } = await gate.arm();
    attempts.push({ gate, ticket });
  }
  await recorder.listHold({ project: route.projectId, principal: reader.userId, gates: gateNames });
  const contended = send();
  contended.catch(() => {});
  let grant;
  try {
    const expectedAllow = { project: route.projectId, principal: reader.userId, action: 'list', decision: 'allow' };
    for (const [index, { gate, ticket }] of attempts.entries()) {
      let observed = false;
      for (let poll = 0; poll < 200; poll++) {
        if ((await gate.state(ticket)).phase === 'held') { observed = true; break; }
        await new Promise(resolve => setTimeout(resolve, 25));
      }
      assert.ok(observed, 'authorized list decision held on attempt ' + (index + 1));
      // The prior allow was recorded after its gate opened.
      assert.deepEqual(await recorder.take(), index === 0 ? [] : [expectedAllow]);
      grant = grant ? await changeGrant(env, alpha, 'DELETE', { id: grant }) : await changeGrant(env, alpha, 'POST');
      await gate.release(ticket);
    }
    const response = await contended;
    assert.equal(response.status, 503, 'list retry budget exhausted');
    assert.equal(await response.text(), '', 'contended list disclosed data');
    assert.deepEqual(await recorder.take(), [expectedAllow]);
    cases.push({ label: 'contention exhausted', status: response.status, rows: 0, attempts: attempts.length });
  } finally {
    await recorder.listHold(null);
    for (const { gate, ticket } of attempts) {
      if ((await gate.state(ticket)).phase === 'held') await gate.release(ticket);
    }
    await contended.catch(() => {});
    await recorder.take();
    if (grant) await changeGrant(env, alpha, 'DELETE', { id: grant });
  }
}

async function checkContinuations(env, alpha, beta, cases) {
  const { reader, secondReader } = alpha;
  const first = label => page(env, alpha, reader, null, {
    label, status: 200, members: fixture.alpha.pages[0], next: true, decision: 'allow',
  }, cases);
  const next = (label, token) => page(env, alpha, reader, token, {
    label, status: 200, members: fixture.alpha.pages[1], next: false, decision: 'allow',
  }, cases);
  const noRows = (label, status, decision = 'allow') => ({ label, status, members: [], next: false, decision });
  const original = await first('R1 first page');
  await next('R1 exact continuation', original);
  await page(env, alpha, reader, 'invalid', noRows('malformed continuation', 400), cases);
  await page(env, beta, beta.reader, original, noRows('wrong project', 400), cases);
  await page(env, alpha, secondReader, original, noRows('different eligible viewer', 400), cases);
  await page(env, alpha, reader, original, { ...noRows('changed page bound', 400), limit: 1 }, cases);
  const boot = await alpha.owner.boot();
  await assert.rejects(() => alpha.owner.evict());
  alpha.owner = env.NEXTGEN_APPLICATION.getByName(alpha.route.objectName);
  assert.notEqual(await alpha.owner.boot(), boot, 'owner did not restart');
  await next('R1 after ordinary restart', original);

  const grant = await changeGrant(env, alpha, 'POST');
  assert(typeof grant === 'string' && grant.length > 0, 'fixture grant identifier');
  await page(env, alpha, reader, original, noRows('R2 graph grant', 409), cases);
  await changeGrant(env, alpha, 'DELETE', { id: grant });
  await page(env, alpha, reader, original, noRows('R3 graph restored', 409), cases);
  const current = await first('R3 first page');
  await next('R3 exact restored membership', current);

  await alpha.owner.configureFixture(alpha.route);
  const ready = await fixtureControl(env, alpha.route, 'state');
  assert.equal(ready.status, 200, 'candidate readiness through the authenticated relay');
  const prior = await ready.json();
  assert.equal(prior.ownerVersion, localVersion.id);
  assert.equal(prior.proxyVersion, localVersion.id);
  assert.equal(prior.controlVersion, localVersion.id);
  const pin = await fixtureControl(env, alpha.route, 'earlier-policy');
  assert.equal(pin.status, 200, 'policy activation through the authenticated relay');
  const earlier = await pin.json();
  assert.notEqual(earlier.policyDigest, prior.list.policyDigest);
  assert.equal(BigInt(earlier.revision), BigInt(prior.list.revision) + 1n);
  await page(env, alpha, reader, current, noRows('policy pin changed and reactivated', 409), cases);
  const restored = await (await fixtureControl(env, alpha.route, 'state')).json();
  assert.equal(restored.list.policyDigest, prior.list.policyDigest);
  assert.equal(BigInt(restored.list.revision), BigInt(earlier.revision) + 1n);
  const beforeMigration = await first('generation 1 first page');
  const registry = env.PROJECT_REGISTRY.getByName('projects');
  const { projectId, origin } = alpha.route;
  const migration = await registry.advanceSchemaMigration(env.MAPI_SCHEMA_CONTROL_TOKEN, origin, projectId, 'c2-fixture-migration');
  assert.equal(migration.phase, 'complete', 'fixture schema migration did not complete');
  assert.equal((await registry.resolve(origin)).generation, 2, 'authoritative registry generation');
  alpha.route = { ...alpha.route, generation: 2 };
  await page(env, alpha, reader, beforeMigration, noRows('old owner generation', 409), cases);
  const afterMigration = await first('generation 2 first page');
  await next('generation 2 exact continuation', afterMigration);

  await changeGrant(env, alpha, 'POST', { expiresAt: new Date(Date.now() + 600_000).toISOString() });
  await page(env, alpha, reader, afterMigration, {
    label: 'unsupported expiring assignment', status: 503, members: [], next: false,
  }, cases);
}

export default {
  async fetch(request, env) {
    const cases = [], points = [], writeDenials = [];
    try {
      const memberIds = { B: 'user_y_c1_b', C: 'user_z_c1_c' };
      const alpha = await provision(env, 'alpha', fixture.alpha.inserted, memberIds);
      if (env.MAPI_TEST_EVALUATOR_FAILURE === '1') {
        await page(env, alpha, alpha.reader, null, { status: 503, members: [], next: false, decision: 'unavailable' }, cases);
      } else {
        // The fixed synthetic member is granted through the ordinary product route.
        const csrf = await alpha.owner.session(alpha.writer.cookie, 'csrf', '', alpha.route);
        const member = await app.fetch(new Request(`${alpha.route.origin}/api/v1/grants?project_id=${alpha.route.projectId}`, {
          method:'POST', headers:{cookie:alpha.writer.cookie,origin:alpha.route.origin,'sec-fetch-site':'same-origin','x-zitadel-csrf':csrf.data.csrf_token,'content-type':'application/json'},
          body:JSON.stringify({relation:'admin',user:{user_id:memberIds.B}}),
        }), env);
        assert.equal(member.status, 201, 'ordinary grant for fixture member');
        const memberDecision = await env.DECISIONS.getByName('c1').take();
        assert.equal(memberDecision.length,1);
        assert.equal(memberDecision[0].action,'create');
        assert.equal(memberDecision[0].decision,'allow');
        assert.equal(memberDecision[0].project,alpha.route.projectId);
        assert.equal(memberDecision[0].principal,alpha.writer.userId);
        const beta = await provision(env, 'beta', fixture.beta.inserted, memberIds);
        const empty = await provision(env, 'empty', fixture.empty.inserted, memberIds);
        points.push(await point(env, empty, empty.reader, 'allow'));
        points.push(await point(env, alpha, alpha.ungranted, 'deny'));
        await alpha.owner.configureFixture(alpha.route, alpha.ungranted.userId, alpha.reader.userId);
        for (const [action, expected] of [['point-denied', 'deny'], ['point-outage', 'allow']]) {
          const response = await fixtureControl(env, alpha.route, action);
          assert.equal(response.status, 200, 'independent point control');
          assert.equal((await response.json()).decision, expected, 'independent point result');
        }
        for (const [name, scoped] of Object.entries({ alpha, beta, empty })) {
          const { pages } = fixture[name];
          let previous;
          for (const [i, members] of pages.entries()) {
            previous = await page(env, scoped, scoped.reader, previous, {
              status: 200, members, next: i < pages.length - 1, decision: 'allow',
            }, cases);
          }
        }
        await page(env, alpha, alpha.ungranted, null, { status: 404, members: [], next: false }, cases);
        await env.DECISIONS.getByName('c1').failure({
          ...fixtureScope(alpha.route), MAPI_C3_FAILURE_ENABLED: '1', MAPI_C3_OUTAGE_USER: alpha.reader.userId,
        });
        await page(env, alpha, alpha.reader, null, {label:'isolated evaluator failure',status:503,members:[],next:false,decision:'unavailable'},cases);
        await page(env, beta, beta.reader, null, {label:'independent project healthy',status:200,members:fixture.beta.pages[0],next:false,decision:'allow'},cases);
        await env.DECISIONS.getByName('c1').failure(null);
        await checkIsolatedStorage(env, alpha, beta, cases);
        await checkIntegratedRace(env, alpha, cases);
        await checkIntegratedRace(env, alpha, cases, { revertUnrelated: true });
        writeDenials.push(...await checkViewerMutations(env, alpha));
        const retryExhaustion = new URL(request.url).searchParams.get('retry-exhaustion') === '1';
        await checkListContention(env, alpha, cases, retryExhaustion);
        await checkContinuations(env, alpha, beta, cases);
      }
      return Response.json({ ok: true, cases, points, writeDenials });
    } catch (error) {
      return Response.json({ ok: false, cases, points, writeDenials, error: String(error) }, { status: 500 });
    }
  },
};
