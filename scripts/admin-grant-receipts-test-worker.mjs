import { setTimeout as delay } from 'node:timers/promises';
import { NextgenApplication, ProjectRegistry } from '../worker/generated/phase1-owner-app.js';
import { handleManagementApp } from '../worker/management-ingress.js';
import { initializeOwnerFence } from '../worker/owner-fence.js';

export { ProjectRegistry };
export class TestOwner extends NextgenApplication {
  arm(route) { initializeOwnerFence(this.ctx.storage, route); }

  seedAdmin(project, user, id) {
    this.ctx.storage.sql.exec("INSERT INTO authz_assignments (id,project_id,catalog_id,principal_type,principal_id,object_type,relation,scope_kind,created_at,updated_at) VALUES (?,?,'cat_sys_1','user',?,'project','admin','project',1800000000000000000,1800000000000000000)", id, project, user);
  }

  grantCounts(project, user) {
    return this.ctx.storage.sql.exec(`SELECT count(*) AS assignments, count(revoked_at) AS revoked,
      (SELECT count(*) FROM events WHERE project_id = ? AND user_id = ? AND event_type = 'authz.granted') AS grants,
      (SELECT count(*) FROM events WHERE project_id = ? AND user_id = ? AND event_type = 'authz.revoked') AS revokes
      FROM authz_assignments WHERE project_id = ? AND principal_type = 'user' AND principal_id = ? AND relation = 'admin'`,
      project, user, project, user, project, user).one();
  }

  receiptCounts() {
    const sql = this.ctx.storage.sql;
    if (!sql.exec("SELECT 1 FROM sqlite_schema WHERE name = 'mapi_grant_receipts'").toArray().length) return 0;
    return sql.exec('SELECT count(*) AS count FROM mapi_grant_receipts').one().count;
  }

  failReceipt(active) {
    this.ctx.storage.sql.exec(active
      ? "CREATE TRIGGER test_fail_receipt BEFORE INSERT ON mapi_grant_receipts BEGIN SELECT RAISE(ABORT, 'Injected receipt failure'); END"
      : 'DROP TRIGGER test_fail_receipt');
  }
}

const noRoute = { fetch: () => new Response(null, { status: 404 }) };
const originFor = name => `https://${name}.grant-receipts.invalid`;
const password = 'Synthetic-Grant-Receipt-9876!';
const must = (condition, message) => { if (!condition) throw Error(message); };

async function makeProject(env, name) {
  const origin = originFor(name);
  const owner = env.NEXTGEN_APPLICATION.getByName(name);
  const registry = env.PROJECT_REGISTRY.getByName('projects');
  await registry.reserve(origin, name);
  const provisional = { projectId: null, origin, objectName: name, generation: 1 };
  const { projectId } = await owner.provision('Grant receipt test', origin, provisional);
  const route = { ...provisional, projectId };
  await registry.activate(origin, name, projectId);
  await owner.arm(route);
  const addUser = async email => (await owner.addUser(email, password, route)).userId;
  const addAdmin = async label => {
    const email = `${label}@example.test`;
    const user = await addUser(email);
    const fixtureGrant = `asgn_fixture_${label}`;
    await owner.seedAdmin(projectId, user, fixtureGrant);
    const login = await owner.login(email, password, '192.0.2.1', route);
    must(login.status === 200 && login.cookie, 'fixture login');
    const cookie = login.cookie.split(';', 1)[0];
    const csrf = await owner.session(cookie, 'csrf', '', route);
    must(csrf.status === 200 && csrf.data?.csrf_token, 'fixture CSRF');
    return { cookie, csrf: csrf.data.csrf_token, fixtureGrant, user };
  };
  return { owner, projectId, origin, addUser, addAdmin };
}

