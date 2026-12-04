import { DurableObject } from 'cloudflare:workers';
import wasm from '../../../.mapi/talos-poc/talos.wasm';
import schema from '../../../.mapi/talos-poc/schema.json';
import { instantiateReactor } from './wasi.mjs';
import { execute, sqliteError } from '../../../worker/sql.js';
import { prepareLastUsed, queueLastUsed, flushLastUsed } from './last-used.mjs';

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const rejected = Symbol('transaction failed');
const verifyPath = '/v2alpha1/admin/apiKeys:verify';
const networkId = '00000000-0000-0000-0000-000000000000';
const keyIdPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const credentialDenials = new Set([
  'VERIFICATION_ERROR_INVALID_FORMAT',
  'VERIFICATION_ERROR_EXPIRED',
  'VERIFICATION_ERROR_REVOKED',
  'VERIFICATION_ERROR_NOT_FOUND',
  'VERIFICATION_ERROR_SIGNATURE_INVALID',
  'VERIFICATION_ERROR_IP_NOT_ALLOWED',
  'VERIFICATION_ERROR_RATE_LIMITED',
]);

export class TalosProject extends DurableObject {
  reactor;
  memory;
  storagePrepared = false;
  enclosingMutation = false;

  initialize() {
    if (!this.storagePrepared) {
      this.#initializeStorage();
      this.storagePrepared = true;
    }
    this.#initializeReactor();
  }

