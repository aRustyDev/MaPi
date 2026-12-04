// Local workerd only. Never deploy these test controls.
import { NextgenApplication } from '../src/workers/talos-admin/owner.mjs';
import { ProjectRegistry } from '../worker/phase1-owner.js';
import { initializeOwnerFence } from '../worker/owner-fence.js';
import { TalosProject } from '../src/workers/talos/runtime.mjs';
export { ProjectRegistry };
import { KetoLifecycleEvaluator } from '../src/workers/talos-admin/evaluator.mjs';
export class TestOwner extends NextgenApplication {
  arm(route) { initializeOwnerFence(this.ctx.storage, route); }
}
export class TestTalos extends TalosProject {
  #state = 'idle';
  #policyState = 'idle';
  armPolicy() { this.#policyState = 'armed'; }
  policyHeld() { return this.#policyState === 'held'; }
  delayPolicy() {
    if (this.#policyState !== 'armed') return false;
    this.#policyState = 'held';
    return true;
  }
  hold() { this.#state = 'armed'; }
  held() { return this.#state === 'held'; }
  async commitPreparedLifecycle(intent, request) {
    if (this.#state === 'armed') {
      this.#state = 'held';
      await scheduler.wait(1500);
      this.#state = 'idle';
    }
    return super.commitPreparedLifecycle(intent, request);
  }
  audit() { return this.ctx.storage.sql.exec('SELECT operation, principal FROM mapi_lifecycle_audit ORDER BY id').toArray(); }
}
export class TestEvaluator extends KetoLifecycleEvaluator {
  async check(projection) {
    const result = await super.check(projection);
    if (await this.env.TALOS_ADMIN_PROJECTS.getByName(projection.route.projectId).delayPolicy()) await scheduler.wait(1500);
    return result;
  }
}
const origins = ['https://a.talos-admin.invalid', 'https://b.talos-admin.invalid'];
const email = 'one@example.test', password = 'Local-Synthetic-Talos-123!';
const keyPath = '/v2alpha1/admin/issuedApiKeys';
const check = (ok, message) => { if (!ok) throw Error(message); };
const data = result => JSON.parse(new TextDecoder().decode(Uint8Array.fromBase64(result.body)));

export default { async fetch(request, env) {
  try {
    const registry = env.PROJECT_REGISTRY.getByName('projects');
    const setup = new URL(request.url).pathname === '/prepare';
    async function project(index) {
      const origin = origins[index], objectName = index ? 'foreign' : 'application';
      const owner = env.NEXTGEN_APPLICATION.getByName(objectName);
      const route = { projectId: null, origin, objectName, generation: 1 };
      if (setup) {
        await registry.reserve(origin, objectName);
        route.projectId = (await owner.provision('Synthetic lifecycle test', origin, route)).projectId;
        await registry.activate(origin, objectName, route.projectId);
        await owner.addUser(email, password, route);
        await owner.arm(route);
      } else route.projectId = (await registry.resolve(origin)).project_id;
      return { owner, route };
    }
    const a = await project(0), b = await project(1);
    if (setup) return Response.json([a.route.projectId, b.route.projectId]);
    const login = await a.owner.login(email, password, '192.0.2.1', a.route);
    check(login.status === 200 && login.cookie, 'Session login failed');
    const cookie = login.cookie.split(';', 1)[0];
    const session = await a.owner.session(cookie, 'read', '', a.route);
    const proof = await a.owner.session(cookie, 'csrf', '', a.route);
    check(session.status === 200 && proof.status === 200, 'Session proof unavailable');
    const csrf = proof.data.csrf_token, principal = session.data.user_id;
    const token = env.MAPI_TALOS_ADMIN_CONTROL_TOKEN;
    const grant = allowed => a.owner.setTalosLifecycleGrant(a.route, token, principal, 'issue', allowed);
    check(await grant(true), 'Grant setup failed');
    const foreign = await b.owner.login(email, password, '192.0.2.2', b.route);
    check(foreign.status === 200 && foreign.cookie, 'Foreign login failed');
    const foreignSession = await b.owner.session(foreign.cookie.split(';', 1)[0], 'read', '', b.route);
    check(await b.owner.setTalosLifecycleGrant(b.route, token, foreignSession.data.user_id, 'issue', true), 'Foreign grant setup failed');
    const issue = (fixture, requestId, csrfToken = csrf) => fixture.owner.talosLifecycle(fixture.route,
      { project: fixture.route.projectId, method: 'POST', url: keyPath, body: btoa(JSON.stringify({ name: 'fenced-fixture', actor_id: 'fixed-fixture', scopes: ['fixture:read'], ttl: '3600s', request_id: requestId })) }, cookie, csrfToken);
    const id = crypto.randomUUID();
    check((await issue(a, id, 'wrong')).status === 403, 'Invalid CSRF allowed');
    check((await issue(a, undefined)).status === 403, 'Missing request ID allowed');
    check((await issue(b, id)).status === 403, 'Foreign session allowed');
    const issued = await issue(a, id);
    check(issued.status === 201 && data(issued).secret, 'Trusted issue failed: ' + issued.status);
    const replay = await issue(a, id);
    check(replay.status === 201 && !data(replay).secret && data(replay).issued_api_key.key_id === data(issued).issued_api_key.key_id, 'Replay mismatch');
    const talos = env.TALOS_ADMIN_PROJECTS.getByName(a.route.projectId);
    await talos.armPolicy();
    const detached = issue(a, crypto.randomUUID());
    for (let i = 0; i < 80 && !await talos.policyHeld(); i++) await scheduler.wait(10);
    check(await talos.policyHeld(), 'Detached Keto allow did not hold');
    check(await grant(false), 'Grant did not revoke before prepare');
    check((await detached).status === 403, 'Stale Keto allow crossed prepare');
    check(await grant(true), 'Grant did not restore for prepared race');
    await talos.hold();
    const pending = issue(a, crypto.randomUUID());
    for (let i = 0; i < 50 && !await talos.held(); i++) await scheduler.wait(10);
    check(await talos.held(), 'Prepared RPC did not hold');
    check(!await grant(false), 'Grant update crossed pending barrier');
    let logout;
    try { logout = await a.owner.session(cookie, 'logout', csrf, a.route); } catch { /* fail closed */ }
    check(logout?.status !== 204, 'Session invalidation crossed pending barrier');
    check(await a.owner.reconcileTalosLifecycle(a.route, token), 'Talos cancel could not reconcile');
    check(await grant(false), 'Grant did not revoke after reconciliation');
    check((await pending).status === 503, 'Cancelled write arrived after authorization revocation');
    check((await issue(a, id)).status === 403, 'Revoked principal recovered replay');
    const audit = await talos.audit();
    check(audit.length === 1 && audit[0].principal === principal && audit[0].operation === 'issue', 'Audit cardinality or principal mismatch');
    return Response.json({ ok: true });
  } catch (error) { return Response.json({ error: error.message }, { status: 500 }); }
} };
