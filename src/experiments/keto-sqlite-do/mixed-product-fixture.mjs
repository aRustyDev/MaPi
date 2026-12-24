import { randomUUID } from 'node:crypto';
import { MixedLoadFailure, latencySummary } from './mixed-scheduler.mjs';
import { scopes as lanes } from './mixed-product-manifest.mjs';
const [hot, ...cold] = lanes;
const checkPath = '/relation-tuples/check/openapi';
const grantPath = '/api/v1/grants';
const subject = (object) => ({ namespace: 'User', object });
const tuple = (namespace, object, relation, subject_set) => ({ namespace, object, relation, subject_set });
const membership = (user) => tuple('Group', 'staff', 'members', subject(user));
const file = 'mixed-design';

export function loopbackOrigin(value) {
  const url = new URL(value);
  if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || !url.port ||
      (value !== url.origin && value !== url.origin + '/')) {
    throw new Error('an explicit HTTP loopback relay port is required');
  }
  return url.origin;
}

function requireStatus(response, ...expected) {
  if (!expected.includes(response.status)) {
    void response.body?.cancel().catch(() => {});
    throw new MixedLoadFailure('response');
  }
  return response;
}

async function consumeStatus(response, ...expected) {
  await requireStatus(response, ...expected).body?.cancel();
}

function scopedId(value, prefix) {
  if (typeof value !== 'string' || !new RegExp('^' + prefix + '_[A-Za-z0-9_-]+$').test(value)) {
    throw new Error('invalid fixture identity');
  }
  return value;
}

async function exactAdmins(response, expected) {
  const result = await requireStatus(response, 200).json();
  if (!Array.isArray(result.admins) || result.next_page_token) throw new MixedLoadFailure('membership');
  const ids = result.admins.map(({ user }) => scopedId(user?.user_id, 'user')).sort().join(',');
  if (!expected.some((members) => members.slice().sort().join(',') === ids)) {
    throw new MixedLoadFailure('membership');
  }
}

