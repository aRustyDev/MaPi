import { DurableObject } from 'cloudflare:workers';
import wasm from '../../../.mapi/talos-poc/talos.wasm';
import schema from '../../../.mapi/talos-poc/schema.json';
import { instantiateReactor } from './wasi.mjs';
import { execute, sqliteError } from '../../../worker/sql.js';
import { prepareLastUsed, queueLastUsed, flushLastUsed } from './last-used.mjs';

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const rejected = Symbol('transaction failed');

export class TalosProject extends DurableObject {
  reactor;
  memory;
  enclosingMutation = false;

  initialize() {
    if (this.reactor) return;
    this.ctx.storage.transactionSync(() => {
      this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS mapi_talos_schema (version INTEGER PRIMARY KEY)');
      if (this.env.TALOS_LAST_USED === '1') prepareLastUsed(this.ctx.storage.sql);
      this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS mapi_rotation_receipts (project TEXT NOT NULL, predecessor TEXT NOT NULL, owner TEXT NOT NULL, successor TEXT NOT NULL, PRIMARY KEY (project, predecessor))');
      this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS mapi_issue_receipts (project TEXT NOT NULL, request_id TEXT NOT NULL, owner TEXT NOT NULL, digest_version INTEGER NOT NULL, digest TEXT NOT NULL, key_id TEXT NOT NULL, PRIMARY KEY (project, request_id))');
      if (this.ctx.storage.sql.exec('SELECT version FROM mapi_talos_schema WHERE version = 1').toArray().length) return;
      for (const statement of schema) this.ctx.storage.sql.exec(statement);
      this.ctx.storage.sql.exec("INSERT OR IGNORE INTO networks (id, created_at, updated_at) VALUES ('00000000-0000-0000-0000-000000000000', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')");
      this.ctx.storage.sql.exec('INSERT INTO mapi_talos_schema VALUES (1)');
    });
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
        request.url === '/v2alpha1/admin/apiKeys:verify' && response.status === 200 &&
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
    if (canonical.invalid && canonical.request_id && this.ctx.storage.sql.exec('SELECT 1 FROM mapi_issue_receipts WHERE project = ? AND request_id = ?', request.project, canonical.request_id).toArray().length) return { status: 409, body: btoa('{"error":"request conflict"}') };
    if (canonical.invalid || canonical.decode_error) return this.call('talos_request', request);
    if (!canonical.request_id) return this.call('talos_request', request);
    const conflict = { status: 409, body: btoa('{"error":"request conflict"}') };
    const sql = this.ctx.storage.sql;
    let response;
    try {
      this.ctx.storage.transactionSync(() => {
        const receipt = sql.exec('SELECT owner, digest_version, digest, key_id FROM mapi_issue_receipts WHERE project = ? AND request_id = ?', request.project, canonical.request_id).toArray()[0];
        const prior = sql.exec('SELECT key_id FROM issued_api_keys WHERE request_id = ?', canonical.request_id).toArray()[0];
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
        if (!receipt) { this.beforeReceipt(); sql.exec('INSERT INTO mapi_issue_receipts (project, request_id, owner, digest_version, digest, key_id) VALUES (?, ?, ?, 1, ?, ?)', request.project, canonical.request_id, principal, canonical.digest, key); }
      });
    } catch (error) {
      if (error !== rejected) throw error;
      if (!response || response.status === 201) return { status: 500, body: btoa('{"error":"issuance failed"}') };
    }
    return response;
  }

}
