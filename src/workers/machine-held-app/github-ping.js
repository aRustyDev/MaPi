import { DurableObject } from 'cloudflare:workers';
import { machineStorageEvidence } from '../../../worker/machine-evidence.js';
import { readBoundedBody } from '../../../worker/request-body.js';
import { evidenceScope } from './evidence.js';

const origin = 'https://a.machine-stage.invalid';
const path = '/webhooks/github/ping';
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', {fatal:true});
const response = status => new Response(null, {status,headers:{'cache-control':'no-store'}});

// Synthetic-only private fixture. The caller selects the scoped project object;
// signature and scope are checked again here before any durable write.
export class GithubPing extends DurableObject {
  #bootId = crypto.randomUUID();

  async evidence(project) {
    const count = this.count(project).count;
    return { count, ...await machineStorageEvidence(this.ctx.storage.sql, this.#bootId) };
  }
  #project() {
    const rows = evidenceScope(this.env.MAPI_MACHINE_EVIDENCE_SCOPE);
    return rows?.[0]?.projectId === this.ctx.id.name ? rows[0].projectId : null;
  }

  count(project) {
    if (!this.#project() || project !== this.ctx.id.name) throw Error('Ping evidence unavailable');
    const sql = this.ctx.storage.sql;
    if (!sql.exec("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'github_ping_receipts'").toArray().length) return {count:0};
    return {count:sql.exec('SELECT count(*) AS count FROM github_ping_receipts').one().count};
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (request.method !== 'POST' || url.origin !== origin || url.pathname !== path || url.search || !this.#project()) return response(404);
    if (request.headers.has('authorization') || request.headers.has('cookie') || request.headers.has('x-api-key') || request.headers.has('proxy-authorization')) return response(403);
    const secret = this.env.MAPI_GITHUB_PING_SECRET, hookId = this.env.MAPI_GITHUB_PING_HOOK_ID;
    if (typeof secret !== 'string' || encoder.encode(secret).length < 32 || encoder.encode(secret).length > 1024 ||
        typeof hookId !== 'string' || !/^[1-9][0-9]{0,14}$/.test(hookId)) return response(503);
    const delivery = request.headers.get('x-github-delivery');
    const signature = request.headers.get('x-hub-signature-256');
    if (request.headers.get('x-github-event') !== 'ping' || !delivery || !uuid.test(delivery) || !signature || !/^sha256=[a-f0-9]{64}$/.test(signature)) return response(403);
    let bytes;
    try { bytes = await readBoundedBody(request, 16384); } catch { return response(400); }
    if (bytes === null) return response(413);
    const key = await crypto.subtle.importKey('raw', encoder.encode(secret), {name:'HMAC',hash:'SHA-256'}, false, ['verify']);
    const sig = Uint8Array.from(signature.slice(7).match(/../g), pair => parseInt(pair, 16));
    if (!await crypto.subtle.verify('HMAC', key, sig, bytes)) return response(403);
    let payload;
    try { payload = JSON.parse(decoder.decode(bytes)); } catch { return response(400); }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) || !Number.isSafeInteger(payload.hook_id) || String(payload.hook_id) !== hookId) return response(403);
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b=>b.toString(16).padStart(2,'0')).join('');
    try {
      return this.ctx.storage.transactionSync(() => {
        const sql = this.ctx.storage.sql;
        if (!sql.exec("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'github_ping_receipts'").toArray().length) {
          sql.exec('CREATE TABLE github_ping_receipts (delivery TEXT PRIMARY KEY, digest TEXT NOT NULL UNIQUE)');
        }
        const previous = sql.exec('SELECT digest FROM github_ping_receipts WHERE delivery = ?', delivery.toLowerCase()).toArray()[0];
        if (previous) return response(previous.digest === digest ? 204 : 409);
        if (sql.exec('SELECT 1 FROM github_ping_receipts WHERE digest = ?', digest).toArray().length) return response(204);
        sql.exec('INSERT INTO github_ping_receipts (delivery, digest) VALUES (?, ?)', delivery.toLowerCase(), digest);
        return response(204);
      });
    } catch { return response(503); }
  }
}
