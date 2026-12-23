import { connect } from 'cloudflare:sockets';
import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';
import './wasm_exec.js';
import module from './kratos.wasm';
import schema from './identity.schema.txt';
import { invokeKratos } from './runtime.mjs';
import { timing } from './telemetry.mjs';
import { execute, sqliteError, stringifySQLResponse } from './sql.js';

const publicRoutes = new Set([
  'GET /self-service/login/browser', 'GET /self-service/login/flows',
  'POST /self-service/login', 'GET /sessions/whoami',
  'GET /self-service/logout/browser', 'GET /self-service/logout',
]);
const accountRoutes = new Set([
  'GET /self-service/recovery/browser', 'GET /self-service/recovery/flows', 'POST /self-service/recovery',
  'GET /self-service/verification/browser', 'GET /self-service/verification/flows', 'POST /self-service/verification',
  'GET /self-service/settings/browser', 'GET /self-service/settings/flows', 'POST /self-service/settings',
]);

// Only the local matrix binds PROBE. Request data cannot select a barrier.
// The private observer holds a checkpoint but cannot manufacture an abort.
function loginProbe(env, input, signal, storage) {
  if (!input.probeId || !env.PROBE || env.KRATOS_FIXTURE !== 'true') return;
  const post = (step, data) => env.PROBE.fetch('http://probe/' + step, {
    method:'POST', headers:{'x-trace':input.probeId}, body:JSON.stringify(data ?? {}),
  });
  const pending = [], marks = [];
  const staged = Boolean(storage && env.LOCAL_STAGED_LOGIN === 'true');
  let phase = 'start', wasmBytes = 0;
  const snapshot = () => JSON.stringify([
    storage.sql.exec('SELECT id, state, updated_at FROM identities ORDER BY id').toArray(),
    storage.sql.exec('SELECT id, config FROM identity_credentials ORDER BY id').toArray(),
  ]);
  const initial = staged ? snapshot() : null;
  const phases = staged || !storage ? ['before','between','precommit','committed'] : ['before','committed'];
  return {
    staged,
    fenceId:env.COMMIT_FENCE ? input.probeId : undefined,
    note(name) { pending.push(post(name).catch(() => null)); },
    // Synchronous transaction markers stay local until the transaction ends.
    mark(name) { marks.push({name, ordinal:marks.length + 1}); },
    memory(bytes) { wasmBytes = bytes; },
    async checkpoint(step) {
      if (signal.aborted || phase === 'refused' || phases.shift() !== step ||
          (step === 'committed' && staged && phase !== 'publishing')) {
        phase = 'refused';
        return false;
      }
      phase = 'refused';
      if (step === 'committed' && storage) await storage.sync();
      const result = await post(step);
      if (!result.ok || signal.aborted) return false;
      phase = step;
      return true;
    },
    publishing() {
      if (!staged) return false;
      if (phase === 'refused' || phase === 'publishing') throw Error('stale publication');
      if (phase !== 'precommit') return false;
      if (snapshot() !== initial) throw Error('login authority changed');
      phase = 'publishing';
      return true;
    },
    async drain(openSockets) {
      await Promise.all(pending);
      for (const mark of marks) await post(mark.name, {ordinal:mark.ordinal});
      await post('drained', {openSockets, wasmBytes});
    },
  };
}

