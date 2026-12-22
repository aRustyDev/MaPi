import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

// Keep the Worker, SQL adapter and SQLite DO real. Substitute the synchronous
// guest callback at the JS/Wasm seam to interrupt after either write.
const load = path => readFile(new URL(path, import.meta.url), 'utf8');
const fixture = `
  import worker, {KratosSQLite as Engine} from './worker.mjs';
  export class KratosSQLite extends Engine {
    async entered() { await globalThis.entered.promise; }
    async cancelBeforeCommit() {
      const controller = new AbortController();
      globalThis.cancelWrite = () => controller.abort();
      try {
        return await this.handle("late-abort", controller.signal);
      } finally { delete globalThis.cancelWrite; }
    }
  }
  export default {
    async fetch(request, env) {
      const owner = env.KRATOS_SQLITE.getByName("fixture");
      const op = new URL(request.url).pathname.slice(1);
      if (op === "rpc-abort") {
        const controller = new AbortController();
        const pending = worker.fetch(new Request("http://localhost/sessions/whoami", {
          signal: controller.signal,
        }), {...env, KRATOS_PUBLIC_URL:"http://localhost", KRATOS_UI_URL:"http://localhost",
          KRATOS_VERIFIER:{}, KRATOS_SECRET:"fixture-only"});
        await Promise.race([owner.entered(), pending.then(() => { throw Error("guest never waited"); })]);
        controller.abort();
        const reply = await pending;
        return Response.json({status:reply.status, counts:await owner.counts()});
      }
      if (op === "setup") await owner.initialize({
        date_columns: [], tables: [],
        schema: ["CREATE TABLE sessions (id TEXT PRIMARY KEY, active INTEGER)",
                 "CREATE TABLE session_devices (id TEXT PRIMARY KEY)"]
      });
      else if (op === "restart") {
        try { await owner.restart(); } catch (error) {
          if (!error.message.includes('fixture restart')) throw error;
          return Response.json({ interrupted:true });
        }
        throw Error('expected the old stub to disconnect');
      } else if (op !== "read") {
        const committed = op === "late-abort" ? await owner.cancelBeforeCommit() : await owner.handle(op);
        if (committed !== (op === "commit")) throw Error("unexpected transaction outcome");
      }
      return Response.json({ counts: await owner.counts(), instance: await owner.instance() });
    }
  };`;
