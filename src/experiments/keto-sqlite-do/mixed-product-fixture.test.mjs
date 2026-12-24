import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMixedProductFixture, loopbackOrigin } from './mixed-product-fixture.mjs';

function relays(interruptedRevoke = false, stale = false) {
  let pendingKey;
  const adminRelay = 'http://127.0.0.1:12345';
  const graphRelay = 'http://127.0.0.1:12346';
  const graphs = new Map();
  const projects = new Map();
  const mutations = [];
  const adminCalls = [];
  let nextProject = 0;
  let nextUser = 0;
  let nextGrant = 0;
  let failMutation = false;
  let failFreshRead = false;
  let badAudit = false;
  const status = (status) => new Response(null, { status });

  async function fetchRequest(url, request) {
    const { method, headers, body } = request;
    const json = typeof body === 'string' ? JSON.parse(body) : undefined;
    if (url.origin === graphRelay) {
      if (url.pathname === '/health') return new Response('ok');
      const key = headers.get('x-keto-fixture-project');
      const graph = graphs.get(key) ?? new Set();
      graphs.set(key, graph);
      if (method === 'PATCH') {
        for (const { action, relation_tuple } of json) {
          const row = JSON.stringify(relation_tuple);
          if (action === 'delete') assert.ok(graph.delete(row));
          else {
            assert.ok(!graph.has(row), 'seed keys are distinct within a graph');
            graph.add(row);
          }
        }
        return status(204);
      }
      assert.equal(url.pathname, '/relation-tuples/check/openapi');
      const rows = Array.from(graph).map((row) => JSON.parse(row));
      return Response.json({ allowed: rows.some((row) => row.relation === 'members' &&
        row.subject_set.object === json.subject_set.object) });
    }

    assert.equal(url.origin, adminRelay);
    if (url.pathname === '/ready') return status(204);
    if (url.pathname === '/control') {
      assert.equal(headers.get('authorization'), 'Bearer control-test-token');
      if (json.action === 'project-token') return Response.json({ result: 'fixture-project-credential' });
      assert.equal(json.action, 'grant-audit');
      const project = Array.from(projects.values()).find(({ origin }) => origin === json.origin);
      const grant = project.grants.get(json.grantId);
      return Response.json({ result: { granted: 1, revoked: badAudit ? 0 : grant.revoked ? 1 : 0 } });
    }
    const [, run, lane, path] = /^\/([a-f0-9]{32})\/([ab])(\/.*)$/.exec(url.pathname);
    const key = run + '-' + lane;
    const origin = 'https://' + lane + '-' + run + '.keto-admin.invalid';
    if (path === '/_mapi/admin/projects') {
      assert.equal(headers.get('authorization'), 'Bearer owner-test-token');
      assert.equal(json.origin, origin);
      const projectId = 'proj_' + ++nextProject;
      projects.set(key, { projectId, origin, grants: new Map(), users: new Map() });
      return Response.json({ projectId, origin });
    }
    const project = projects.get(key);
    if (path === '/_mapi/admin/users') {
      assert.equal(headers.get('authorization'), 'Bearer owner-test-token');
      const userId = 'user_' + ++nextUser;
      project.users.set(json.email, '__Host-zitadel_session=' + userId);
      return Response.json({ userId });
    }
    if (path === '/login') {
      assert.equal(headers.get('origin'), origin);
      return new Response(null, {
        status: 303,
        headers: { 'set-cookie': project.users.get(body.get('email')) + '; Secure; HttpOnly' },
      });
    }
    if (path === '/app') return new Response('<input name="csrf" value="fixture-csrf">');
    if (path === '/logout') return status(303);

    const cookie = headers.get('cookie');
    const userId = cookie?.split('=')[1];
    const grantedIds = () => Array.from(project.grants.values()).filter((grant) => !grant.revoked).map((grant) => grant.userId);
    if (method === 'GET') {
      if (path !== '/api/v1/projects/' + project.projectId + '/admins') return status(403);
      if (!Array.from(project.users.values()).includes(cookie)) return status(401);
      adminCalls.push({ method, userId });
      if (!grantedIds().includes(userId)) return status(failFreshRead ? 503 : 404);
      return Response.json({ admins: grantedIds().map((user_id) => ({ user: { user_id } })) });
    }
    assert.equal(url.searchParams.get('project_id'), project.projectId);
    if (headers.get('authorization') !== 'Bearer fixture-project-credential') {
      assert.equal(headers.get('origin'), origin);
      assert.equal(headers.get('x-zitadel-csrf'), 'fixture-csrf');
      assert.match(headers.get('idempotency-key'), /^[a-f0-9-]{36}$/);
      assert.ok(grantedIds().includes(userId));
      mutations.push(method);
      adminCalls.push({ method, userId });
      if (failMutation) throw Error('simulated lost transport reply');
    }
    if (method === 'POST') {
      assert.equal(path, '/api/v1/grants');
      assert.equal(json.relation, 'admin');
      const id = 'grant_' + ++nextGrant;
      project.grants.set(id, { userId: json.user.user_id, revoked: false });
      return Response.json({ id }, { status: 201 });
    }
    assert.equal(method, 'DELETE');
    const revoked = project.grants.get(path.split('/').at(-1));
    if (interruptedRevoke && !pendingKey) {
      pendingKey = headers.get('idempotency-key');
      revoked.revoked = !stale;
      return status(503);
    }
    if (interruptedRevoke) assert.equal(headers.get('idempotency-key'), pendingKey);
    revoked.revoked = true;
    return status(204);
  }

  const fixture = createMixedProductFixture({
    adminRelay, graphRelay, operatorToken: 'owner-test-token', controlToken: 'control-test-token',
    tuplesPerGraph: 25000, fetchRequest, interruptedRevoke,
  });
  return {
    fixture, graphs, mutations, adminCalls,
    loseMutation: () => { failMutation = true; },
    loseFreshRead: () => { failFreshRead = true; },
    corruptAudit: () => { badAudit = true; },
  };
}