  #initializeStorage() {
    this.ctx.storage.transactionSync(() => {
      this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS mapi_talos_schema (version INTEGER PRIMARY KEY)');
      if (this.env.TALOS_LAST_USED === '1') prepareLastUsed(this.ctx.storage.sql);
      this.ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS mapi_lifecycle_audit (id INTEGER PRIMARY KEY, operation TEXT NOT NULL, principal TEXT NOT NULL, key_id TEXT NOT NULL, successor TEXT, occurred_at TEXT NOT NULL)");
      this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS mapi_rotation_receipts (project TEXT NOT NULL, predecessor TEXT NOT NULL, owner TEXT NOT NULL, successor TEXT NOT NULL, PRIMARY KEY (project, predecessor))');
      this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS mapi_issue_receipts (project TEXT NOT NULL, request_id TEXT NOT NULL, owner TEXT NOT NULL, digest_version INTEGER NOT NULL, digest TEXT NOT NULL, key_id TEXT NOT NULL, PRIMARY KEY (project, request_id))');
      if (this.ctx.storage.sql.exec('SELECT version FROM mapi_talos_schema WHERE version = 1').toArray().length) return;
      for (const statement of schema) this.ctx.storage.sql.exec(statement);
      this.ctx.storage.sql.exec("INSERT OR IGNORE INTO networks (id, created_at, updated_at) VALUES (?, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')", networkId);
      this.ctx.storage.sql.exec('INSERT INTO mapi_talos_schema VALUES (1)');
    });
  }

  #initializeReactor() {
    if (this.reactor) return;
    let output;
    let diagnostic = '';
    try { this.reactor = instantiateReactor(wasm, (memory) => {
      this.memory = memory;
      return {
        sql: (ptr, len) => {
          const query = JSON.parse(decoder.decode(new Uint8Array(memory(), ptr, len)));
          let value;
          try {
            this.beforeQuery(query);
            query.statement = query.statement.replace(/^(?:\s*--[^\n]*\n)+/, '');
            value = execute(this.ctx.storage, query);
          } catch (error) { value = { error: sqliteError(error) }; }
          output = encoder.encode(JSON.stringify(value));
          return output.length;
        },
        result: (ptr, len) => { new Uint8Array(memory(), ptr, len).set(output); output.fill(0); output = undefined; },
        transaction: () => {
          if (this.enclosingMutation) return this.reactor.mapi_transaction_body() === 0 ? 0 : 1;
          try { this.ctx.storage.transactionSync(() => { if (this.reactor.mapi_transaction_body() !== 0) throw rejected; }); return 0; }
          catch (error) { return error === rejected ? 1 : 2; }
        },
      };
    }, (bytes) => { diagnostic += decoder.decode(bytes); }); } catch (error) { console.error(diagnostic.slice(0, 6000)); throw error; }
    try {
      this.call('talos_init', { hmac: this.env.TALOS_HMAC });
    } catch (error) {
      this.reactor = undefined;
      this.memory = undefined;
      throw error;
    }
  }

  call(name, input) {
    const bytes = encoder.encode(JSON.stringify(input));
    const pointer = this.reactor.mapi_alloc(bytes.length);
    new Uint8Array(this.memory(), pointer, bytes.length).set(bytes);
    bytes.fill(0);
    const packed = this.reactor[name]();
    const result = JSON.parse(decoder.decode(new Uint8Array(this.memory(), Number(packed >> 32n), Number(packed & 0xffffffffn))));
    this.reactor.mapi_release();
    if (result?.error) throw new Error(result.error);
    return result;
  }

  beforeQuery(_query) {}
  beforeReceipt() {}
  beforeAudit() {}

  #recordLifecycle(operation, principal, keyId, successor = null) {
    this.beforeAudit();
    this.ctx.storage.sql.exec('INSERT INTO mapi_lifecycle_audit (operation, principal, key_id, successor, occurred_at) VALUES (?, ?, ?, ?, ?)', operation, principal, keyId, successor, new Date().toISOString());
  }

  // Verification can pass before permission is denied. Neither machine method
  // initializes storage or queues a last-used write.
  verifyMachine(input) {
    const { project, credential } = input ?? {};
    if (typeof project !== 'string' || !project || project !== this.ctx.id.name ||
        typeof credential !== 'string' || !credential || credential.length > 4096) {
      return { decision: 'deny' };
    }
    try {
      this.#initializeReactor();
      const body = encoder.encode(JSON.stringify({ credential })).toBase64();
      const result = this.call('talos_request', { project, method: 'POST', url: verifyPath, body, issued_only: true });
      if (result.status === 404) return { decision: 'deny' };
      if (result.status !== 200) return { decision: 'unavailable' };
      const verification = JSON.parse(decoder.decode(Uint8Array.fromBase64(result.body)));
      if (verification.is_valid === false && credentialDenials.has(verification.error_code)) return { decision: 'deny' };
      const { key_id: keyId, actor_id: actorId, scopes = [] } = verification;
      if (verification.is_valid !== true || verification.error_code ||
          typeof keyId !== 'string' || !keyIdPattern.test(keyId) ||
          !Array.isArray(scopes) || scopes.some(scope => typeof scope !== 'string')) {
        return { decision: 'unavailable' };
      }
      if (typeof actorId !== 'string' || !actorId) return { decision: 'deny' };
      const generation = this.#activeGeneration(keyId);
      if (generation === undefined) return { decision: 'deny' };
      return { decision: 'allow', project, keyId, actorId, scopes, generation };
    } catch {
      return { decision: 'unavailable' };
    }
  }

  checkMachineGeneration(input) {
    const { project, keyId, generation } = input ?? {};
    if (typeof project !== 'string' || !project || project !== this.ctx.id.name ||
        typeof keyId !== 'string' || !keyIdPattern.test(keyId) ||
        typeof generation !== 'string' || !generation || generation.length > 64) {
      return { decision: 'deny' };
    }
    try {
      return { decision: this.#activeGeneration(keyId) === generation ? 'allow' : 'deny' };
    } catch {
      return { decision: 'unavailable' };
    }
  }

  #activeGeneration(keyId) {
    const row = this.ctx.storage.sql.exec(`
      SELECT updated_at FROM issued_api_keys
      WHERE nid = ? AND key_id = ? AND status = 1
        AND (expires_at IS NULL OR julianday(expires_at) > julianday('now'))
    `, networkId, keyId).toArray()[0];
    return row?.updated_at;
  }

  handle(request) {
    this.initialize();
    if (request.method === 'POST' && new URL(request.url, 'https://private.invalid').pathname === '/v2alpha1/admin/issuedApiKeys') {
      let canonical;
      try { canonical = this.call('talos_issue_digest', request); } catch { return { status: 503, body: btoa('{"error":"admission unavailable"}') }; }
      if (canonical?.request_id && this.ctx.storage.sql.exec('SELECT 1 FROM mapi_issue_receipts WHERE project = ? AND request_id = ?', request.project, canonical.request_id).toArray().length) {
        return { status: 409, body: btoa('{"error":"request conflict"}') };
      }
    }
    const response = this.call('talos_request', request);
    if (this.env.TALOS_LAST_USED === '1' && request.method === 'POST' &&
        request.url === verifyPath && response.status === 200 &&
        request.project && this.ctx.id.name === request.project) {
      try {
        const verification = JSON.parse(atob(response.body));
        if (verification.is_valid === true && typeof verification.key_id === 'string' &&
            queueLastUsed(this.ctx.storage.sql, request.project, verification.key_id, new Date().toISOString())) {
          this.ctx.waitUntil(this.scheduleLastUsed().catch(() => console.warn('Talos last-used scheduling unavailable')));
        }
      } catch {
        console.warn('Talos last-used queue unavailable');
      }
    }
    return response;
  }

  async scheduleLastUsed() {
    if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(Date.now() + 30_000);
  }

  alarm() {
    if (this.env.TALOS_LAST_USED !== '1' || !this.ctx.id.name) return;
    this.initialize();
    flushLastUsed(this.ctx.storage, this.ctx.id.name);
  }
  // Both methods are binding RPCs for a caller that has authenticated and
  // authorized the principal for the selected project object.
  handleAuthorizedRotation(request, principal) {
    const match = typeof request.url === 'string' && /^\/v2alpha1\/admin\/issuedApiKeys\/([a-f0-9-]+):rotate$/.exec(request.url);
    if (typeof principal !== 'string' || !principal || principal.length > 512 ||
        typeof request.project !== 'string' || !request.project || request.project !== this.ctx.id.name || request.method !== 'POST' || !match) {
      return { status: 403, body: btoa('{"error":"unauthorized"}') };
    }
    this.initialize();
    const sql = this.ctx.storage.sql;
    let response;
    try {
      this.ctx.storage.transactionSync(() => {
        const prior = sql.exec('SELECT 1 FROM mapi_rotation_receipts WHERE project = ? AND predecessor = ?', request.project, match[1]).toArray();
        if (prior.length) { response = { status: 409, body: btoa('{"error":"rotation already completed"}') }; return; }
        this.enclosingMutation = true;
        try { response = this.call('talos_request', request); }
        finally { this.enclosingMutation = false; }
        if (response.status !== 201) throw rejected;
        const body = JSON.parse(atob(response.body));
        const successor = body.issued_api_key?.key_id;
        if (!body.secret || !successor || successor === match[1] || body.old_issued_api_key?.key_id !== match[1]) throw rejected;
        this.beforeReceipt();
        sql.exec('INSERT INTO mapi_rotation_receipts (project, predecessor, owner, successor) VALUES (?, ?, ?, ?)', request.project, match[1], principal, successor);
        this.#recordLifecycle('rotate', principal, match[1], successor);
      });
    } catch (error) {
      if (error !== rejected) throw error;
      if (!response || response.status === 201) return { status: 500, body: btoa('{"error":"rotation failed"}') };
    }
    return response;
  }

  getAuthorizedRotationReceipt(project, principal, predecessor) {
    if (typeof project !== 'string' || !project || project !== this.ctx.id.name || typeof principal !== 'string' || !principal || principal.length > 512 ||
        typeof predecessor !== 'string' || !/^[a-f0-9-]+$/.test(predecessor)) return null;
    this.initialize();
    const row = this.ctx.storage.sql.exec('SELECT predecessor, successor FROM mapi_rotation_receipts WHERE project = ? AND owner = ? AND predecessor = ?', project, principal, predecessor).toArray()[0];
    return row ? { predecessor: row.predecessor, successor: row.successor } : null;
  }

  // Private RPC contract: the caller MUST authenticate and authorize this principal
  // for this project before invoking this method. Never derive it from HTTP input.
  handleAuthorizedIssue(request, principal) {
    if (typeof principal !== 'string' || !principal || principal.length > 512 ||
        typeof request.project !== 'string' || !request.project || request.project !== this.ctx.id.name ||
        request.method !== 'POST' || request.url !== '/v2alpha1/admin/issuedApiKeys') {
      return { status: 403, body: btoa('{"error":"unauthorized"}') };
    }
    this.initialize();
    let canonical;
    try { canonical = this.call('talos_issue_digest', request); }
    catch { return { status: 503, body: btoa('{"error":"admission unavailable"}') }; }
    if (canonical?.invalid && canonical.request_id && this.ctx.storage.sql.exec('SELECT 1 FROM mapi_issue_receipts WHERE project = ? AND request_id = ?', request.project, canonical.request_id).toArray().length) return { status: 409, body: btoa('{"error":"request conflict"}') };
    // Never invoke the mutating handler outside the receipt/audit transaction,
    // even when the digest decoder rejects the input.
    if (canonical?.invalid === true || canonical?.decode_error === true) return { status: 400, body: btoa('{"error":"invalid request"}') };
    if (!canonical || typeof canonical.request_id !== 'string' ||
        typeof canonical.digest !== 'string' || !/^[a-f0-9]{64}$/.test(canonical.digest)) {
      return { status: 503, body: btoa('{"error":"admission unavailable"}') };
    }
    const conflict = { status: 409, body: btoa('{"error":"request conflict"}') };
    const sql = this.ctx.storage.sql;
    let response;
    try {
      this.ctx.storage.transactionSync(() => {
        const receipt = canonical.request_id ? sql.exec('SELECT owner, digest_version, digest, key_id FROM mapi_issue_receipts WHERE project = ? AND request_id = ?', request.project, canonical.request_id).toArray()[0] : undefined;
        const prior = canonical.request_id ? sql.exec('SELECT key_id FROM issued_api_keys WHERE nid = ? AND request_id = ?', networkId, canonical.request_id).toArray()[0] : undefined;
        if ((receipt && (receipt.owner !== principal || receipt.digest_version !== 1 || receipt.digest !== canonical.digest || !prior || prior.key_id !== receipt.key_id)) || (!receipt && prior)) {
          response = conflict; return;
        }
        this.enclosingMutation = true;
        try { response = this.call('talos_request', request); }
        finally { this.enclosingMutation = false; }
        if (response.status !== 201) throw rejected;
        const body = JSON.parse(atob(response.body));
        const key = body.issued_api_key?.key_id;
        if (!key || (receipt && (body.secret || key !== receipt.key_id)) || (!receipt && !body.secret)) throw rejected;
        if (!receipt) {
          if (canonical.request_id) { this.beforeReceipt(); sql.exec('INSERT INTO mapi_issue_receipts (project, request_id, owner, digest_version, digest, key_id) VALUES (?, ?, ?, 1, ?, ?)', request.project, canonical.request_id, principal, canonical.digest, key); }
          this.#recordLifecycle('issue', principal, key);
        }
      });
    } catch (error) {
      if (error !== rejected) throw error;
      if (!response || response.status === 201) return { status: 500, body: btoa('{"error":"issuance failed"}') };
    }
    return response;
  }

  // Only an authenticated, project-authorized binding caller may invoke this RPC.
  handleAuthorizedRevoke(request, principal) {
    const match = typeof request.url === 'string' && /^\/v2alpha1\/admin\/issuedApiKeys\/([a-f0-9-]+):revoke$/.exec(request.url);
    if (typeof principal !== 'string' || !principal || principal.length > 512 ||
        typeof request.project !== 'string' || !request.project || request.project !== this.ctx.id.name || request.method !== 'POST' || !match) {
      return { status: 403, body: btoa('{"error":"unauthorized"}') };
    }
    this.initialize();
    let response;
    try {
      this.ctx.storage.transactionSync(() => {
        this.enclosingMutation = true;
        try { response = this.call('talos_request', request); }
        finally { this.enclosingMutation = false; }
        if (response.status !== 204) throw rejected;
        this.#recordLifecycle('revoke', principal, match[1]);
      });
    } catch (error) {
      if (error !== rejected) throw error;
      if (!response || response.status === 204) return { status: 500, body: btoa('{"error":"revoke failed"}') };
    }
    return response;
  }

}
