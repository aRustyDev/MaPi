import { NextgenApplication, ProjectRegistry } from '../worker/generated/phase1-owner-app.js';
import { handleManagementApp } from '../worker/management-ingress.js';
import { initializeOwnerFence } from '../worker/owner-fence.js';

export { ProjectRegistry };
export class TestOwner extends NextgenApplication {
  arm(route) { initializeOwnerFence(this.ctx.storage, route); }

  seedAdmin(project, user, id) {
    this.ctx.storage.sql.exec("INSERT INTO authz_assignments (id,project_id,catalog_id,principal_type,principal_id,object_type,relation,scope_kind,created_at,updated_at) VALUES (?,?,'cat_sys_1','user',?,'project','admin','project',1800000000000000000,1800000000000000000)", id, project, user);
  }

  seedTeam(project, id, name) {
    this.ctx.storage.sql.exec("INSERT INTO teams (project_id,id,name,status,created_at,updated_at) VALUES (?,?,?,'active',1,1)", project, id, name);
  }

  grantCounts(project, principal, type = 'user') {
    const sql = this.ctx.storage.sql;
    const { grants } = sql.exec(`SELECT count(*) AS grants FROM authz_assignments
      WHERE project_id = ? AND (? IS NULL OR (principal_type = ? AND principal_id = ?)) AND relation = 'admin'`,
      project, principal, type, principal).one();
    const { audits } = sql.exec(`SELECT count(*) AS audits FROM events WHERE project_id = ? AND event_type = 'authz.granted'
      AND (? IS NULL OR (json_extract(payload, '$.principal_type') = ? AND json_extract(payload, '$.principal_id') = ?))`,
      project, principal, type, principal).one();
    return { grants, audits, receipts: this.receiptCounts() };
  }

  receiptCounts() {
    const sql = this.ctx.storage.sql;
    if (!sql.exec("SELECT 1 FROM sqlite_schema WHERE name = 'mapi_grant_receipts'").toArray().length) return 0;
    return sql.exec('SELECT count(*) AS count FROM mapi_grant_receipts').one().count;
  }

  receiptScope(project) {
    const sql = this.ctx.storage.sql;
    return sql.exec(`SELECT count(*) AS receipts,
      count(CASE WHEN tenant_origin = (SELECT origin FROM mapi_owner_fence WHERE singleton = 1)
        AND dataset_epoch = (SELECT created_at FROM projects WHERE id = ?) THEN 1 END) AS current,
      count(CASE WHEN owner_generation = (SELECT generation FROM mapi_owner_fence WHERE singleton = 1) THEN 1 END) AS committing
      FROM mapi_grant_receipts WHERE project_id = ?`, project, project).one();
  }