// The same synthetic lanes identify the indexed graphs and the paired product
// projects. Each service remains authoritative for its own fixtures.
export function createMixedProductFixture({ adminRelay, graphRelay, operatorToken, controlToken, tuplesPerGraph, fetchRequest = fetch, interruptedRevoke = false }) {
  const adminOrigin = loopbackOrigin(adminRelay);
  const graphOrigin = loopbackOrigin(graphRelay);
  if (adminOrigin === graphOrigin || [operatorToken, controlToken].some((token) => typeof token !== 'string' || !token) ||
      !Number.isInteger(tuplesPerGraph) || tuplesPerGraph < 4 || tuplesPerGraph > 25000) {
    throw new Error('invalid mixed fixture configuration');
  }
  const run = randomUUID().replaceAll('-', '');
  const tenantRuns = [run, randomUUID().replaceAll('-', '')];
  const projects = new Map();
  const fixture = { run, adminProjects: 0, indexedGraphs: 0, acknowledgedSeedRows: 0 };
  const outcomes = { createAcknowledged: 0, revokeAcknowledged: 0, firstProductRevocationDenied: 0, indexedRevocationDenied: 0, productRevocationProbeFailed: 0, postRevokeAllows: 0, auditsVerified: 0, preRetryAuditVerified: 0, postRetryAuditVerified: 0 };
  const samples = { create: [], revoke: [] };

  function pathFor(scope, path) {
    const [, tenant, project] = /^t([01])p([01])$/.exec(scope);
    const label = project === '0' ? 'a' : 'b';
    return '/' + tenantRuns[Number(tenant)] + '/' + label + path;
  }

  function projectOrigin(scope) {
    const [, runId, label] = pathFor(scope, '').split('/');
    return 'https://' + label + '-' + runId + '.keto-admin.invalid';
  }

  async function send(origin, path, { method = 'GET', headers, json, body, operation } = {}) {
    const outgoing = new Headers(headers);
    if (json !== undefined) outgoing.set('content-type', 'application/json');
    try {
      return await fetchRequest(new URL(path, origin), {
        method,
        headers: outgoing,
        body: json === undefined ? body : JSON.stringify(json),
        redirect: 'manual',
        signal: AbortSignal.timeout(30000),
      }, operation); // local observer metadata only, never sent as a header
    } catch (error) {
      throw new MixedLoadFailure(error?.name === 'TimeoutError' ? 'timeout' : 'transport');
    }
  }

  const admin = (scope, path, options) => send(adminOrigin, pathFor(scope, path), options);
  const control = (json) => send(adminOrigin, '/control', {
    method: 'POST', headers: { authorization: 'Bearer ' + controlToken }, json,
  });
  const operator = { authorization: 'Bearer ' + operatorToken };

  function projectGrants(project, grant = '') {
    return grantPath + (grant ? '/' + encodeURIComponent(grant) : '') + '?project_id=' + encodeURIComponent(project.id);
  }

  function projectAdminList(project, headers, operation, projectId = project.id) {
    return admin(project.scope, '/api/v1/projects/' + encodeURIComponent(projectId) + '/admins', { headers, operation });
  }

  async function createGrant(project, userId, headers) {
    const response = requireStatus(await admin(project.scope, projectGrants(project), {
      method: 'POST', headers, operation:'grant', json: { relation: 'admin', user: { user_id: userId } },
    }), 201);
    const { id } = await response.json();
    if (typeof id !== 'string' || !id || id.length > 256) throw new Error('invalid grant locator');
    return id;
  }

  async function provisionUser(scope) {
    const email = 'keto-mixed-' + randomUUID() + '@example.test';
    const password = 'Example-' + randomUUID() + '!';
    const created = requireStatus(await admin(scope, '/_mapi/admin/users', {
      method: 'POST', headers: operator, json: { email, password },
    }), 200);
    const id = scopedId((await created.json()).userId, 'user');
    const origin = projectOrigin(scope);
    const login = requireStatus(await admin(scope, '/login', {
      method: 'POST', headers: { origin }, body: new URLSearchParams({ email, password }),
    }), 303);
    const session = login.headers.getSetCookie().find((value) => value.startsWith('__Host-zitadel_session='));
    if (!session || !/; Secure(?:;|$)/i.test(session) || !/; HttpOnly(?:;|$)/i.test(session)) {
      throw new Error('synthetic session is unavailable');
    }
    const cookie = session.split(';', 1)[0];
    const app = requireStatus(await admin(scope, '/app', { headers: { cookie } }), 200);
    const csrf = (await app.text()).match(/name="csrf" value="([A-Za-z0-9_-]+)"/)?.[1];
    if (!csrf) throw new Error('synthetic CSRF token is unavailable');
    return { id, headers: { cookie, origin, 'sec-fetch-site': 'same-origin', 'x-zitadel-csrf': csrf } };
  }

  async function prepareAdmin() {
    requireStatus(await send(adminOrigin, '/ready'), 204);
    for (const scope of lanes) {
      const origin = projectOrigin(scope);
      const created = requireStatus(await admin(scope, '/_mapi/admin/projects', {
        method: 'POST', headers: operator, json: { name: 'Mixed Keto Admin ' + scope, origin },
      }), 200);
      const record = await created.json();
      if (record.origin !== origin) throw new Error('unexpected fixture origin');
      const project = { scope, origin, id: scopedId(record.projectId, 'proj') };
      if (Array.from(projects.values()).some((candidate) => candidate.id === project.id)) {
        throw new Error('fixture projects are not independent');
      }
      projects.set(scope, project);
      project.actor = await provisionUser(scope);
      const { result: credential } = await requireStatus(await control({ action: 'project-token', origin }), 200).json();
      if (typeof credential !== 'string' || !credential) throw new Error('synthetic bootstrap unavailable');
      await createGrant(project, project.actor.id, { authorization: 'Bearer ' + credential });
      fixture.adminProjects++;
    }
    projects.get(hot).delegate = await provisionUser(hot);
  }

  function graph(scope, path, method, json) {
    return send(graphOrigin, path, { method, headers: { 'x-keto-fixture-project': run + '-' + scope }, json });
  }

  async function patch(scope, action, rows) {
    const deltas = rows.map((relation_tuple) => ({ action, relation_tuple }));
    requireStatus(await graph(scope, '/admin/relation-tuples', 'PATCH', deltas), 204);
  }

  async function check(scope, user, allowed) {
    const response = await graph(scope, checkPath, 'POST', tuple('File', file, 'view', subject(user)));
    if ((await requireStatus(response, 200).json()).allowed !== allowed) {
      throw new MixedLoadFailure('decision');
    }
  }

  async function seedGraphs() {
    requireStatus(await send(graphOrigin, '/health'), 200);
    for (const scope of lanes) {
      const rows = [
        tuple('File', file, 'parents', { namespace: 'Folder', object: 'root' }),
        tuple('Folder', 'root', 'viewers', { namespace: 'Group', object: 'staff', relation: 'members' }),
        membership('stable'), membership('revoked'),
      ];
      while (rows.length < tuplesPerGraph) {
        rows.push(tuple('File', 'unrelated-' + rows.length, 'owners', subject('nobody')));
      }
      for (let start = 0; start < rows.length; start += 250) {
        const batch = rows.slice(start, start + 250);
        await patch(scope, 'insert', batch);
        fixture.acknowledgedSeedRows += batch.length;
      }
      fixture.indexedGraphs++;
      await check(scope, 'stable', true);
    }
  }

  let grantId;
  let midWrite = false;
  let writeRevision = 0;
  let writeFailed = false;
  let coldIndex = 0;
  const auditSamples = new Map();

  async function verifyAdminReady() {
    for (const project of projects.values()) {
      await exactAdmins(await projectAdminList(project, project.actor.headers,
        project.scope === hot ? 'hot' : 'neighbor'), [[project.actor.id]]);
    }
    const project = projects.get(hot);
    for (const scope of [cold[0], cold[1]]) {
      const foreign = projects.get(scope);
      await consumeStatus(await projectAdminList(project, project.actor.headers,
        scope === cold[0] ? 'foreign-project' : 'foreign-tenant', foreign.id), 403, 404);
      await consumeStatus(await projectAdminList(foreign, {
        ...foreign.actor.headers, cookie: project.actor.headers.cookie,
      }, 'wrong-session'), 401, 403, 404);
    }
  }

  async function adminList(operation = 'recovered') {
    const project = projects.get(hot);
    const revision = writeRevision;
    const overlapped = midWrite;
    const response = await projectAdminList(project, project.actor.headers, operation);
    const baseline = [project.actor.id];
    const delegated = [project.actor.id, project.delegate.id];
    const expected = overlapped || midWrite || revision !== writeRevision || writeFailed
      ? [baseline, delegated] : [grantId ? delegated : baseline];
    await exactAdmins(response, expected);
  }

  async function delegateDenial(project, operation) {
    const response = await projectAdminList(project, project.delegate.headers, operation);
    if (response.status === 200) outcomes.postRevokeAllows++;
    await consumeStatus(response, 403, 404);
  }

  // Product-owner audit readback, independent of diagnostic telemetry. Do
  // not export the grant identifier or any audit row contents to the report.
  async function verifyRevocationAudit(project, id) {
    const response = await control({ action: 'grant-audit', origin: project.origin, grantId: id });
    const { result } = await requireStatus(response, 200).json();
    if (result?.granted !== 1 || result?.revoked !== 1) throw new MixedLoadFailure('audit');
  }

  async function mutation() {
    if (writeFailed) throw new MixedLoadFailure('state');
    const project = projects.get(hot);
    const headers = { ...project.actor.headers, 'idempotency-key': randomUUID() };
    midWrite = true;
    try {
      const started = performance.now();
      if (!grantId) {
        grantId = await createGrant(project, project.delegate.id, headers);
        samples.create.push(performance.now() - started);
        outcomes.createAcknowledged++;
        if (outcomes.createAcknowledged === 1 || outcomes.createAcknowledged % 100 === 0) {
          auditSamples.set(grantId, { granted: 1, revoked: 0 });
        }
      } else {
        const revoked = grantId;
        const remove = operation => admin(hot, projectGrants(project, revoked), { method: 'DELETE', headers, operation });
        if (interruptedRevoke) {
          // An already-invalid session cannot witness a loss of authority.
          await exactAdmins(await projectAdminList(project, project.delegate.headers, 'delegate-before'),
            [[project.actor.id, project.delegate.id]]);
          const lost = requireStatus(await remove('withheld'), 503);
          if ((await lost.arrayBuffer()).byteLength) throw new MixedLoadFailure('response');
          try {
            await delegateDenial(project, 'pre-retry');
            outcomes.preRetryDenied = 1;
          } catch (error) {
            outcomes.productRevocationProbeFailed++;
            throw error;
          }
          await verifyRevocationAudit(project, revoked);
          outcomes.preRetryAuditVerified = 1;
        }
        requireStatus(await remove(interruptedRevoke ? 'reconcile' : 'revoke'), 204);
        if (interruptedRevoke) {
          await verifyRevocationAudit(project, revoked);
          outcomes.postRetryAuditVerified = 1;
        }
        samples.revoke.push(performance.now() - started);
        outcomes.revokeAcknowledged++;
        grantId = undefined;
        writeRevision++;
        midWrite = false;
        if (auditSamples.has(revoked)) auditSamples.get(revoked).revoked = 1;
        if (outcomes.firstProductRevocationDenied === 0) {
          try {
            await delegateDenial(project, 'post-retry');
            outcomes.firstProductRevocationDenied++;
          } catch {
            // The revoke already acknowledged. Stop subsequent writes while
            // preserving its successful latency and the failed proof.
            outcomes.productRevocationProbeFailed++;
            writeFailed = true;
          }
        }
        return;
      }
      writeRevision++;
    } catch (error) {
      writeFailed = true;
      throw error;
    } finally {
      midWrite = false;
    }
  }

  async function verifyAudit() {
    const project = projects.get(hot);
    for (const [id, expected] of auditSamples) {
      const response = await control({ action: 'grant-audit', origin: project.origin, grantId: id });
      const { result } = await requireStatus(response, 200).json();
      if (result?.granted !== expected.granted || result?.revoked !== expected.revoked) {
        throw new Error('unexpected product audit counts');
      }
      outcomes.auditsVerified++;
    }
    await adminList('owner-after');
    const controlProject = projects.get(cold[1]);
    await exactAdmins(await projectAdminList(controlProject, controlProject.actor.headers, 'neighbor-after'), [[controlProject.actor.id]]);
  }

  async function checkIndexedRevocation() {
    await patch(hot, 'delete', [membership('revoked')]);
    await Promise.all([check(hot, 'revoked', false), check(cold[1], 'revoked', true)]);
    outcomes.indexedRevocationDenied++;
    await patch(hot, 'insert', [membership('revoked')]);
  }

  async function logout() {
    const sessions = Array.from(projects.values()).flatMap((project) =>
      [project.actor, project.delegate].filter(Boolean).map((user) => ({ project, user })));
    const results = await Promise.allSettled(sessions.map(async ({ project, user }) => {
      const { cookie, origin, 'x-zitadel-csrf': csrf } = user.headers;
      requireStatus(await admin(project.scope, '/logout', {
        method: 'POST', headers: { cookie, origin }, body: new URLSearchParams({ csrf }),
      }), 303);
    }));
    return results.every(({ status }) => status === 'fulfilled');
  }

  function report() {
    const acknowledgeLatency = {
      create: latencySummary(samples.create),
      revoke: latencySummary(samples.revoke),
      all: latencySummary([...samples.create, ...samples.revoke]),
    };
    return { ...fixture, ...outcomes, acknowledgeLatency };
  }

  return {
    prepareAdmin, seedGraphs, verifyAdminReady, verifyAudit, checkIndexedRevocation, logout, report,
    operations: {
      pointCheck: () => check(hot, 'stable', true),
      adminList, mutation, mutationAvailable: () => !writeFailed,
      coldControl: () => check(cold[coldIndex++ % cold.length], 'stable', true),
    },
  };
}
