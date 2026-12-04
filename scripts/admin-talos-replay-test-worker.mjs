// Local, synthetic composition. Never deploy this Worker.
import { TestOwner, ProjectRegistry } from './admin-session-identity-test-worker.mjs';
import { TalosProject } from '../src/workers/talos/runtime.mjs';
export { TestOwner, ProjectRegistry };
export class TestTalos extends TalosProject {
  audit() { this.initialize(); return this.ctx.storage.sql.exec('SELECT operation, principal, key_id FROM mapi_lifecycle_audit ORDER BY id').toArray(); }
  testBadDigest(request, principal, result) {
    const call = this.call;
    this.call = (name, input) => name === 'talos_issue_digest' ? result : call.call(this, name, input);
    try { return this.handleAuthorizedIssue(request, principal); }
    finally { this.call = call; }
  }
}
const check = (value, message) => { if (!value) throw Error(message); };
const body = result => JSON.parse(atob(result.body));
export default { async fetch(_request, env) {
 try {
  const registry = env.PROJECT_REGISTRY.getByName('projects');
  async function setup(name, origin, users) {
   const owner = env.OWNER.getByName(name);
   await registry.reserve(origin, name);
   const projectId = (await owner.provision('Replay fixture', origin, {projectId:null, origin, objectName:name, generation:1})).projectId;
   await registry.activate(origin, name, projectId);
   const route = {projectId, origin, objectName:name, generation:1};
   const created = [];
   for (const [index, email] of users.entries()) created.push(await owner.addUser(email, `Fixture-password-${index}-123!`, route));
   await owner.arm(route);
   const cookies = [];
   for (const [index, email] of users.entries()) {
    await owner.grant(projectId, created[index].userId, `asgn_fixture_${name}_${index}`);
    const login = await owner.login(email, `Fixture-password-${index}-123!`, '192.0.2.1', route);
    check(login.status === 200 && login.cookie, 'fixture login failed');
    cookies.push(login.cookie.split(';', 1)[0]);
   }
   return {owner, route, created, cookies};
  }
  const a = await setup('application', 'https://owner.example', ['one@example.test', 'two@example.test']);
  const b = await setup('foreign', 'https://foreign.example', ['foreign@example.test']);
  const requestId = crypto.randomUUID();
  const request = (route, name = 'replay-fixture') => ({project:route.projectId, method:'POST', url:'/v2alpha1/admin/issuedApiKeys', body:btoa(JSON.stringify({name, actor_id:'synthetic-actor', scopes:['fixture:read'], request_id:requestId, ttl:'3600s'}))});
  // This fixed test allowance is not an Admin or lifecycle policy. The real
  // lifecycle RPC assumes the caller has already authenticated and authorized.
  async function issue(fixture, cookie, input) {
   const identity = await fixture.owner.adminSessionIdentity(cookie, fixture.route);
   if (!identity || identity.projectId !== fixture.route.projectId) return {status:403};
   const fixtureLifecycleAllowed = true;
   if (!fixtureLifecycleAllowed) return {status:403};
   return env.TALOS_PROJECTS.getByName(fixture.route.projectId).handleAuthorizedIssue(input, identity.principalId);
  }
  const talosA = env.TALOS_PROJECTS.getByName(a.route.projectId), talosB = env.TALOS_PROJECTS.getByName(b.route.projectId);
  // Simulate a decoder disagreement with a valid, mutating handler input.
  // No error path may dispatch that handler without the receipt transaction.
  for (const [digest, status] of [[{invalid:true}, 400], [{decode_error:true}, 400], [{}, 503], [null, 503]]) {
   check((await talosA.testBadDigest(request(a.route), a.created[0].userId, digest)).status === status, 'bad digest accepted');
  }
  check((await talosA.audit()).length === 0, 'bad digest produced audit');
  // The test caller drops a complete committed response before observing it.
  const lostResponse = Symbol('lost response');
  let committedLocation;
  async function discardCommittedResponse() {
   const result = await issue(a, a.cookies[0], request(a.route));
   check(result.status === 201 && body(result).secret, 'initial issue failed');
   const location = result.headers?.Location ?? result.headers?.location;
   committedLocation = Array.isArray(location) ? location[0] : location;
   check(typeof committedLocation === 'string' && committedLocation.length > 0, 'committed location missing');
   throw lostResponse;
  }
  let lost = false;
  try { await discardCommittedResponse(); } catch (error) { if (error !== lostResponse) throw error; lost = true; }
  check(lost, 'response was not discarded');
  const committed = await talosA.audit();
  check(committed.length === 1, 'lost response did not commit');
  const id = committed[0].key_id;
  const replay = await issue(a, a.cookies[0], request(a.route));
  check(replay.status === 201 && body(replay).issued_api_key?.key_id === id && !body(replay).secret, 'same-owner replay failed');
  const location = replay.headers?.Location ?? replay.headers?.location;
  check((Array.isArray(location) ? location[0] : location) === committedLocation && committedLocation.endsWith(id), 'replay location changed');
  for (const conflict of [await issue(a, a.cookies[0], request(a.route, 'changed')), await issue(a, a.cookies[1], request(a.route))]) {
   check(conflict.status === 409 && !JSON.stringify(body(conflict)).includes(id) && !body(conflict).secret, 'conflict disclosed a receipt');
   check(!Object.keys(conflict.headers ?? {}).some(name => name.toLowerCase() === 'location'), 'conflict disclosed location');
  }
  const other = await issue(b, b.cookies[0], request(b.route));
  check(other.status === 201 && body(other).secret && body(other).issued_api_key?.key_id !== id, 'other project was not isolated');
  const auditA = await talosA.audit(), auditB = await talosB.audit();
  check(auditA.length === 1 && auditA[0].operation === 'issue' && auditA[0].principal === a.created[0].userId && auditA[0].key_id === id, 'first audit mismatch');
  check(auditB.length === 1 && auditB[0].principal === b.created[0].userId && auditB[0].key_id === body(other).issued_api_key?.key_id, 'foreign audit mismatch');
  return Response.json({ok:true});
 } catch { return Response.json({error:'Replay fixture failed'}, {status:500}); }
}};
