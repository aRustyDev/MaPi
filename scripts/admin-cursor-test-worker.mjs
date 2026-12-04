import { WorkerEntrypoint } from "cloudflare:workers";
import evaluator from "../src/experiments/keto-sqlite-do/owner-snapshot/evaluator-worker.mjs";
export class TestEvaluator extends WorkerEntrypoint { fetch(request) { return this.env.MAPI_TEST_EVALUATOR_FAILURE === "1" ? new Response(null, {status:503}) : evaluator.fetch(request); } }
import { NextgenApplication, ProjectRegistry } from '../worker/generated/phase1-owner-app.js';
import { initializeOwnerFence, freezeOwnerFence } from '../worker/owner-fence.js';
export { ProjectRegistry };
export class TestOwner extends NextgenApplication {
  arm(route) { initializeOwnerFence(this.ctx.storage, route); }
  freeze(route) { freezeOwnerFence(this.ctx.storage, route, 'test-move'); }
  breakRevision() { this.ctx.storage.sql.exec('DROP TRIGGER mapi_admin_revision_authz_assignments_insert'); }
  revisionExists() { return this.ctx.storage.sql.exec("SELECT count(*) AS n FROM sqlite_schema WHERE type='table' AND name='mapi_admin_list_revision'").one().n; }
  touchPolicy() { this.ctx.storage.sql.exec("UPDATE authz_relations SET relation=relation WHERE catalog_id='cat_sys_1' AND rowid=(SELECT min(rowid) FROM authz_relations WHERE catalog_id='cat_sys_1')"); }
  unrelatedGrant(project, user) {
    this.ctx.storage.sql.exec("INSERT INTO authz_assignments (id,project_id,catalog_id,principal_type,principal_id,object_type,relation,scope_kind,created_at,updated_at) VALUES ('asgn_nonadmin',?,'cat_sys_1','user',?,'project','viewer','project',1800000000000000000,1800000000000000000)",project,user);
  }
  removeUnrelated(project) { this.ctx.storage.sql.exec("DELETE FROM authz_assignments WHERE project_id=? AND id='asgn_nonadmin'",project); }
  revokeGrant(project, id) {
    this.ctx.storage.sql.exec("UPDATE authz_assignments SET revoked_at=1800000000000000001 WHERE id=? AND project_id=?", id, project);
  }
  grant(project, user, id) {
    this.ctx.storage.sql.exec("INSERT INTO authz_assignments (id,project_id,catalog_id,principal_type,principal_id,object_type,relation,scope_kind,created_at,updated_at) VALUES (?,?,'cat_sys_1','user',?,'project','admin','project',1800000000000000000,1800000000000000000)", id, project, user);
  }
}
const check = (v, message) => { if (!v) throw Error(message); };
const rejects = async fn => { try { await fn(); } catch { return; } throw Error('expected unavailable'); };
export default { async fetch(_request, env) {
 try {
  const origin = 'https://owner.example', registry = env.PROJECT_REGISTRY.getByName('projects');
  let owner = env.OWNER.getByName('application');
  await registry.reserve(origin, 'application');
  const projectId = (await owner.provision('Identity test', origin, {projectId:null, origin, objectName:'application', generation:1})).projectId;
  await registry.activate(origin, 'application', projectId);
  const route = {projectId, origin, objectName:'application', generation:1};
  const foreignOrigin = 'https://foreign.example', foreign = env.OWNER.getByName('foreign');
  await registry.reserve(foreignOrigin, 'foreign');
  const foreignProject = (await foreign.provision('Foreign test', foreignOrigin, {projectId:null, origin:foreignOrigin, objectName:'foreign', generation:1})).projectId;
  await registry.activate(foreignOrigin, 'foreign', foreignProject);
  const foreignRoute = {projectId:foreignProject, origin:foreignOrigin, objectName:'foreign', generation:1};
  await foreign.addUser('foreign@example.test', 'Password-foreign-123!', foreignRoute);
  await foreign.arm(foreignRoute);
  const foreignLogin = await foreign.login('foreign@example.test', 'Password-foreign-123!', '192.0.2.2', foreignRoute);
  check(foreignLogin.status === 200 && foreignLogin.cookie, 'foreign login failed');
  const foreignCookie = foreignLogin.cookie.split(';', 1)[0];
  const first = await owner.addUser('first@example.test', 'Password-first-123!', route);
  const second = await owner.addUser('second@example.test', 'Password-second-123!', route);
  const ordinary = await owner.addUser('ordinary@example.test', 'Password-ordinary-123!', route);
  await owner.arm(route);
  const login = async (name, password) => { const r = await owner.login(name, password, '192.0.2.1', route); check(r.status === 200 && r.cookie, 'login failed'); return r.cookie.split(';', 1)[0]; };
  const a = await login('first@example.test', 'Password-first-123!');
  const b = await login('second@example.test', 'Password-second-123!');
  const c = await login('ordinary@example.test', 'Password-ordinary-123!');
  const denied = await owner.handleRequest({method:'GET',url:`${origin}/api/v1/projects/${projectId}/admins?limit=1`,headers:{cookie:[c]},body:'',peer:'127.0.0.1'},route);
  check(denied.status>=400 && await owner.revisionExists()===0, 'unauthorized preflight changed schema');
  await owner.grant(projectId, first.userId, 'asgn_fixture_a');
  await owner.grant(projectId, second.userId, 'asgn_fixture_b');
  const list = async (cookie, query='', id=projectId, limit=1) => owner.handleRequest({method:'GET',url:`${origin}/api/v1/projects/${id}/admins?limit=${limit}${query}`,headers:{cookie:[cookie]},body:'',peer:'127.0.0.1'},route);
  const parse = r => JSON.parse(new TextDecoder().decode(Uint8Array.fromBase64(r.body)));
  const firstPage=await list(a);
  if (env.MAPI_TEST_EVALUATOR_FAILURE === '1') { check(firstPage.status === 503, 'evaluator failure did not fail closed'); return Response.json({ok:true}); }
  check(firstPage.status===200, `first list ${firstPage.status}`); const firstData=parse(firstPage); check(firstData.admins.length===1 && firstData.next_page_token, 'first page');
  let token=firstData.next_page_token;
  const next=await list(a,`&page_token=${encodeURIComponent(token)}`); check(next.status===200 && parse(next).admins.length===1 && !parse(next).next_page_token, 'second page');
  const ids=[firstData.admins[0].user.user_id,parse(next).admins[0].user.user_id].sort(); check(JSON.stringify(ids)===JSON.stringify([first.userId,second.userId].sort()), 'wrong paginated admins');
  check((await list(a,`&page_token=${encodeURIComponent(token+'x')}`)).status===400, 'tampered cursor');
  check((await list(c)).status>=400, 'ungranted principal');
  check((await list(a,`&page_token=${encodeURIComponent(token)}`,foreignProject)).status>=400, 'foreign project');
  check((await list(a,`&page_token=${encodeURIComponent(token)}`,projectId,2)).status===400, 'page limit cursor replay');
  const changedViewer=await list(b,`&page_token=${encodeURIComponent(token)}`); check(changedViewer.status===400, 'viewer cursor replay');
  try { await owner.evict(); } catch {}
  owner = env.OWNER.getByName('application');
  check((await list(a,`&page_token=${encodeURIComponent(token)}`)).status===400, 'evicted cursor accepted');
  const restarted=await list(a); check(restarted.status===200 && parse(restarted).next_page_token, 'fresh list after eviction'); token=parse(restarted).next_page_token;
  await owner.touchPolicy(); const policyStale=await list(a,`&page_token=${encodeURIComponent(token)}`); check(policyStale.status===409 && parse(policyStale).code==='mapi.admin_list_restart', 'policy revision cursor');
  const afterPolicy=await list(a); const policyToken=parse(afterPolicy).next_page_token;
  await owner.unrelatedGrant(projectId, ordinary.userId); await owner.removeUnrelated(projectId); const reverted=await list(a,`&page_token=${encodeURIComponent(policyToken)}`); check(reverted.status===409 && parse(reverted).code==='mapi.admin_list_restart', 'reverted graph cursor');
  const afterRevert=await list(a); const tokenAfterRevert=parse(afterRevert).next_page_token;
  await owner.unrelatedGrant(projectId, ordinary.userId); const graphStale=await list(a,`&page_token=${encodeURIComponent(tokenAfterRevert)}`); check(graphStale.status===409 && parse(graphStale).code==='mapi.admin_list_restart', 'changed graph cursor');
  const refreshed=await list(a); const renewed=parse(refreshed).next_page_token; check(refreshed.status===200 && renewed, 'fresh cursor after graph change');
  await owner.revokeGrant(projectId, 'asgn_fixture_b'); const stale=await list(a,`&page_token=${encodeURIComponent(renewed)}`); check(stale.status===409 && parse(stale).code==='mapi.admin_list_restart', 'stale cursor');
  await owner.grant(projectId, second.userId, 'asgn_fixture_c');
  await owner.revokeGrant(projectId, 'asgn_fixture_a');
  check((await list(a)).status>=400, 'revoked actor admitted');
  await owner.breakRevision(); check((await list(b)).status===503, 'damaged revision schema did not fail closed');
  await owner.freeze(route); check((await list(b)).status===503, 'frozen owner admitted list');
  return Response.json({ok:true});
 } catch (e) { return Response.json({error:String(e)}, {status:500}); }
}};