async function dispatchRequest(request, env, admin = false, ctx) {
  const url = new URL(request.url);
  const route = `${request.method} ${url.pathname}`;
  const emailFlows = env.KRATOS_EMAIL_FLOWS === 'true' && Boolean(env.KRATOS_POSTGRES) && !env.KRATOS_SQLITE;
  if (!admin && !publicRoutes.has(route) && !(emailFlows && accountRoutes.has(route))) return new Response(null, { status: 404 });
  if (accountRoutes.has(route) && (request.headers.has('x-session-token') || request.headers.has('authorization'))) return new Response(null, { status: 400 });
  if (admin && !(request.method === 'DELETE' && /^\/sessions\/[0-9a-f-]{36}$/.test(url.pathname))) return new Response(null, { status: 404 });
  if ((!env.KRATOS_POSTGRES && !env.KRATOS_SQLITE) || !env.KRATOS_VERIFIER || !env.KRATOS_SECRET || !env.KRATOS_PUBLIC_URL || !env.KRATOS_UI_URL) {
    return new Response('configuration unavailable', { status: 503 });
  }
  const body = await request.text();
  if (body.length > 65536) return new Response(null, { status: 413 });
  let result;
  const input = { method: request.method, path: url.pathname + url.search, headers: Object.fromEntries([...request.headers].map(([key, value]) => [key, [value]])), body, admin, emailFlows,
    fixture: env.KRATOS_FIXTURE === 'true',
    faultDevice: env.KRATOS_FIXTURE === 'true' && request.headers.get('x-mapi-fixture-device-fault') === '1' };
  if (input.fixture && env.PROBE && route === 'POST /self-service/login') {
    const id = await (await env.PROBE.fetch('http://probe/open')).text();
    if (!/^[a-f0-9-]{36}$/.test(id)) return new Response(null,{status:503});
    input.probeId = id;
    if (env.COMMIT_FENCE) {
      const armed = await env.COMMIT_FENCE.fetch('http://fence/arm',{method:'POST',body:id});
      if (!armed.ok) return new Response(null,{status:503});
      // This is driven only by the real Worker signal. A committed row is
      // terminal, including if cancellation arrives after a lost reply.
      const cancel = () => ctx.waitUntil(env.COMMIT_FENCE.fetch('http://fence/cancel',
        {method:'POST',body:id}).then(async response => {
          const state = await response.text();
          const step = state === 'canceled' ? 'fence-canceled' :
            state === 'committed' ? 'fence-committed' : 'fence-missing';
          await env.PROBE.fetch('http://probe/'+step,{method:'POST',headers:{'x-trace':id}});
        }));
      if (request.signal.aborted) cancel();
      else request.signal.addEventListener('abort',cancel,{once:true});
    }
  }
  const signal = input.probeId ? AbortSignal.any([request.signal, AbortSignal.timeout(20000)]) : request.signal;
  try { result = env.KRATOS_SQLITE ? await env.KRATOS_SQLITE.getByName('fixture').handle(input, signal) : await invokeKratos({
    module, input,
    dsn: env.KRATOS_POSTGRES.connectionString, publicURL: env.KRATOS_PUBLIC_URL,
    uiURL: env.KRATOS_UI_URL, schema, secret: env.KRATOS_SECRET,
    verifier: env.KRATOS_VERIFIER, dial: (hostname, port) => connect({ hostname, port }),
    signal, probe:loginProbe(env, input, signal), telemetry: env.KRATOS_TIMINGS === 'true',
    abortBeforeDevice: env.KRATOS_FIXTURE === 'true' && request.headers.get('x-mapi-fixture-abort-before-device') === '1',
  }); } catch {
    console.error('Kratos request failed');
    return new Response('Kratos runtime unavailable', { status: 503 });
  }
  if (input.probeId && signal.aborted) return new Response(null, {status:499});
  const headers = new Headers();
  for (const [name, values] of Object.entries(result.headers || {})) for (const value of values) headers.append(name, value);
  if (env.KRATOS_FIXTURE === 'true' && result.faultTriggered) headers.set('x-mapi-fixture-fault-triggered', '1');
  if (env.KRATOS_FIXTURE === 'true' && result.abortObserved) {
    headers.set('x-mapi-fixture-abort-observed', '1');
    headers.set('x-mapi-fixture-abort-sockets', String(result.abortSocketCount));
  }
  const bodyless = [101, 204, 205, 304].includes(result.status);
  return new Response(bodyless ? null : result.body || null, { status: result.status, headers });
}

async function dispatch(request, env, admin = false, ctx) {
  const observations = timing(env.KRATOS_TIMINGS === 'true', [2]);
  try {
    const response = await observations.measure(2, () => dispatchRequest(request, env, admin, ctx));
    if (response.status >= 500) observations.fail(2); else if (response.status >= 400) observations.reject(2);
    return response;
  }
  finally { observations.flush(); }
}

