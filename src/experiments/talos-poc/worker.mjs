import { DurableObject } from 'cloudflare:workers';
import wasm from '../../../.mapi/talos-poc/talos.wasm';
import schema from '../../../.mapi/talos-poc/schema.json';
import { instantiateReactor } from './wasi.mjs';
import { execute, sqliteError } from '../../../worker/sql.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const rejected = Symbol('transaction failed');
const routes = new Set(['/v2alpha1/admin/issuedApiKeys', '/v2alpha1/admin/apiKeys:verify']);

export class TalosProject extends DurableObject {
  reactor;
  memory;
  failRotation = false;

  initialize() {
    if (this.reactor) return;
    this.ctx.storage.transactionSync(() => {
      this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS mapi_talos_schema (version INTEGER PRIMARY KEY)');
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
            if (this.failRotation && /UPDATE issued_api_keys\s+SET status/i.test(query.statement)) {
              this.failRotation = false;
              throw new Error('Injected rotation failure');
            }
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

  handle(request) { this.initialize(); return this.call('talos_request', request); }
  injectFailure() { this.failRotation = true; }
  countKeys() { this.initialize(); return this.ctx.storage.sql.exec('SELECT count(*) AS count FROM issued_api_keys').one().count; }
}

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
    if (env.TALOS_TEST === '1' && request.method === 'GET' && url.pathname === '/__test/key-count') return Response.json({ count: await object.countKeys() });
    if (env.TALOS_TEST === '1' && request.method === 'POST' && url.pathname === '/__test/fail-rotation') {
      await object.injectFailure(); return new Response(null, { status: 204 });
    }
    if (request.method !== 'POST' || (!routes.has(url.pathname) && !/^\/v2alpha1\/admin\/issuedApiKeys\/[a-f0-9-]+:(rotate|revoke)$/.test(url.pathname))) return new Response('Not found', { status: 404 });
    const bytes = new Uint8Array(await request.arrayBuffer());
    const result = await object.handle({ method: request.method, url: url.pathname, body: bytes.toBase64() });
    return new Response(result.status === 204 ? null : Uint8Array.fromBase64(result.body), { status: result.status, headers: result.headers ?? {} });
  },
};
