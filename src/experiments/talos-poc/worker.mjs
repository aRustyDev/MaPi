import { TalosProject as Runtime } from '../../workers/talos/runtime.mjs';

export class TalosProject extends Runtime {
  failRotation = false;
  beforeQuery(query) {
    if (this.failRotation && /UPDATE issued_api_keys\s+SET status/i.test(query.statement)) {
      this.failRotation = false;
      throw new Error('Injected rotation failure');
    }
  }
  injectFailure() { this.failRotation = true; }
  countKeys() { this.initialize(); return this.ctx.storage.sql.exec('SELECT count(*) AS count FROM issued_api_keys').one().count; }
  keyStatus(keyId) { this.initialize(); return this.ctx.storage.sql.exec('SELECT status FROM issued_api_keys WHERE key_id = ?', keyId).one().status; }
}
const routes = new Set(['/v2alpha1/admin/issuedApiKeys', '/v2alpha1/admin/apiKeys:verify']);

export default {
  async fetch(request, env) {
    if (!env.PROJECT_A_TOKEN || !env.PROJECT_B_TOKEN || !env.TALOS_HMAC) {
      return new Response('Missing local configuration', { status: 503 });
    }
    const project = request.headers.get('authorization') === `Bearer ${env.PROJECT_A_TOKEN}` ? 'a' :
      request.headers.get('authorization') === `Bearer ${env.PROJECT_B_TOKEN}` ? 'b' : null;
    if (!project) return new Response('Unauthorized', { status: 401 });
    const url = new URL(request.url);
    const object = env.PROJECTS.getByName(project);
    if (env.TALOS_TEST === '1' && request.method === 'GET' && /^\/__test\/key-status\/[a-f0-9-]+$/.test(url.pathname)) return Response.json({ status: await object.keyStatus(url.pathname.split('/').pop()) });
    if (env.TALOS_TEST === '1' && request.method === 'GET' && url.pathname === '/__test/key-count') return Response.json({ count: await object.countKeys() });
    if (env.TALOS_TEST === '1' && request.method === 'POST' && url.pathname === '/__test/fail-rotation') {
      await object.injectFailure(); return new Response(null, { status: 204 });
    }
    const inventory = request.method === 'GET' && (url.pathname === '/v2alpha1/admin/issuedApiKeys' || /^\/v2alpha1\/admin\/issuedApiKeys\/[a-f0-9-]+$/.test(url.pathname));
    if (!inventory && (request.method !== 'POST' || (!routes.has(url.pathname) && !/^\/v2alpha1\/admin\/issuedApiKeys\/[a-f0-9-]+:(rotate|revoke)$/.test(url.pathname)))) return new Response('Not found', { status: 404 });
    const bytes = new Uint8Array(await request.arrayBuffer());
    const result = await object.handle({ project: project, method: request.method, url: inventory ? url.pathname + url.search : url.pathname, body: bytes.toBase64() });
    return new Response(result.status === 204 ? null : Uint8Array.fromBase64(result.body), { status: result.status, headers: result.headers ?? {} });
  },
};