  shiftFixtureDatasetEpoch(project, nanos) {
    this.ctx.storage.sql.exec('UPDATE projects SET created_at = created_at + CAST(? AS INTEGER) WHERE id = ?', nanos, project);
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

async function requestGrant(env, project, session, key, { user, identifier, teamName, grantId, csrf = true, legacy = false } = {}) {
  const method = grantId ? 'DELETE' : 'POST';
  const url = new URL(grantId ? `/api/v1/grants/${grantId}` : '/api/v1/grants', project.origin);
  url.searchParams.set('project_id', project.projectId);
  const headers = { cookie: session.cookie, origin: project.origin, 'content-type': 'application/json' };
  if (csrf) headers['x-zitadel-csrf'] = session.csrf;
  if (!legacy) headers['idempotency-key'] = key;
  const locator = teamName ? { team: { name: teamName } } : { user: user ? { user_id: user } : { identifier } };
  const body = grantId ? undefined : JSON.stringify({ relation: 'admin', ...locator });
  return handleManagementApp(new Request(url, { method, headers, body }), env, noRoute);
}

async function responseDigest(response) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', await response.arrayBuffer())).toHex();
}

async function run(env) {
  const left = await makeProject(env, 'left');
  const right = await makeProject(env, 'right');
  const actor = await left.addAdmin('first');
  const otherActor = await left.addAdmin('second');
  const foreignActor = await right.addAdmin('foreign');
  const target = await left.addUser('target@example.test');
  const otherTarget = await left.addUser('other@example.test');
  const foreignTarget = await right.addUser('target@example.test');
  const key = 'shared-test-key';
  const cases = [];
  const write = { grants: 1, audits: 1, receipts: 1 };
  async function check(label, project, principal, status, dispatch, delta = {}, type = 'user') {
    const before = await project.owner.grantCounts(project.projectId, principal, type);
    const response = await dispatch();
    must(response.status === status, `${label} received HTTP ${response.status}`);
    const after = await project.owner.grantCounts(project.projectId, principal, type);
    for (const name of ['grants', 'audits', 'receipts']) {
      must(after[name] - before[name] === (delta[name] ?? 0), `${label} changed ${name} unexpectedly`);
    }
    const evidence = { label, status, before, after };
    cases.push(evidence);
    return { response, evidence };
  }

  const leftGrant = (options, requestKey = key, session = actor) => requestGrant(env, left, session, requestKey, options);
  await check('missing CSRF', left, target, 403, () => leftGrant({ user: target, csrf: false }));
  await check('invalid key', left, target, 400, () => leftGrant({ user: target }, 'bad,key'));
  const first = await check('keyed ID create', left, target, 201, () => leftGrant({ user: target }), write);
  const firstDigest = await responseDigest(first.response);
  await check('changed body', left, otherTarget, 409, () => leftGrant({ user: otherTarget }));
  await check('independent principal', left, otherTarget, 201, () => leftGrant({ user: otherTarget }, key, otherActor), write);
  const foreign = await check('independent owner', right, foreignTarget, 201,
    () => requestGrant(env, right, foreignActor, key, { user: foreignTarget }), write);
  must(await responseDigest(foreign.response) !== firstDigest, 'foreign owner received original result');

  const legacyTarget = await left.addUser('unkeyed@example.test');
  const legacy = await check('no-key create', left, legacyTarget, 201,
    () => leftGrant({ user: legacyTarget, legacy: true }), { grants: 1, audits: 1 });
  must(/^asgn_[A-Za-z0-9_-]+$/.test((await legacy.response.json()).id), 'ordinary create response contains a grant ID');

  const missing = { identifier: 'missing@example.test' };
  const unresolved = await check('unresolved identifier', left, null, 202, () => leftGrant(missing, 'identifier-key'), { receipts: 1 });
  must(await unresolved.response.text() === '', 'identifier miss body');
  const resolvedTarget = await left.addUser(missing.identifier);
  const resolvedReplay = await check('unresolved replay after identity exists', left, resolvedTarget, 202,
    () => leftGrant({ identifier: `  ${missing.identifier}  ` }, 'identifier-key'));
  must(await resolvedReplay.response.text() === '', 'normalized identifier replay body');
  resolvedReplay.evidence.responseEquivalent = true;

  await left.owner.failNextAudit();
  await check('create audit failure', left, resolvedTarget, 500, () => leftGrant(missing, 'identifier-hit'));
  await left.owner.failReceipt(true);
  try {
    await check('create receipt failure', left, resolvedTarget, 500, () => leftGrant(missing, 'identifier-hit'));
  } finally {
    await left.owner.failReceipt(false);
  }
  const hit = await check('resolved identifier after rollback', left, resolvedTarget, 202, () => leftGrant(missing, 'identifier-hit'), write);
  const duplicate = await check('duplicate identifier', left, resolvedTarget, 202, () => leftGrant(missing, 'identifier-duplicate'), { receipts: 1 });
  must(await hit.response.text() === '' && await duplicate.response.text() === '', 'identifier response discloses outcome');
  hit.evidence.responseEquivalent = true;
  duplicate.evidence.responseEquivalent = true;

  const scopeBefore = await left.owner.receiptScope(left.projectId);
  must(scopeBefore.receipts === scopeBefore.current && scopeBefore.receipts === scopeBefore.committing,
    'receipt was outside the trusted scope or lacked committing generation');
  const nextDatasetTarget = await left.addUser('different-dataset@example.test');
  await left.owner.shiftFixtureDatasetEpoch(left.projectId, 1);
  try {
    await check('independent dataset', left, nextDatasetTarget, 201, () => leftGrant({ user: nextDatasetTarget }), write);
    must((await left.owner.receiptScope(left.projectId)).current === 1, 'prior dataset receipts leaked into the current scope');
  } finally {
    await left.owner.shiftFixtureDatasetEpoch(left.projectId, -1);
  }
  const resumed = await check('original dataset replay', left, target, 201, () => leftGrant({ user: target }));
  must(await responseDigest(resumed.response) === firstDigest, 'original dataset receipt changed');
  resumed.evidence.responseEquivalent = true;

  const team = 'team_fixture_fold';
  const teamKey = 'team-name-key';
  await left.owner.seedTeam(left.projectId, team, 'Fixture Á');
  const teamGrant = await check('keyed team create', left, team, 201, () => leftGrant({ teamName: 'Fixture Á' }, teamKey), write, 'team');
  const teamReplay = await check('canonical team replay', left, team, 201, () => leftGrant({ teamName: '  fIXTURE Á  ' }, teamKey), {}, 'team');
  must(await responseDigest(teamGrant.response) === await responseDigest(teamReplay.response), 'equivalent team locator changed receipt');
  teamReplay.evidence.responseEquivalent = true;
  await check('distinct team locator', left, team, 409, () => leftGrant({ teamName: 'Fixture á' }, teamKey), {}, 'team');

  // The ordinary revoke is fixture setup for current-authority checks. Its
  // caller-supplied key has no receipt effect in this create-only candidate.
  await check('ordinary delete ignores key', left, actor.user, 204, () => leftGrant({ grantId: actor.fixtureGrant }, key, otherActor));
  await check('ordinary delete of revoked grant', left, actor.user, 404, () => leftGrant({ grantId: actor.fixtureGrant }, key, otherActor));
  await check('revoked principal replay', left, target, 404, () => leftGrant({ user: target }));
  await check('revoked principal create', left, otherTarget, 404, () => leftGrant({ user: otherTarget }, 'new-key'));

  const restartTarget = await left.addUser('restart-create@example.test');
  const initial = await check('initial create before restart', left, restartTarget, 201,
    () => leftGrant({ user: restartTarget }, 'restart-key', otherActor), write);
  // The test discards its own response after placing the comparison digest
  // in memory. Its first retry of this key happens after the workerd restart.
  return {
    project: { projectId: left.projectId, origin: left.origin },
    session: otherActor, restartTarget, beforeReplay: initial.evidence.after,
    cases, createDigest: await responseDigest(initial.response),
  };
}

export default {
  async fetch(req, env) {
    const { hostname, pathname } = new URL(req.url);
    if (env.MAPI_LOCAL_TEST !== '1' || hostname !== '127.0.0.1') return new Response(null, { status: 404 });
    try {
      if (pathname === '/ready') return new Response(null, { status: 204 });
      if (pathname === '/run' && req.method === 'POST') return Response.json(await run(env), { headers: { 'cache-control': 'no-store' } });
      if (pathname === '/replay' && req.method === 'POST') {
        const { project, session, restartTarget, beforeReplay, createDigest } = await req.json();
        const replay = await requestGrant(env, project, session, 'restart-key', { user: restartTarget });
        must(replay.status === 201 && await responseDigest(replay) === createDigest, 'create receipt after restart');
        const owner = env.NEXTGEN_APPLICATION.getByName('left');
        const after = await owner.grantCounts(project.projectId, restartTarget, 'user');
        must(after.grants === 1 && after.audits === 1 && after.receipts === beforeReplay.receipts,
          'restarted create has one grant and audit and adds no receipts');
        return Response.json({ label: 'first replay after restart', status: 201, before: beforeReplay, after, responseEquivalent: true });
      }
      return new Response(null, { status: 404 });
    } catch (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }
  },
};