test('limits callers to distinct literal HTTP loopback origins', () => {
  assert.equal(loopbackOrigin('http://127.0.0.1:8787'), 'http://127.0.0.1:8787');
  for (const target of ['http://localhost:8787', 'http://127.0.0.1', 'https://127.0.0.1:8787', 'http://127.0.0.1:8787/admin', 'http://127.0.0.1:8787/?x=1', 'http://2130706433:8787']) {
    assert.throws(() => loopbackOrigin(target), /loopback/);
  }
});

test('drives both private adapters and checks seed counts, mutation order, and audit', async () => {
  const { fixture, graphs, mutations, adminCalls } = relays();
  await fixture.prepareAdmin();
  await fixture.verifyAdminReady();
  await fixture.seedGraphs();
  await fixture.checkIndexedRevocation();
  await fixture.operations.pointCheck();
  await fixture.operations.coldControl();
  await fixture.operations.mutation();
  await fixture.operations.adminList();
  await fixture.operations.mutation();
  assert.deepEqual(mutations, ['POST', 'DELETE']);
  assert.deepEqual(adminCalls.slice(-2).map(({ method }) => method), ['DELETE', 'GET']);
  assert.notEqual(adminCalls.at(-1).userId, adminCalls.at(-2).userId);
  await fixture.verifyAudit();
  assert.equal(await fixture.logout(), true);
  assert.deepEqual(Array.from(graphs.values(), (graph) => graph.size), Array(4).fill(25000));
  const result = fixture.report();
  assert.equal(result.acknowledgedSeedRows, 100000);
  assert.equal(result.adminProjects, 4);
  for (const key of ['firstProductRevocationDenied', 'indexedRevocationDenied', 'auditsVerified']) {
    assert.equal(result[key], 1);
  }
  assert.equal(result.acknowledgeLatency.create.count, 1);
  assert.equal(result.acknowledgeLatency.revoke.count, 1);
  assert.equal(result.acknowledgeLatency.all.count, 2);
  assert.ok(!JSON.stringify(result).includes('test-token'));
});

test('withheld revoke requires the same delegate before, between and after keyed DELETEs', async () => {
  const { fixture, adminCalls } = relays(true);
  await fixture.prepareAdmin();
  await fixture.operations.mutation();
  await fixture.operations.mutation();
  const calls = adminCalls.slice(-5);
  assert.deepEqual(calls.map(c => c.method), ['GET','DELETE','GET','DELETE','GET']);
  assert.equal(calls[0].userId, calls[2].userId);
  assert.equal(calls[0].userId, calls[4].userId);
  assert.notEqual(calls[0].userId, calls[1].userId);
  assert.equal(fixture.report().preRetryDenied, 1);
  assert.equal(fixture.report().preRetryAuditVerified, 1);
  assert.equal(fixture.report().postRetryAuditVerified, 1);
});

test('missing revoke audit stops before an identical retry can hide it', async () => {
  const { fixture, mutations, corruptAudit } = relays(true);
  await fixture.prepareAdmin();
  await fixture.operations.mutation();
  corruptAudit();
  await assert.rejects(fixture.operations.mutation(), /audit/);
  assert.deepEqual(mutations, ['POST', 'DELETE']);
  assert.equal(fixture.report().preRetryDenied, 1);
  assert.equal(fixture.report().preRetryAuditVerified, 0);
  assert.equal(fixture.operations.mutationAvailable(), false);
});

test('a pre-retry allow or unavailable read fails before reconciliation can mask it', async () => {
  for (const stale of [true, false]) {
    const { fixture, mutations, loseFreshRead } = relays(true, stale);
    await fixture.prepareAdmin();
    await fixture.operations.mutation();
    if (!stale) loseFreshRead();
    await assert.rejects(fixture.operations.mutation(), /response/);
    assert.equal(fixture.report().postRevokeAllows, Number(stale));
    assert.equal(fixture.report().productRevocationProbeFailed, 1);
    assert.deepEqual(mutations, ['POST', 'DELETE']);
    assert.equal(fixture.operations.mutationAvailable(), false);
  }
});

test('stops product mutations after an ambiguous failure', async () => {
  const { fixture, mutations, loseMutation } = relays();
  await fixture.prepareAdmin();
  loseMutation();
  await assert.rejects(fixture.operations.mutation(), /transport/);
  await assert.rejects(fixture.operations.mutation(), /state/);
  assert.deepEqual(mutations, ['POST']);
});

test('preserves an acknowledged revoke when the subsequent read is unavailable', async () => {
  const { fixture, mutations, loseFreshRead } = relays();
  await fixture.prepareAdmin();
  await fixture.operations.mutation();
  loseFreshRead();
  await fixture.operations.mutation();
  assert.equal(fixture.operations.mutationAvailable(), false);
  assert.deepEqual(mutations, ['POST', 'DELETE']);
  assert.equal(fixture.report().revokeAcknowledged, 1);
  assert.equal(fixture.report().acknowledgeLatency.revoke.count, 1);
  assert.equal(fixture.report().firstProductRevocationDenied, 0);
  assert.equal(fixture.report().productRevocationProbeFailed, 1);
});