async function requestGrant(env, project, session, key, { user, identifier, grantId, csrf = true, legacy = false } = {}) {
  const method = grantId ? 'DELETE' : 'POST';
  const url = new URL(grantId ? `/api/v1/grants/${grantId}` : '/api/v1/grants', project.origin);
  url.searchParams.set('project_id', project.projectId);
  const headers = { cookie: session.cookie, origin: project.origin, 'content-type': 'application/json' };
  if (csrf) headers['x-zitadel-csrf'] = session.csrf;
  if (!legacy) headers['idempotency-key'] = key;
  const body = grantId ? undefined : JSON.stringify({ relation: 'admin', user: user ? { user_id: user } : { identifier } });
  return handleManagementApp(new Request(url, { method, headers, body }), env, noRoute);
}

async function run(env) {
  const left = await makeProject(env, 'left');
  const right = await makeProject(env, 'right');
  const a = await left.addAdmin('first');
  const b = await left.addAdmin('second');
  const c = await right.addAdmin('foreign');
  const target = await left.addUser('target@example.test');
  const other = await left.addUser('other@example.test');
  const foreign = await right.addUser('target@example.test');
  const key = 'shared-test-key';
  const counts = (p, user) => p.owner.grantCounts(p.projectId, user);
  const expect = async (label, status, response) => {
    must(response.status === status, `${label} received HTTP ${response.status}`);
    return response.text();
  };
  const leftGrant = (session, options, requestKey = key) => requestGrant(env, left, session, requestKey, options);

  await expect('CSRF before create', 403, await leftGrant(a, { user: target, csrf: false }));
  must(await left.owner.receiptCounts() === 0, 'CSRF denial wrote receipt');
  await expect('invalid key', 400, await leftGrant(a, { user: target }, 'bad,key'));
  // Drop the first reply at the caller. The independent replay supplies the result.
  const lostCreate = await leftGrant(a, { user: target });
  must(lostCreate.status === 201, `create commit received HTTP ${lostCreate.status}`);
  await lostCreate.body.cancel();
  const replay = await expect('create replay', 201, await leftGrant(a, { user: target }));
  const { id } = JSON.parse(replay);
  must(replay === await expect('exact create replay', 201, await leftGrant(a, { user: target })), 'replay response changed');
  await expect('changed create', 409, await leftGrant(a, { user: other }));
  await expect('same project different actor', 201, await leftGrant(b, { user: other }));
  await expect('different project', 201, await requestGrant(env, right, c, key, { user: foreign }));
  must((await counts(left, target)).grants === 1 && (await counts(left, target)).assignments === 1, 'duplicated create or audit');
  must((await counts(left, other)).grants === 1 && (await counts(right, foreign)).grants === 1, 'scope did not permit independent writes');

  const beforeDelete = await left.owner.receiptCounts();
  const lostDelete = await leftGrant(a, { grantId: id });
  must(lostDelete.status === 204, 'delete commit');
  await expect('delete replay', 204, await leftGrant(a, { grantId: id }));
  await expect('changed delete', 409, await leftGrant(a, { grantId: b.fixtureGrant }));
  must(await left.owner.receiptCounts() === beforeDelete + 1, 'delete receipt count');
  must((await counts(left, target)).revoked === 1 && (await counts(left, target)).revokes === 1, 'duplicated revoke or audit');

  const beforeMiss = await left.owner.receiptCounts();
  const missing = { identifier: 'missing@example.test' };
  must(await expect('identifier miss', 202, await leftGrant(a, missing, 'identifier-key')) === '', 'identifier miss body');
  const newUser = await left.addUser(missing.identifier);
  must(await expect('identifier miss replay after user creation', 202, await leftGrant(a, missing, 'identifier-key')) === '', 'identifier replay body');
  must(await left.owner.receiptCounts() === beforeMiss + 1, 'identifier miss receipt count');
  must((await counts(left, newUser)).assignments === 0, 'identifier replay created a grant');
  const beforeFault = await left.owner.receiptCounts();
  await left.owner.failNextAudit();
  await expect('audit failure', 500, await leftGrant(a, missing, 'identifier-hit'));
  must(await left.owner.receiptCounts() === beforeFault && (await counts(left, newUser)).assignments === 0, 'audit failure left a grant or receipt');
  await left.owner.failReceipt(true);
  await expect('receipt failure', 500, await leftGrant(a, missing, 'identifier-hit'));
  await left.owner.failReceipt(false);
  must(await left.owner.receiptCounts() === beforeFault && (await counts(left, newUser)).assignments === 0 && (await counts(left, newUser)).grants === 0, 'receipt failure left a grant or audit');
  must(await expect('identifier retry after failures', 202, await leftGrant(a, missing, 'identifier-hit')) === '', 'identifier hit body');
  must(await expect('identifier duplicate', 202, await leftGrant(a, missing, 'identifier-duplicate')) === '', 'identifier duplicate body');
  must((await counts(left, newUser)).assignments === 1 && (await counts(left, newUser)).grants === 1, 'identifier mutation or audit count');

  const revokeActor = async () => expect('administrator revokes actor', 204, await leftGrant(b, { grantId: a.fixtureGrant, legacy: true }));
  if (env.MAPI_KETO_EVALUATOR) {
    const heldTarget = await left.addUser('held@example.test');
    const count = await left.owner.receiptCounts();
    const control = (path, body) => env.MAPI_KETO_EVALUATOR.fetch(
      `https://keto-evaluator.internal/${path}`,
      body ? { method: 'POST', body: JSON.stringify(body) } : undefined,
    );
    must((await control('arm', { principal: a.user })).status === 204, 'arm held evaluator');
    const held = leftGrant(a, { user: heldTarget }, 'held-key');
    try {
      let seen = false;
      for (let attempt = 0; attempt < 100 && !seen; attempt++) {
        seen = (await (await control('state')).json()).seen;
        if (!seen) await delay(50);
      }
      must(seen, 'held evaluator did not observe the admitted write');
      await revokeActor();
    } finally {
      await control('release', {});
    }
    await expect('held mutation after revoke', 404, await held);
    must(await left.owner.receiptCounts() === count, 'held denial left a receipt');
    must((await counts(left, heldTarget)).assignments === 0 && (await counts(left, heldTarget)).grants === 0, 'held denial left a grant or audit');
  } else {
    await revokeActor();
  }
  const afterRevocation = await left.owner.receiptCounts();
  await expect('revoked actor cannot replay', 404, await leftGrant(a, { user: target }));
  await expect('revoked actor cannot mutate', 404, await leftGrant(a, { user: target }, 'new-key'));
  must(await left.owner.receiptCounts() === afterRevocation, 'revoked actor changed receipts');
  must((await counts(left, target)).grants === 1 && (await counts(left, target)).revokes === 1, 'revoked actor affected product audit');
  await expect('administrator restores actor permission', 201, await leftGrant(b, { user: a.user, legacy: true }));
  await expect('no CSRF on receipt replay', 403, await leftGrant(a, { user: target, csrf: false }));
  must(replay === await expect('current actor can replay again', 201, await leftGrant(a, { user: target })), 'scoped receipt changed after permission was restored');
  return { project: { projectId: left.projectId, origin: left.origin }, session: a, key, target, replay, id };
}

export default {
  async fetch(req, env) {
    if (env.MAPI_LOCAL_TEST !== '1' || new URL(req.url).hostname !== '127.0.0.1') return new Response(null, { status: 404 });
    try {
      if (new URL(req.url).pathname === '/ready') return new Response(null, { status: 204 });
      if (new URL(req.url).pathname === '/replay' && req.method === 'POST') {
        const { project, session, key, target, replay, id } = await req.json();
        const grant = await requestGrant(env, project, session, key, { user: target });
        must(grant.status === 201 && await grant.text() === replay, 'create receipt after restart');
        const revoke = await requestGrant(env, project, session, key, { grantId: id });
        must(revoke.status === 204, 'delete receipt after restart');
        return Response.json({ ok: true });
      }
      if (new URL(req.url).pathname === '/run' && req.method === 'POST') return Response.json(await run(env), { headers: { 'cache-control': 'no-store' } });
      return new Response(null, { status: 404 });
    } catch (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }
  },
};
