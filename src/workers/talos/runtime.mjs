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

  initialize() {
    if (this.reactor) return;
    this.ctx.storage.transactionSync(() => {
      this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS mapi_talos_schema (version INTEGER PRIMARY KEY)');
      if (this.env.TALOS_LAST_USED === '1') prepareLastUsed(this.ctx.storage.sql);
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

  handle(request) {
    this.initialize();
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

}
