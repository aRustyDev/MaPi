import { DurableObject } from 'cloudflare:workers';
import wasm from '../../../.mapi/talos-poc/talos.wasm';
import schema from '../../../.mapi/talos-poc/schema.json';
import { instantiateReactor } from './wasi.mjs';
import { bootDiagnostics, callReactor, initializeReactor } from './reactor-memory.mjs';
import { execute, sqliteError } from '../../../worker/sql.js';
import { executeIssuedQuery } from './issued-query.mjs';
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
  #reactorAttempts = 0;
  storagePrepared = false;
  enclosingMutation = false;
  fencedDispatch = false;

  initialize() {
    if (!this.storagePrepared) {
      this.#initializeStorage();
      this.storagePrepared = true;
    }
    this.#initializeReactor();
  }

  #initializeStorage() {
    this.ctx.storage.transactionSync(() => {
      if (this.env.TALOS_ADMIN_FENCE === '1') this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS mapi_lifecycle_fence (operation_id TEXT PRIMARY KEY, intent TEXT NOT NULL, state TEXT NOT NULL, status INTEGER)');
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
    const observed = this.env.TALOS_REACTOR_OBSERVATION === '1';
    const reason = observed ? (this.#reactorAttempts++ === 0 ? 'initial' : 'retry') : undefined;
    const diagnostic = bootDiagnostics(observed ? 0 : undefined);
    initializeReactor(this, () => instantiateReactor(wasm, (memory) => {
      this.memory = memory;
      return {
        sql: (ptr, len) => {
          const query = JSON.parse(decoder.decode(new Uint8Array(memory(), ptr, len)));
          let value;
          try {
            this.beforeQuery(query);
            query.statement = query.statement.replace(/^(?:\s*--[^\n]*\n)+/, '');
            value = executeIssuedQuery(this.ctx.storage, query) ?? execute(this.ctx.storage, query);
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
    }, diagnostic.write), () => this.#call('talos_init', { hmac: this.env.TALOS_HMAC }), diagnostic, reason);
  }

  #call(name, input) {
    return callReactor(this.reactor, this.memory, name, input);
  }

  // Narrow, non-mutating digest seam for the local decoder disagreement fixture.
  issueDigest(request) { return this.#call('talos_issue_digest', request); }

  beforeQuery(_query) {}
  beforeReceipt() {}
  beforeAudit() {}
  beforeFenceJournal() {}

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
      const result = this.#call('talos_request', { project, method: 'POST', url: verifyPath, body, issued_only: true });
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

  #fencedProfile() {
    return this.env.TALOS_ADMIN_FENCE === '1' || this.ctx.storage.sql.exec("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'mapi_lifecycle_fence'").toArray().length > 0;
  }

  handle(request) {
    if (this.#fencedProfile() && !(request?.url === verifyPath && request.method === 'POST' && request.project === this.ctx.id.name)) return { status: 403, body: btoa('{"error":"unavailable"}') };
    this.initialize();
    if (request.method === 'POST' && new URL(request.url, 'https://private.invalid').pathname === '/v2alpha1/admin/issuedApiKeys') {
      let canonical;
      try { canonical = this.issueDigest(request); } catch { return { status: 503, body: btoa('{"error":"admission unavailable"}') }; }
      if (canonical?.request_id && this.ctx.storage.sql.exec('SELECT 1 FROM mapi_issue_receipts WHERE project = ? AND request_id = ?', request.project, canonical.request_id).toArray().length) {
        return { status: 409, body: btoa('{"error":"request conflict"}') };
      }
    }
    const response = this.#call('talos_request', request);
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
    if (this.#fencedProfile() && !this.fencedDispatch) return { status: 403, body: btoa('{"error":"unavailable"}') };
    const match = typeof request.url === 'string' && /^\/v2alpha1\/admin\/issuedApiKeys\/([a-f0-9-]+):rotate$/.exec(request.url);
    if (typeof principal !== 'string' || !principal || principal.length > 512 ||
        typeof request.project !== 'string' || !request.project || request.project !== this.ctx.id.name || request.method !== 'POST' || !match) {
      return { status: 403, body: btoa('{"error":"unauthorized"}') };
    }
    this.initialize();
    const sql = this.ctx.storage.sql;
    let response;
    try {
      this.#lifecycleTransaction(() => {
        const prior = sql.exec('SELECT 1 FROM mapi_rotation_receipts WHERE project = ? AND predecessor = ?', request.project, match[1]).toArray();
        if (prior.length) { response = { status: 409, body: btoa('{"error":"rotation already completed"}') }; return; }
        this.enclosingMutation = true;
        try { response = this.#call('talos_request', request); }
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
      if (this.fencedDispatch && error === rejected && response?.status >= 400 && response.status < 500) throw {fencedFailure:response};
      if (this.fencedDispatch || error !== rejected) throw error;
      if (!response || response.status === 201) return { status: 500, body: btoa('{"error":"rotation failed"}') };
    }
    return response;
  }

  getAuthorizedRotationReceipt(project, principal, predecessor) {
    if (this.#fencedProfile() && !this.fencedDispatch) return null;
    if (typeof project !== 'string' || !project || project !== this.ctx.id.name || typeof principal !== 'string' || !principal || principal.length > 512 ||
        typeof predecessor !== 'string' || !/^[a-f0-9-]+$/.test(predecessor)) return null;
    this.initialize();
    const row = this.ctx.storage.sql.exec('SELECT predecessor, successor FROM mapi_rotation_receipts WHERE project = ? AND owner = ? AND predecessor = ?', project, principal, predecessor).toArray()[0];
    return row ? { predecessor: row.predecessor, successor: row.successor } : null;
  }

  // Private RPC contract: the caller MUST authenticate and authorize this principal
  // for this project before invoking this method. Never derive it from HTTP input.
  handleAuthorizedIssue(request, principal) {
    if (this.#fencedProfile() && !this.fencedDispatch) return { status: 403, body: btoa('{"error":"unavailable"}') };
    if (typeof principal !== 'string' || !principal || principal.length > 512 ||
        typeof request.project !== 'string' || !request.project || request.project !== this.ctx.id.name ||
        request.method !== 'POST' || request.url !== '/v2alpha1/admin/issuedApiKeys') {
      return { status: 403, body: btoa('{"error":"unauthorized"}') };
    }
    this.initialize();
    let canonical;
    try { canonical = this.issueDigest(request); }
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
      this.#lifecycleTransaction(() => {
        const receipt = canonical.request_id ? sql.exec('SELECT owner, digest_version, digest, key_id FROM mapi_issue_receipts WHERE project = ? AND request_id = ?', request.project, canonical.request_id).toArray()[0] : undefined;
        const prior = canonical.request_id ? sql.exec('SELECT key_id FROM issued_api_keys WHERE nid = ? AND request_id = ?', networkId, canonical.request_id).toArray()[0] : undefined;
        if ((receipt && (receipt.owner !== principal || receipt.digest_version !== 1 || receipt.digest !== canonical.digest || !prior || prior.key_id !== receipt.key_id)) || (!receipt && prior)) {
          response = conflict; return;
        }
        this.enclosingMutation = true;
        try { response = this.#call('talos_request', request); }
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
      if (this.fencedDispatch && error === rejected && response?.status >= 400 && response.status < 500) throw {fencedFailure:response};
      if (this.fencedDispatch || error !== rejected) throw error;
      if (!response || response.status === 201) return { status: 500, body: btoa('{"error":"issuance failed"}') };
    }
    return response;
  }

  // Only an authenticated, project-authorized binding caller may invoke this RPC.
  handleAuthorizedRevoke(request, principal) {
    if (this.#fencedProfile() && !this.fencedDispatch) return { status: 403, body: btoa('{"error":"unavailable"}') };
    const match = typeof request.url === 'string' && /^\/v2alpha1\/admin\/issuedApiKeys\/([a-f0-9-]+):revoke$/.exec(request.url);
    if (typeof principal !== 'string' || !principal || principal.length > 512 ||
        typeof request.project !== 'string' || !request.project || request.project !== this.ctx.id.name || request.method !== 'POST' || !match) {
      return { status: 403, body: btoa('{"error":"unauthorized"}') };
    }
    this.initialize();
    let response;
    try {
      this.#lifecycleTransaction(() => {
        this.enclosingMutation = true;
        try { response = this.#call('talos_request', request); }
        finally { this.enclosingMutation = false; }
        if (response.status !== 204) throw rejected;
        this.#recordLifecycle('revoke', principal, match[1]);
      });
    } catch (error) {
      if (this.fencedDispatch && error === rejected && response?.status >= 400 && response.status < 500) throw {fencedFailure:response};
      if (this.fencedDispatch || error !== rejected) throw error;
      if (!response || response.status === 204) return { status: 500, body: btoa('{"error":"revoke failed"}') };
    }
    return response;
  }

  #fixtureAuthorized(project, token) {
    let projects;
    try { projects = JSON.parse(this.env.TALOS_ADMIN_FENCE_PROJECTS); } catch {}
    const expected = this.env.TALOS_ADMIN_EVIDENCE_TOKEN;
    if (this.env.TALOS_ADMIN_FENCE !== '1' || !Array.isArray(projects) || projects.length !== 2 || projects.some(p => typeof p !== 'string' || !/^proj_[A-Za-z0-9_-]{1,120}$/.test(p)) || projects[0] === projects[1] || !projects.includes(project) || project !== this.ctx.id.name || typeof expected !== 'string' || !/^[a-f0-9]{64}$/.test(expected) || typeof token !== 'string') throw Error('Evidence unavailable');
    const left = encoder.encode(token), right = encoder.encode(expected);
    if (left.length !== right.length || !crypto.subtle.timingSafeEqual(left,right)) throw Error('Evidence unavailable');
  }

  fixtureVerify(project, token, credential) {
    this.#fixtureAuthorized(project, token);
    return {decision:this.verifyMachine({project,credential}).decision};
  }

  fixtureDetail(project, token, keyId) {
    this.#fixtureAuthorized(project, token);
    if (typeof keyId !== 'string' || !keyIdPattern.test(keyId)) throw Error('Evidence unavailable');
    if (!this.ctx.storage.sql.exec("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'issued_api_keys'").toArray().length) return null;
    const row = this.ctx.storage.sql.exec('SELECT status FROM issued_api_keys WHERE nid = ? AND key_id = ?',networkId,keyId).toArray()[0];
    return row ? {status:row.status} : null;
  }

  fixtureAudit(project, token, keyId) {
    this.#fixtureAuthorized(project, token);
    return this.#auditCounts(keyId);
  }

  // Binding-only evidence for a separately configured synthetic machine candidate.
  machineFixtureAudit(project, token, keyId) {
    const expected = this.env.TALOS_MACHINE_EVIDENCE_TOKEN;
    const scoped = this.env.TALOS_MACHINE_EVIDENCE_PROJECT;
    if (this.env.TALOS_MACHINE_EVIDENCE !== '1' || typeof scoped !== 'string' || !/^proj_[A-Za-z0-9_-]{1,120}$/.test(scoped) || project !== scoped || project !== this.ctx.id.name || typeof expected !== 'string' || !/^[a-f0-9]{64}$/.test(expected) || [this.env.TALOS_ADMIN_EVIDENCE_TOKEN, this.env.PROJECT_A_TOKEN, this.env.PROJECT_B_TOKEN, this.env.TALOS_HMAC].includes(expected) || typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw Error('Evidence unavailable');
    const left = encoder.encode(token), right = encoder.encode(expected);
    if (left.length !== right.length || !crypto.subtle.timingSafeEqual(left, right)) throw Error('Evidence unavailable');
    return this.#auditCounts(keyId);
  }

  #auditCounts(keyId) {
    if (typeof keyId !== 'string' || !keyIdPattern.test(keyId)) throw Error('Evidence unavailable');
    if (!this.ctx.storage.sql.exec("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'mapi_lifecycle_audit'").toArray().length) throw Error('Evidence unavailable');
    const rows = this.ctx.storage.sql.exec('SELECT operation, count(*) AS count FROM mapi_lifecycle_audit WHERE key_id = ? OR successor = ? GROUP BY operation',keyId,keyId).toArray();
    const result = {issue:0,rotate:0,revoke:0};
    for (const row of rows) { if (!Object.hasOwn(result,row.operation) || !Number.isSafeInteger(row.count)) throw Error('Evidence unavailable'); result[row.operation]=row.count; }
    return result;
  }

  #lifecycleTransaction(fn) {
    return this.fencedDispatch ? fn() : this.ctx.storage.transactionSync(fn);
  }

  #intent(intent) {
    let projects;
    try { projects = JSON.parse(this.env.TALOS_ADMIN_FENCE_PROJECTS); } catch {}
    if (!Array.isArray(projects) || projects.length !== 2 || projects.some(p => typeof p !== 'string' || !/^proj_[A-Za-z0-9_-]{1,120}$/.test(p)) || projects[0] === projects[1] || !projects.includes(intent?.projectId)) throw Error('Lifecycle intent unavailable');
    if (this.env.TALOS_ADMIN_FENCE !== '1' || !intent || typeof intent !== 'object' || Array.isArray(intent) ||
        Object.keys(intent).sort().join(',') !== 'action,expiresAt,operationId,principalId,projectId,requestHash,routeGeneration' ||
        typeof intent.projectId !== 'string' || !intent.projectId || intent.projectId !== this.ctx.id.name ||
        typeof intent.principalId !== 'string' || !intent.principalId || intent.principalId.length > 512 ||
        typeof intent.operationId !== 'string' || !keyIdPattern.test(intent.operationId) ||
        !Number.isSafeInteger(intent.routeGeneration) || intent.routeGeneration < 1 ||
        !Number.isSafeInteger(intent.expiresAt) || intent.expiresAt < 1 ||
        !['issue','rotate','revoke','rotationReceipt'].includes(intent.action) ||
        typeof intent.requestHash !== 'string' || !/^[a-f0-9]{64}$/.test(intent.requestHash)) throw Error('Lifecycle intent unavailable');
    return JSON.stringify([intent.projectId,intent.principalId,intent.operationId,intent.routeGeneration,intent.action,intent.requestHash,intent.expiresAt]);
  }

  #terminal(row, serialized) {
    if (row.intent !== serialized) throw Error('Lifecycle intent conflict');
    if (row.state === 'cancelled' && row.status === null) return {state:'cancelled'};
    if (row.state === 'committed' && Number.isInteger(row.status) && row.status >= 100 && row.status <= 599) return {state:'committed',status:row.status};
    throw Error('Lifecycle journal unavailable');
  }

  resolvePreparedLifecycle(intent) {
    const serialized = this.#intent(intent);
    this.initialize();
    return this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql;
      const row = sql.exec('SELECT intent, state, status FROM mapi_lifecycle_fence WHERE operation_id = ?', intent.operationId).toArray()[0];
      if (row) return this.#terminal(row, serialized);
      sql.exec("INSERT INTO mapi_lifecycle_fence (operation_id, intent, state) VALUES (?, ?, 'cancelled')", intent.operationId, serialized);
      return {state:'cancelled'};
    });
  }

  async commitPreparedLifecycle(intent, request) {
    const serialized = this.#intent(intent);
    if (!request || typeof request !== 'object' || Array.isArray(request) || Object.keys(request).sort().join(',') !== 'body,method,project,url' ||
        request.project !== intent.projectId || typeof request.body !== 'string' || request.body.length > 65536 || typeof request.url !== 'string') throw Error('Lifecycle request unavailable');
    const routes = {
      issue: request.method === 'POST' && request.url === '/v2alpha1/admin/issuedApiKeys',
      rotate: request.method === 'POST' && /^\/v2alpha1\/admin\/issuedApiKeys\/[a-f0-9-]+:rotate$/.test(request.url),
      revoke: request.method === 'POST' && /^\/v2alpha1\/admin\/issuedApiKeys\/[a-f0-9-]+:revoke$/.test(request.url),
      rotationReceipt: request.method === 'GET' && request.body === '' && /^\/v2alpha1\/admin\/issuedApiKeys\/[a-f0-9-]+:rotationReceipt$/.test(request.url),
    };
    if (!routes[intent.action]) throw Error('Lifecycle request unavailable');
    const digest = await crypto.subtle.digest('SHA-256', encoder.encode(JSON.stringify([request.project,request.method,request.url,request.body])));
    if (Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('') !== intent.requestHash) throw Error('Lifecycle request unavailable');
    this.initialize();
    try { return this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql;
      const row = sql.exec('SELECT intent, state, status FROM mapi_lifecycle_fence WHERE operation_id = ?', intent.operationId).toArray()[0];
      if (row) return this.#terminal(row, serialized);
      if (Date.now() >= intent.expiresAt) throw Error('Lifecycle intent expired');
      this.fencedDispatch = true;
      let response;
      try {
        if (intent.action === 'issue') response = this.handleAuthorizedIssue(request, intent.principalId);
        else if (intent.action === 'rotate') response = this.handleAuthorizedRotation(request, intent.principalId);
        else if (intent.action === 'revoke') response = this.handleAuthorizedRevoke(request, intent.principalId);
        else {
          const id = request.url.slice('/v2alpha1/admin/issuedApiKeys/'.length, -':rotationReceipt'.length);
          const receipt = this.getAuthorizedRotationReceipt(intent.projectId, intent.principalId, id);
          response = {status:receipt ? 200 : 404, body:btoa(JSON.stringify(receipt))};
        }
      } finally { this.fencedDispatch = false; }
      if (!response || !Number.isInteger(response.status) || response.status < 100 || response.status > 599) throw Error('Lifecycle operation unavailable');
      this.beforeFenceJournal();
      sql.exec("INSERT INTO mapi_lifecycle_fence (operation_id, intent, state, status) VALUES (?, ?, 'committed', ?)", intent.operationId, serialized, response.status);
      return {state:'committed',response};
    }); } catch (error) {
      const response = error?.fencedFailure;
      if (!response) throw error;
      return this.ctx.storage.transactionSync(() => {
        const sql = this.ctx.storage.sql;
        const row = sql.exec('SELECT intent, state, status FROM mapi_lifecycle_fence WHERE operation_id = ?', intent.operationId).toArray()[0];
        if (row) return this.#terminal(row, serialized);
        sql.exec("INSERT INTO mapi_lifecycle_fence (operation_id, intent, state, status) VALUES (?, ?, 'committed', ?)", intent.operationId, serialized, response.status);
        return {state:'committed',response};
      });
    }
  }

}
