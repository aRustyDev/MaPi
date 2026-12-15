import { readBoundedBody } from '../../../worker/request-body.js';
import { TalosProject as Runtime } from '../../workers/talos/runtime.mjs';
export { TalosMachine } from '../../workers/talos/machine.mjs';

export class TalosProject extends Runtime {
  failRotation = false;
  failReceipt = false;
  failVerification = false;
  failAudit = false;
  beforeAudit() { if (this.failAudit) { this.failAudit = false; throw new Error("Injected audit failure"); } }
  injectAuditFailure() { this.failAudit = true; }
  auditRows() { this.initialize(); return this.ctx.storage.sql.exec("SELECT operation, principal, key_id, successor FROM mapi_lifecycle_audit ORDER BY id").toArray(); }
  beforeReceipt() { if (this.failReceipt) { this.failReceipt = false; throw new Error('Injected receipt failure'); } }
  injectReceiptFailure() { this.failReceipt = true; }
  beforeQuery(query) {
    if (this.failVerification && /FROM issued_api_keys/.test(query.statement)) {
      this.failVerification = false;
      throw new Error('Injected verification read failure');
    }
    if (this.failRotation && /UPDATE issued_api_keys\s+SET status/i.test(query.statement)) {
      this.failRotation = false;
      throw new Error('Injected rotation failure');
    }
  }
  injectFailure() { this.failRotation = true; }
  injectVerificationFailure() { this.failVerification = true; }
  countChanges() { return this.ctx.storage.sql.exec('SELECT total_changes() AS count').one().count; }
  async coldStorageSnapshot() {
    const schema = this.ctx.storage.sql.exec("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name").toArray();
    const changes = this.countChanges();
    const alarm = await this.ctx.storage.getAlarm();
    return { schema, changes, alarm, lastUsedSchedules: this.lastUsedSchedules };
  }
  countKeys() { this.initialize(); return this.ctx.storage.sql.exec('SELECT count(*) AS count FROM issued_api_keys').one().count; }
  keyStatus(keyId) { this.initialize(); return this.ctx.storage.sql.exec('SELECT status FROM issued_api_keys WHERE key_id = ?', keyId).one().status; }

