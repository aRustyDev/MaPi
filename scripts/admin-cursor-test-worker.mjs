import assert from 'node:assert/strict';
import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';
import app, { NextgenApplication, ProjectRegistry } from '../worker/phase1-owner.js';
import { initializeOwnerFence } from '../worker/owner-fence.js';
import evaluator from '../src/experiments/keto-sqlite-do/owner-snapshot/evaluator-worker.mjs';
import { projectSnapshot } from '../src/experiments/keto-sqlite-do/owner-snapshot/projection.mjs';
import { installListRevision } from '../src/experiments/keto-sqlite-do/owner-snapshot/list-revision.mjs';
import { decisionPolicy, listPolicyDigest } from '../src/experiments/keto-sqlite-do/owner-snapshot/keto-policy.mjs';
import { decodeProjectAdminList } from '../src/workers/keto-admin/list-client.mjs';
import { classifyEvaluation } from '../src/experiments/keto-sqlite-do/owner-snapshot/split-owner-host.mjs';

export { ProjectRegistry };


const fixture = {
  alpha: { inserted: ['C', 'A', 'B'], pages: [['A', 'B'], ['C']] },
  beta: { inserted: ['C', 'A'], pages: [['A', 'C']] },
  empty: { inserted: [], pages: [[]] },
};
const pageSize = 2;

export class EvaluationLog extends DurableObject {
  #decisions = [];
  record(decision) { this.#decisions.push(decision); }
  take() { return this.#decisions.splice(0); }
}

export class TestEvaluator extends WorkerEntrypoint {
  async fetch(request) {
    const { binding } = await request.clone().json();
    const response = this.env.MAPI_TEST_EVALUATOR_FAILURE === '1'
      ? new Response(null, { status: 503 })
      : await evaluator.fetch(request);
    const result = response.ok ? await response.clone().json() : null;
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

  async activateEarlierPolicy(route) {
    const bytes = new TextEncoder().encode(decisionPolicy('list') + '\n// Earlier fixture policy artifact');
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).toHex();
    installListRevision(this.ctx.storage, route, digest);
  }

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
        if (id !== existingUser) {
          sql.exec(`INSERT INTO users (project_id, id, schema_url, status, created_at, updated_at)
            VALUES (?, ?, ?, 'active', 1, 1)`, project, id, schema);
          sql.exec(`INSERT INTO resource_scope_index (resource_id, resource_kind, project_id, created_at, updated_at)
            VALUES (?, 'user', ?, 1, 1)`, id, project);
        }
        grant(id, 'admin');
      }
    });
  }

  activeGrant(project, user) {
    return this.ctx.storage.sql.exec(`SELECT COUNT(*) AS n FROM authz_assignments
      WHERE project_id = ? AND principal_id = ? AND relation = 'admin' AND revoked_at IS NULL`, project, user).one().n;
  }

  pointProjection(route, userID) {
    const { sql } = this.ctx.storage;
    return projectSnapshot({ prepare: statement => ({ all: (...args) => sql.exec(statement, ...args).toArray() }) }, route, userID);
  }
}

async function provision(env, name, members, memberIds) {
  const origin = `https://${name}.c1.invalid`;
  const registry = env.PROJECT_REGISTRY.getByName('projects');
  const owner = env.NEXTGEN_APPLICATION.getByName(name);
  await registry.reserve(origin, name);
  const { projectId } = await owner.provision(`C1 ${name}`, origin, { projectId: null, origin, objectName: name, generation: 1 });
  await registry.activate(origin, name, projectId);
  const route = { projectId, origin, objectName: name, generation: 1 };
  await owner.arm(route);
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
  const writer = name === 'alpha' ? await login('member-a') : undefined;
  if (writer) memberIds.A = writer.userId;
  await owner.seedAuthority(projectId, [reader.userId, ...(secondReader ? [secondReader.userId] : [])],
    members.map(alias => memberIds[alias]), writer?.userId);
  return { owner, route, reader, ungranted, secondReader, writer, memberIds };
}

function expectDecision(decisions, scoped, actor, expected) {
  const observation = expected ? [{
    project: scoped.route.projectId, principal: actor.userId, action: 'list', decision: expected,
  }] : [];
  assert(JSON.stringify(decisions) === JSON.stringify(observation), `${actor.alias} decision count, scope or outcome`);
}

async function point(env, scoped, actor, expected) {
  const snapshot = await scoped.owner.pointProjection(scoped.route, actor.userId);
  const policyDigest = await listPolicyDigest();
  const binding = { project: scoped.route.projectId, principalType: 'user', principal: actor.userId, action: 'list', route: scoped.route, policyDigest };
  const body = JSON.stringify({ nonce: crypto.randomUUID(), binding, snapshot });
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body))).toHex();
  const response = await env.MAPI_KETO_EVALUATOR.fetch('https://keto-evaluator.internal/check', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body,
  });
  const decision = response.ok ? classifyEvaluation(await response.json(), digest, policyDigest) : 'unavailable';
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

  await alpha.owner.activateEarlierPolicy(alpha.route);
  await page(env, alpha, reader, current, noRows('policy pin changed and reactivated', 409), cases);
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
  async fetch(_request, env) {
    const cases = [], points = [], writeDenials = [];
    try {
      const memberIds = { B: 'user_y_c1_b', C: 'user_z_c1_c' };
      const alpha = await provision(env, 'alpha', fixture.alpha.inserted, memberIds);
      if (env.MAPI_TEST_EVALUATOR_FAILURE === '1') {
        await page(env, alpha, alpha.reader, null, { status: 503, members: [], next: false, decision: 'unavailable' }, cases);
      } else {
        const beta = await provision(env, 'beta', fixture.beta.inserted, memberIds);
        const empty = await provision(env, 'empty', fixture.empty.inserted, memberIds);
        points.push(await point(env, empty, empty.reader, 'allow'));
        points.push(await point(env, alpha, alpha.ungranted, 'deny'));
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
        writeDenials.push(...await checkViewerMutations(env, alpha));
        await checkContinuations(env, alpha, beta, cases);
      }
      return Response.json({ ok: true, cases, points, writeDenials });
    } catch (error) {
      return Response.json({ ok: false, cases, points, writeDenials, error: String(error) }, { status: 500 });
    }
  },
};
