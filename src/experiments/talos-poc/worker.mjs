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

  // Hold automatic batches in the loopback harness so pending work crosses a restart.
  lastUsedSchedules = 0;
  failSchedule = false;

  async scheduleLastUsed() {
    this.lastUsedSchedules++;
    if (this.failSchedule) {
      this.failSchedule = false;
      throw new Error('Injected alarm scheduling failure');
    }
  }

  failTestLastUsedSchedule() {
    this.failSchedule = true;
    return this.lastUsedSchedules;
  }

  countTestLastUsedSchedules() { return this.lastUsedSchedules; }

  pendingLastUsed() {
    this.initialize();
    return this.ctx.storage.sql.exec('SELECT key_id FROM mapi_pending_last_used ORDER BY key_id').toArray().map(row => row.key_id);
  }

  removeTestKey(keyId) {
    this.initialize();
    this.ctx.storage.sql.exec('DELETE FROM issued_api_keys WHERE key_id = ?', keyId);
  }

  flushTestLastUsed() { this.alarm(); }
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
    if (env.TALOS_TEST === '1' && env.TALOS_LAST_USED === '1') {
      if (request.method === 'GET' && url.pathname === '/__test/pending-last-used') return Response.json(await object.pendingLastUsed());
      if (request.method === 'POST' && url.pathname === '/__test/fail-last-used-schedule') return Response.json(await object.failTestLastUsedSchedule());
      if (request.method === 'GET' && url.pathname === '/__test/last-used-schedules') return Response.json(await object.countTestLastUsedSchedules());
      if (request.method === 'POST' && url.pathname === '/__test/flush-last-used') {
        await object.flushTestLastUsed();
        return new Response(null, { status: 204 });
      }
      if (request.method === 'DELETE' && /^\/__test\/missing-last-used\/[a-f0-9-]+$/.test(url.pathname)) {
        await object.removeTestKey(url.pathname.split('/').pop());
        return new Response(null, { status: 204 });
      }
    }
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