const guest = `
  globalThis.entered = Promise.withResolvers();
  export async function invokeKratos({input, sqlite, signal}) {
    if (input.path === '/sessions/whoami') {
      if (!signal || signal.aborted) throw Error("missing live request signal");
      const aborted = new Promise(resolve => signal.addEventListener("abort", resolve, {once:true}));
      globalThis.entered.resolve();
      await aborted;
      let attempted = false;
      try {
        sqlite.transaction(() => { attempted = true; return true; });
      } catch (error) {
        if (error === signal.reason && !attempted) return {status:499};
        throw error;
      }
      throw Error("canceled guest entered transaction");
    }
    function write(statement) {
      const result = JSON.parse(sqlite.sql(JSON.stringify({statement,args:[],query:false})));
      if (result.changes !== 1) throw Error("fixture write did not run");
    }
    if (input === 'returning' || input === 'returning-tail') {
      // The guest ignores an overflow after the first 1,024 writes. The
      // enclosing savepoint must still be usable and roll both tables back.
      try {
        sqlite.transaction(() => {
          write("INSERT INTO session_devices VALUES ('device')");
          const returning = n => JSON.parse(sqlite.sql(JSON.stringify({
            statement: "WITH RECURSIVE ids(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM ids WHERE i < "+n+
              ") INSERT INTO sessions SELECT CAST(i AS TEXT),1 FROM ids RETURNING id",
            query:true, args:[],
          })));
          if (returning(1024).rows?.length !== 1024) throw Error('missing allowed writes');
          const cleared = JSON.parse(sqlite.sql(JSON.stringify({statement:'DELETE FROM sessions',args:[],query:false})));
          if (cleared.changes !== 1024) throw Error('unexpected write count');
          const rejected = returning(input === 'returning' ? 1025 : 1088);
          if (rejected.rows || rejected.error?.message !== 'Kratos fixture read limit exceeded') throw Error('unexpected overflow');
          return true;
        });
      } catch (error) {
        if (error.message !== 'Kratos transaction rejected') throw error;
        return false;
      }
      throw Error('committed partial returning results');
    }
    if (input === 'bounded') {
      const read = n => JSON.parse(sqlite.sql(JSON.stringify({
        statement:'WITH RECURSIVE series(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM series WHERE n < '+n+') SELECT n FROM series',
        query:true, args:[],
      })));
      const allowed = read(1024);
      if (allowed.rows?.length !== 1024 || Number(allowed.rows[1023][0].integer) !== 1024) throw Error('missing bounded results');
      try {
        sqlite.transaction(() => {
          write("INSERT INTO sessions VALUES ('s',1)");
          const rejected = read(1025);
          if (rejected.rows || rejected.error?.message !== 'Kratos fixture read limit exceeded') throw Error('partial or incorrect read');
          return true; // Even a guest ignoring the error must roll back.
        });
      } catch (error) {
        if (error.message !== 'Kratos transaction rejected') throw error;
        return false;
      }
      throw Error('committed after read failure');
    }
    try {
      sqlite.transaction(() => {
        write("INSERT INTO sessions VALUES ('s',1)");
        if (input === 'interrupt') return false;
        write("INSERT INTO session_devices VALUES ('s')");
        if (input === 'throw') throw Error('fixture interruption');
        // Even a successful guest return must not commit after cancellation.
        if (input === 'late-abort') globalThis.cancelWrite();
        return true;
      });
    } catch (error) {
      if (input === 'late-abort' && signal.aborted && error === signal.reason) return false;
      const expected = {interrupt:'Kratos transaction rejected',throw:'fixture interruption'};
      if (!Object.hasOwn(expected, input) || error.message !== expected[input]) throw error;
      return false;
    }
    return true;
  }`;

test('interrupted SQLite writes roll back together and a retried session survives a reset', {timeout:15000}, async () => {
  const modules = {
    'index.mjs': fixture,
    'worker.mjs': await load('worker.mjs'), 'sql.js': await load('../../../worker/sql.js'),
    'wasm_exec.js': 'export {};', 'kratos.wasm': 'export default null;',
    'runtime.mjs': guest, 'identity.schema.txt': "export default '{}';",
    'telemetry.mjs': await load('../../workers/kratos/telemetry.mjs'),
  };
  const mf = new Miniflare(convertV4MiniflareOptions({
    host:'127.0.0.1', port:0, telemetry:{ enabled:false }, workers:[{
      // Match the local workerd pin used by the capacity operator tests.
      name:'kratos-interrupt', compatibilityDate:'2026-11-25',
      compatibilityFlags:['enable_abortsignal_rpc'],
      bindings:{ KRATOS_FIXTURE:'true' },
      durableObjects:{ KRATOS_SQLITE:{className:'KratosSQLite',useSQLite:true} },
      modules:Object.entries(modules).map(([path, contents]) => ({type:'ESModule',path,contents})),
    }],
  }));
  async function run(op) {
    const res = await mf.dispatchFetch('http://localhost/' + op);
    assert.equal(res.status, 200, await res.clone().text());
    return res.json();
  }
  try {
    assert.deepEqual((await run('setup')).counts, [0,0]);
    assert.deepEqual(await run('rpc-abort'), {status:499, counts:[0,0]});
    for (const op of ['interrupt','throw','late-abort','bounded','returning','returning-tail']) assert.deepEqual((await run(op)).counts,[0,0]);
    const accepted = await run('commit');
    assert.deepEqual(accepted.counts,[1,1]);
    assert.deepEqual(await run('restart'), { interrupted:true });
    const restarted = await run('read');
    assert.notEqual(restarted.instance, accepted.instance);
    assert.deepEqual(restarted.counts,[1,1]);
  } finally { await mf.dispose(); }
});
