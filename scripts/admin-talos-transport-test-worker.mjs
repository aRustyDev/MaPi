// Local workerd fixture only; synthetic allowance is not lifecycle policy. Never deploy.
import { TestOwner, ProjectRegistry } from './admin-session-identity-test-worker.mjs';
import { TalosProject } from '../src/workers/talos/runtime.mjs';
export { ProjectRegistry };
export class LossOwner extends TestOwner {
  saveFixture(fixture) { return this.ctx.storage.put('loss-fixture', fixture); }
  fixture() { return this.ctx.storage.get('loss-fixture'); }
}
export class LossTalos extends TalosProject {
  audit() { this.initialize(); return this.ctx.storage.sql.exec('SELECT operation, principal, key_id FROM mapi_lifecycle_audit ORDER BY id').toArray(); }
}
export default { async fetch(request, env) {
  if (env.MAPI_LOCAL_TEST !== '1' || request.method !== 'POST' || request.headers.get('x-fixture-token') !== env.LOSS_FIXTURE_TOKEN) return new Response(null, {status:404});
  let stage = 'owner';
  try {
    const owner = env.OWNER.getByName('application'), registry = env.PROJECT_REGISTRY.getByName('projects');
    const path = new URL(request.url).pathname;
    if (path === '/setup') {
      const origin = 'https://owner.example', name = 'application';
      await registry.reserve(origin, name);
      const projectId = (await owner.provision('Replay fixture', origin, {projectId:null, origin, objectName:name, generation:1})).projectId;
      await registry.activate(origin, name, projectId);
      const route = {projectId, origin, objectName:name, generation:1};
      const user = await owner.addUser('one@example.test', 'Fixture-password-0-123!', route);
      await owner.arm(route);
      await owner.grant(projectId, user.userId, 'asgn_fixture_a');
      const login = await owner.login('one@example.test', 'Fixture-password-0-123!', '192.0.2.1', route);
      if (login.status !== 200 || !login.cookie) throw Error('Login failed');
      await owner.saveFixture({route, cookie:login.cookie.split(';', 1)[0], principal:user.userId, requestId:crypto.randomUUID()});
      return new Response(null, {status:204});
    }
    stage = 'fixture';
    const fixture = await owner.fixture();
    if (!fixture || path !== '/issue') return new Response(null, {status:404});
    stage = 'identity';
    const identity = await owner.adminSessionIdentity(fixture.cookie, fixture.route);
    if (!identity || identity.projectId !== fixture.route.projectId || identity.principalId !== fixture.principal) return new Response(null, {status:403});
    const object = env.TALOS_PROJECTS.getByName(fixture.route.projectId);
    const input = { project:fixture.route.projectId, method:'POST', url:'/v2alpha1/admin/issuedApiKeys', body:btoa(JSON.stringify({name:'loss-fixture', actor_id:'synthetic-actor', scopes:['fixture:read'], request_id:fixture.requestId, ttl:'3600s'})) };
    const before = await object.audit();
    stage = 'issue';
    const result = await object.handleAuthorizedIssue(input, identity.principalId);
    stage = 'audit';
    const audit = await object.audit();
    if (result.status !== 201 || audit.length !== 1 || audit[0].principal !== fixture.principal || audit[0].operation !== 'issue') throw Error('Issue or audit failed');
    stage = 'payload';
    const payload = JSON.parse(atob(result.body));
    const rawLocation = result.headers?.Location ?? result.headers?.location;
    const location = Array.isArray(rawLocation) ? rawLocation[0] : rawLocation;
    if (payload.issued_api_key?.key_id !== audit[0].key_id || !location?.endsWith(audit[0].key_id) || !!payload.secret !== (before.length === 0)) throw Error('Replay mismatch');
    if (before.length === 0) await owner.saveFixture({ ...fixture, originalLocation: location });
    else if (location !== fixture.originalLocation) throw Error('Replay location changed');
    return Response.json({keyId:audit[0].key_id, location, hasSecret:!!payload.secret}, {status:201});
  } catch { console.error('fixture failed at', stage); return new Response(null, {status:500}); }
} };
