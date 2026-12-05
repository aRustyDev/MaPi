// Loopback preparation only. The product and receipt RPC handlers are imported
// from their respective private candidate entry points.
import product, { NextgenApplication as Application, ProjectRegistry } from '../src/workers/keto-admin/integrated-owner.mjs';
import receiptRelay from '../src/workers/keto-admin/receipt-smoke-proxy.mjs';

export { ProjectRegistry };
export class NextgenApplication extends Application {
  seedReceiptFixtureActor(projectId, userId) {
    if (this.env.MAPI_LOCAL_TEST !== '1') throw Error('Local fixture required');
    this.ctx.storage.sql.exec(`INSERT INTO authz_assignments
      (id, project_id, catalog_id, principal_type, principal_id, object_type, relation, scope_kind, created_at, updated_at)
      VALUES ('asgn_b3_fixture_actor', ?, 'cat_sys_1', 'user', ?, 'project', 'admin', 'project', 1, 1)`, projectId, userId);
  }
}

async function provision(env, run) {
  const origin = `https://a-${run}.keto-admin.invalid`;
  const registry = env.PROJECT_REGISTRY.getByName('projects');
  const owner = env.NEXTGEN_APPLICATION.getByName(`b3-fixture-${run}`);
  const pending = await registry.reserve(origin, `b3-fixture-${run}`);
  const route = { origin, projectId: null, objectName: pending.object_name, generation: pending.generation };
  const { projectId } = await owner.provision('Receipt lifecycle synthetic fixture', origin, route);
  await registry.activate(origin, route.objectName, projectId);
  route.projectId = projectId;

  const email = 'b3-actor@example.test';
  const targetEmail = 'b3-target@example.test';
  const password = `Synthetic-${crypto.randomUUID()}!`;
  const { userId: actor } = await owner.addUser(email, password, route);
  const { userId: target } = await owner.addUser(targetEmail, password, route);
  const { userId: alternate } = await owner.addUser('b3-other@example.test', password, route);
  await owner.seedReceiptFixtureActor(projectId, actor);
  const login = await owner.login(email, password, '192.0.2.1', route);
  if (login.status !== 200 || !login.cookie) throw Error('Synthetic login failed');
  const cookie = login.cookie.split(';', 1)[0];
  const csrf = await owner.session(cookie, 'csrf', '', route);
  if (csrf.status !== 200 || !csrf.data?.csrf_token) throw Error('Synthetic CSRF unavailable');
  return { origin, projectId, actor, target, alternate, targetEmail, cookie, csrf: csrf.data.csrf_token };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (env.MAPI_LOCAL_TEST !== '1' || url.hostname !== '127.0.0.1') return new Response(null, { status: 404 });
    if (url.pathname === '/ready') return new Response(null, { status: 204 });
    if (url.pathname === '/receipt-lifecycle') {
      return receiptRelay.fetch(request, env);
    }
    if (url.pathname === '/check-owner-guard' && request.method === 'POST' && env.MAPI_B3_RECEIPT_LIFECYCLE === '1') {
      const registry = env.PROJECT_REGISTRY.getByName('projects');
      const route = await registry.resolve(env.MAPI_B3_ORIGIN);
      const owner = env.NEXTGEN_APPLICATION.getByName(route.object_name);
      const authority = { origin: route.origin, projectId: route.project_id, objectName: route.object_name, generation: route.generation };
      const command = { action: 'observe', scenario: 'primary' };
      const scope = { actor: env.MAPI_B3_ACTOR, target: env.MAPI_B3_TARGET };
      const checks = await Promise.allSettled([
        owner.receiptLifecycle(authority, '0'.repeat(64), command, scope),
        owner.receiptLifecycle(authority, env.MAPI_B3_OWNER_TOKEN, command, { ...scope, target: scope.actor }),
      ]);
      return new Response(null, { status: checks.every(check => check.status === 'rejected') ? 204 : 500 });
    }
    if (url.pathname === '/setup' && request.method === 'POST' && !env.MAPI_B3_RECEIPT_LIFECYCLE) {
      try {
        const { run } = await request.json();
        if (typeof run !== 'string' || !/^[a-f0-9]{32}$/.test(run)) return new Response(null, { status: 400 });
        return Response.json(await provision(env, run), { headers: { 'cache-control': 'no-store' } });
      } catch {
        return new Response(null, { status: 500 });
      }
    }
    const match = /^\/([a-f0-9]{32})(\/api\/v1\/.*)$/.exec(url.pathname);
    if (!match) return new Response(null, { status: 404 });
    return product.fetch(new Request(`https://a-${match[1]}.keto-admin.invalid${match[2]}${url.search}`, request), env);
  },
};