export class KratosSQLite extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.fixtureInstance = crypto.randomUUID();
  }

  async handle(input, signal) {
    signal?.throwIfAborted();
    if (this.env.KRATOS_FIXTURE === 'true' && this.env.LOCAL_COMMIT_PROBE === 'true' &&
        this.env.OBS_SQLITE && input.method === 'POST' && input.path.split('?')[0] === '/self-service/login') {
      signal?.addEventListener('abort', () => this.ctx.waitUntil(this.env.OBS_SQLITE.fetch('http://probe/')), { once: true });
    }
    const storage = this.ctx.storage;
    const probe = loginProbe(this.env, input, signal, storage);
    const dateColumns = new Set(JSON.parse(storage.kv.get('mapi:date-columns') || '[]'));
    // A materialized SELECT can finish inside workerd before yielding any
    // rows. Bound local decoding, including RETURNING inside a transaction.
    // This is cooperative cancellation, never a native SQLite interrupt.
    const bounded = this.env.KRATOS_FIXTURE === 'true';
    // Only the isolated local browser harness supplies this binding. The
    // injection tests the synchronous host guard, not a network disconnect.
    const late = bounded && this.env.LOCAL_COMMIT_PROBE === 'true' &&
      input.method === 'POST' && input.path?.split('?')[0] === '/self-service/login' &&
      input.headers?.['x-mapi-fixture-abort-at-commit']?.[0] === '1';
    const controller = late ? new AbortController() : undefined;
    if (late) signal = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;
    const before = late ? this.counts() : undefined;
    const credentials = () => JSON.stringify(storage.sql.exec(
      'SELECT id, config FROM identity_credentials ORDER BY id').toArray());
    const original = late ? credentials() : undefined;
    if (late) this.lastGuard = undefined;
    let interrupted = false;
    let resultFailed = false;
    let insideTransaction = false;
    const checkReadRow = index => {
      signal?.throwIfAborted();
      if (bounded && index >= 1024) {
        resultFailed = true;
        throw new Error('Kratos fixture read limit exceeded');
      }
    };
    const counts = () => this.counts();
    const sqlite = {
      sql(request) {
        signal?.throwIfAborted();
        try {
          const result = execute(storage, JSON.parse(request), checkReadRow,
            bounded && insideTransaction ? checkReadRow : undefined);
          signal?.throwIfAborted();
          result.types = result.columns?.map(column => dateColumns.has(column) ? 'datetime' : '');
          return stringifySQLResponse(result);
        }
        catch (error) {
          signal?.throwIfAborted();
          return JSON.stringify({ error: sqliteError(error) });
        }
      },
      transaction(callback) {
        let publication = false;
        const result = storage.transactionSync(() => {
          signal?.throwIfAborted();
          const outer = insideTransaction;
          publication = !outer && probe?.publishing();
          if (publication) probe.mark('sqlite-authorized');
          const initialCounts = !outer && probe?.staged ? counts() : null;
          insideTransaction = true;
          try {
            if (callback() !== true || resultFailed) throw new Error('Kratos transaction rejected');
          } finally {
            insideTransaction = outer;
          }
          if (initialCounts && !counts().every((n,i) => n === initialCounts[i] + Number(publication))) {
            throw Error('unexpected staged write count');
          }
          if (late && !outer && counts().every((value, i) => value === before[i] + 1)) {
            interrupted = true;
            controller.abort();
          }
          // This local-only receipt is written in the same transaction as
          // the staged session/device pair. A rollback removes it too.
          if (publication) storage.sql.exec(
            'INSERT INTO mapi_fixture_receipt (attempt) VALUES (?)', input.probeId);
          // A synchronous step can finish after cancellation. Reject the
          // transaction before returning control to the SQLite commit.
          signal?.throwIfAborted();
          if (publication) probe.mark('sqlite-last-check');
        });
        if (publication) probe.mark('sqlite-transaction-return');
        return result;
      },
    };
    try {
      return await invokeKratos({ module, input, signal, probe, storage: 'sqlite', dsn: 'sqlite://file:kratos.db?_fk=true',
        abortBeforeDevice: bounded && input.headers?.['x-mapi-fixture-abort-before-device']?.[0] === '1',
        publicURL: this.env.KRATOS_PUBLIC_URL, uiURL: this.env.KRATOS_UI_URL,
        schema, secret: this.env.KRATOS_SECRET, verifier: this.env.KRATOS_VERIFIER, sqlite, telemetry: this.env.KRATOS_TIMINGS === 'true' });
    } finally {
      if (late) {
        this.lastGuard = {
          bothWritesObserved: interrupted, aborted: signal.aborted,
          rolledBack: counts().every((value, i) => value === before[i]),
          credentialUnchanged: original !== '[]' && original === credentials(),
        };
      }
    }
  }

  async witness() {
    if (!this.env.PROBE || this.env.KRATOS_FIXTURE !== 'true') throw Error('local observer disabled');
    const storage = this.ctx.storage;
    await storage.sync();
    const data = storage.sql.exec('SELECT id, config FROM identity_credentials ORDER BY id').toArray();
    const original = JSON.stringify(data);
    const credential = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(original)))).join('-');
    const pairs = storage.sql.exec('SELECT s.id, s.active, count(d.id) AS devices FROM sessions s LEFT JOIN session_devices d ON s.id=d.session_id GROUP BY s.id ORDER BY s.id').toArray();
    return {sessions:pairs.length, devices:this.counts()[1], complete:pairs.every(p => p.devices === 1),
      credential:data.length > 0 ? credential : null,
      ids:pairs.map(p => p.id), active:pairs.filter(p => p.active).map(p => p.id),
      receipts:storage.sql.exec('SELECT attempt FROM mapi_fixture_receipt ORDER BY attempt')
        .toArray().map(row => row.attempt)};
  }
  commitCheck() {
    if (this.env.KRATOS_FIXTURE !== 'true' || this.env.LOCAL_COMMIT_PROBE !== 'true') throw new Error('fixture disabled');
    return this.lastGuard ?? null;
  }

  initialize(fixture) {
    if (this.env.KRATOS_FIXTURE !== 'true') throw new Error('fixture disabled');
    this.ctx.storage.transactionSync(() => {
      if (this.env.PROBE) this.ctx.storage.sql.exec(
        'CREATE TABLE IF NOT EXISTS mapi_fixture_receipt (attempt TEXT PRIMARY KEY)');
      this.ctx.storage.kv.put('mapi:date-columns', JSON.stringify(fixture.date_columns));
      for (const statement of fixture.schema) this.ctx.storage.sql.exec(statement);
      for (const table of fixture.tables) {
        for (const row of table.rows) {
          const values = row.map(value => value && typeof value === 'object' && value.blob ? Uint8Array.fromBase64(value.blob).buffer : value);
          const columns = table.columns.map(name => `"${name.replaceAll('"', '""')}"`).join(',');
          const name = table.name.replaceAll('"', '""');
          this.ctx.storage.sql.exec(`INSERT INTO "${name}" (${columns}) VALUES (${values.map(() => '?').join(',')})`, ...values);
        }
      }
    });
  }

  sessionStates(ids) {
    if (this.env.KRATOS_FIXTURE !== 'true') throw new Error('fixture disabled');
    return ids.map(id => {
      const row = this.ctx.storage.sql.exec('SELECT active FROM sessions WHERE id = ?', id).toArray()[0];
      return row ? !!row.active : null;
    });
  }

  counts() {
    if (this.env.KRATOS_FIXTURE !== 'true') throw new Error('fixture disabled');
    return ['sessions', 'session_devices'].map(name => this.ctx.storage.sql.exec(`SELECT count(*) AS count FROM ${name}`).one().count);
  }
  instance() {
    if (this.env.KRATOS_FIXTURE !== 'true') throw new Error('fixture disabled');
    return this.fixtureInstance;
  }
  restart() {
    if (this.env.KRATOS_FIXTURE !== 'true') throw new Error('fixture disabled');
    this.ctx.abort('fixture restart');
  }
}