  setFixtureCreateTimes(keyIds) {
    this.ctx.storage.transactionSync(() => {
      for (const [i, keyId] of keyIds.entries()) {
        this.ctx.storage.sql.exec('UPDATE issued_api_keys SET created_at = ? WHERE key_id = ?', `2026-01-0${i + 1}T00:00:00Z`, keyId);
      }
    });
  }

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
    if (env.TALOS_TEST === '1') {
      const secrets = [env.PROJECT_A_TOKEN, env.PROJECT_B_TOKEN, env.ADMIN_A1_TOKEN, env.ADMIN_A2_TOKEN, env.ADMIN_B2_TOKEN, env.TALOS_HMAC];
      if (secrets.some(secret => typeof secret !== 'string' || !secret) || new Set(secrets).size !== secrets.length) return new Response('Invalid local configuration', { status: 503 });
    }
    const auth = request.headers.get('authorization');
    const testPrincipal = env.TALOS_TEST === '1' && auth === `Bearer ${env.ADMIN_A1_TOKEN}` ? 'synthetic-admin-one' :
      env.TALOS_TEST === '1' && auth === `Bearer ${env.ADMIN_A2_TOKEN}` ? 'synthetic-admin-two' :
      env.TALOS_TEST === '1' && auth === `Bearer ${env.ADMIN_B2_TOKEN}` ? 'synthetic-admin-two' : null;
    const project = auth === `Bearer ${env.PROJECT_A_TOKEN}` || testPrincipal && auth !== `Bearer ${env.ADMIN_B2_TOKEN}` ? 'a' :
      auth === `Bearer ${env.PROJECT_B_TOKEN}` || testPrincipal && auth === `Bearer ${env.ADMIN_B2_TOKEN}` ? 'b' : null;
    if (!project) return new Response('Unauthorized', { status: 401 });
    const url = new URL(request.url);
    const object = env.PROJECTS.getByName(project);
    if (env.TALOS_TEST === '1') {
      if (request.method === 'GET' && url.pathname === '/__test/audit') return Response.json(await object.auditRows());
      if (request.method === 'POST' && url.pathname === '/__test/fail-audit') { await object.injectAuditFailure(); return new Response(null, { status: 204 }); }
      if (request.method === 'GET' && url.pathname === '/__test/storage-changes') return Response.json(await object.countChanges());
      if (request.method === 'GET' && url.pathname === '/__test/cold-storage') return Response.json(await object.coldStorageSnapshot());
      if (request.method === 'POST' && url.pathname === '/__test/fail-verification') {
        await object.injectVerificationFailure();
        return new Response(null, { status: 204 });
      }
      if (request.method === 'POST' && url.pathname === '/__test/machine-verify') {
        const { credential } = await request.json();
        return Response.json(await env.TALOS_MACHINE.verifyMachine({ project, credential }));
      }
      if (request.method === 'POST' && url.pathname === '/__test/machine-generation') {
        const { keyId, generation } = await request.json();
        return Response.json(await env.TALOS_MACHINE.checkMachineGeneration({ project, keyId, generation }));
      }
    }
    if (env.TALOS_TEST === '1' && request.method === 'POST' && url.pathname === '/__test/inventory-order') {
      const { keyIds } = await request.json();
      if (!Array.isArray(keyIds) || keyIds.length !== 4 || keyIds.some(id => typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id))) return new Response(null, { status: 400 });
      await object.setFixtureCreateTimes(keyIds);
      return new Response(null, { status: 204 });
    }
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
    if (env.TALOS_TEST === '1' && testPrincipal && request.method === 'POST' && url.pathname === '/__test/wrong-project') {
      const wrongProject = project === 'a' ? 'b' : 'a';
      const requestBase = { project: wrongProject, method: 'POST', body: 'e30=' };
      const issue = await object.handleAuthorizedIssue({ ...requestBase, url: '/v2alpha1/admin/issuedApiKeys' }, testPrincipal);
      const rotate = await object.handleAuthorizedRotation({ ...requestBase, url: '/v2alpha1/admin/issuedApiKeys/00000000-0000-0000-0000-000000000000:rotate' }, testPrincipal);
      const receipt = await object.getAuthorizedRotationReceipt(wrongProject, testPrincipal, '00000000-0000-0000-0000-000000000000');
      return Response.json({ issue: issue.status, rotate: rotate.status, receipt });
    }
    const receiptMatch = /^\/__test\/rotation-receipt\/([a-f0-9-]+)$/.exec(url.pathname);
    if (env.TALOS_TEST === '1' && request.method === 'GET' && receiptMatch) {
      if (!testPrincipal) return new Response('Not found', { status: 404 });
      const receipt = await object.getAuthorizedRotationReceipt(project, testPrincipal, receiptMatch[1]);
      return receipt ? Response.json(receipt) : new Response('Not found', { status: 404 });
    }
    if (env.TALOS_TEST === '1' && request.method === 'GET' && /^\/__test\/key-status\/[a-f0-9-]+$/.test(url.pathname)) return Response.json({ status: await object.keyStatus(url.pathname.split('/').pop()) });
    if (env.TALOS_TEST === '1' && request.method === 'POST' && url.pathname === '/__test/fail-receipt') { await object.injectReceiptFailure(); return new Response(null, { status: 204 }); }
    if (env.TALOS_TEST === '1' && request.method === 'GET' && url.pathname === '/__test/key-count') return Response.json({ count: await object.countKeys() });
    if (env.TALOS_TEST === '1' && request.method === 'POST' && url.pathname === '/__test/fail-rotation') {
      await object.injectFailure(); return new Response(null, { status: 204 });
    }
    const inventory = request.method === 'GET' && (url.pathname === '/v2alpha1/admin/issuedApiKeys' || /^\/v2alpha1\/admin\/issuedApiKeys\/[a-f0-9-]+$/.test(url.pathname));
    if (!inventory && (request.method !== 'POST' || (!routes.has(url.pathname) && !/^\/v2alpha1\/admin\/issuedApiKeys\/[a-f0-9-]+:(rotate|revoke)$/.test(url.pathname)))) return new Response('Not found', { status: 404 });
    if (Number(request.headers.get('content-length') || 0) > 16384) return new Response('Request too large', { status: 413 });
    const bytes = await readBoundedBody(request, 16384);
    if (bytes === null) return new Response('Request too large', { status: 413 });
    const input = { project: project, method: request.method, url: inventory ? url.pathname + url.search : url.pathname, body: bytes.toBase64() };
    const result = testPrincipal && input.method === 'POST' && input.url === '/v2alpha1/admin/issuedApiKeys' ? await object.handleAuthorizedIssue(input, testPrincipal) :
      testPrincipal && input.method === 'POST' && /:rotate$/.test(input.url) ? await object.handleAuthorizedRotation(input, testPrincipal) :
      testPrincipal && input.method === 'POST' && /:revoke$/.test(input.url) ? await object.handleAuthorizedRevoke(input, testPrincipal) : await object.handle(input);
    return new Response(result.status === 204 ? null : Uint8Array.fromBase64(result.body), { status: result.status, headers: result.headers ?? {} });
  },
};
