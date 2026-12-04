import assert from 'node:assert/strict';
import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';
import app, { NextgenApplication, ProjectRegistry } from '../worker/phase1-owner.js';
import { initializeOwnerFence } from '../worker/owner-fence.js';
import evaluator from '../src/experiments/keto-sqlite-do/owner-snapshot/evaluator-worker.mjs';
import { projectSnapshot } from '../src/experiments/keto-sqlite-do/owner-snapshot/projection.mjs';
import { classifyEvaluation } from '../src/experiments/keto-sqlite-do/owner-snapshot/split-owner-host.mjs';

export { ProjectRegistry };

const memberIds = { A: 'user_c1_a', B: 'user_c1_b', C: 'user_c1_c' };
const aliases = new Map(Object.entries(memberIds).map(([alias, id]) => [id, alias]));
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
  arm(route) { initializeOwnerFence(this.ctx.storage, route); }

  seedAuthority(project, reader, members) {
    const { sql } = this.ctx.storage;
    this.ctx.storage.transactionSync(() => {
      const schema = sql.exec('SELECT schema_url FROM mapi_project WHERE project_id = ?', project).one().schema_url;
      const grant = (id, role) => sql.exec(`INSERT INTO authz_assignments
        (id, project_id, catalog_id, principal_type, principal_id, object_type, relation, scope_kind, created_at, updated_at)
        VALUES (?, ?, 'cat_sys_1', 'user', ?, 'project', ?, 'project', 1, 1)`, `asgn_${id}`, project, id, role);
      grant(reader, 'viewer');
      for (const id of members) {
        sql.exec(`INSERT INTO users (project_id, id, schema_url, status, created_at, updated_at)
          VALUES (?, ?, ?, 'active', 1, 1)`, project, id, schema);
        sql.exec(`INSERT INTO resource_scope_index (resource_id, resource_kind, project_id, created_at, updated_at)
          VALUES (?, 'user', ?, 1, 1)`, id, project);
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

async function provision(env, name, members) {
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
  await owner.seedAuthority(projectId, reader.userId, members.map(alias => memberIds[alias]));
  return { owner, route, reader, ungranted };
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
  url.searchParams.set('limit', String(pageSize));
  if (previous) url.searchParams.set('page_token', previous);
  const response = await app.fetch(new Request(url, { headers: { cookie: actor.cookie } }), env);
  const text = await response.text();
  const body = text ? JSON.parse(text) : {};
  const ids = body.admins?.map(row => aliases.get(row.user.user_id) ?? 'unexpected') ?? [];
  const continuation = body.next_page_token;
  const decisions = await env.DECISIONS.getByName('c1').take();
  const decision = decisions.length === 1 ? decisions[0].decision : response.status === 404 && decisions.length === 0
    ? 'native denial' : 'missing or multiple decisions';
  const seen = { viewer: actor.alias, status: response.status, members: ids, next: !!continuation, decision };
  cases.push(seen);
  assert.equal(seen.status, expected.status, `${actor.alias} list status`);
  assert.deepEqual(seen.members, expected.members, `${actor.alias} exact ordered membership`);
  assert.equal(seen.next, expected.next, `${actor.alias} list continuation`);
  if (expected.status === 200) assert(Array.isArray(body.admins), `${actor.alias} list shape`);
  expectDecision(decisions, scoped, actor, expected.decision);
  return continuation;
}

async function checkViewerMutations(env, scoped) {
  const { owner, route, reader, ungranted } = scoped;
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

export default {
  async fetch(_request, env) {
    const cases = [], points = [], writeDenials = [];
    try {
      const alpha = await provision(env, 'alpha', fixture.alpha.inserted);
      if (env.MAPI_TEST_EVALUATOR_FAILURE === '1') {
        await page(env, alpha, alpha.reader, null, { status: 503, members: [], next: false, decision: 'unavailable' }, cases);
      } else {
        const beta = await provision(env, 'beta', fixture.beta.inserted);
        const empty = await provision(env, 'empty', fixture.empty.inserted);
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
      }
      return Response.json({ ok: true, cases, points, writeDenials });
    } catch (error) {
      return Response.json({ ok: false, cases, points, writeDenials, error: String(error) }, { status: 500 });
    }
  },
};