export class KratosFixture extends WorkerEntrypoint {
  commitCheck() {
    if (this.env.KRATOS_FIXTURE !== 'true' || this.env.LOCAL_COMMIT_PROBE !== 'true') throw new Error('fixture disabled');
    return this.env.KRATOS_SQLITE.getByName('fixture').commitCheck();
  }
  initialize(fixture) {
    if (this.env.KRATOS_FIXTURE !== 'true') throw new Error('fixture disabled');
    return this.env.KRATOS_SQLITE.getByName('fixture').initialize(fixture);
  }
  sessionStates(ids) {
    if (this.env.KRATOS_FIXTURE !== 'true') throw new Error('fixture disabled');
    return this.env.KRATOS_SQLITE.getByName('fixture').sessionStates(ids);
  }
  counts() {
    if (this.env.KRATOS_FIXTURE !== 'true') throw new Error('fixture disabled');
    return this.env.KRATOS_SQLITE.getByName('fixture').counts();
  }
  instance() {
    if (this.env.KRATOS_FIXTURE !== 'true') throw new Error('fixture disabled');
    return this.env.KRATOS_SQLITE.getByName('fixture').instance();
  }
  restart() {
    if (this.env.KRATOS_FIXTURE !== 'true') throw new Error('fixture disabled');
    return this.env.KRATOS_SQLITE.getByName('fixture').restart();
  }
}

export class KratosAdmin extends WorkerEntrypoint {
  fetch(request) { return dispatch(request, this.env, true); }
}

export default {
  fetch(request, env, ctx) {
    if (env.KRATOS_FIXTURE === 'true' && env.LOCAL_COMMIT_PROBE === 'true' && env.OBS &&
        request.method === 'POST' && new URL(request.url).pathname === '/self-service/login') {
      request.signal.addEventListener('abort', () => ctx.waitUntil(env.OBS.fetch('http://probe/')), { once: true });
      if (env.PROBE) {
        // Retain the local observer across disconnection until the guest
        // reports its cleanup. Never restart work or detach it from signal.
        const action = dispatch(request, env, false, ctx);
        ctx.waitUntil(action.then(() => {}, () => {}));
        return action;
      }
    }
    return dispatch(request, env);
  },
};
