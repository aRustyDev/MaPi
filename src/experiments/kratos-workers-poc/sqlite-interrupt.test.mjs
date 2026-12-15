import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

// Keep the Worker, SQL adapter and SQLite DO real. Substitute the synchronous
// guest callback at the JS/Wasm seam to interrupt after either write.
const load = path => readFile(new URL(path, import.meta.url), 'utf8');
const fixture = `
  export { KratosSQLite } from './worker.mjs';
  export default {
    async fetch(request, env) {
      const owner = env.KRATOS_SQLITE.getByName("interrupt");
      const op = new URL(request.url).pathname.slice(1);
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
        const committed = await owner.handle(op);
        if (committed !== (op === "commit")) throw Error("unexpected transaction outcome");
      }
      return Response.json({ counts: await owner.counts(), instance: await owner.instance() });
    }
  };`;
const guest = `
  export function invokeKratos({input, sqlite}) {
    function write(statement) {
      const result = JSON.parse(sqlite.sql(JSON.stringify({statement,args:[],query:false})));
      if (result.changes !== 1) throw Error("fixture write did not run");
    }
    try {
      sqlite.transaction(() => {
        write("INSERT INTO sessions VALUES ('s',1)");
        if (input === 'interrupt') return false;
        write("INSERT INTO session_devices VALUES ('s')");
        if (input === 'throw') throw Error('fixture interruption');
        return true;
      });
    } catch (error) {
      const expected = {interrupt:'Kratos transaction rejected',throw:'fixture interruption'};
      if (!Object.hasOwn(expected, input) || error.message !== expected[input]) throw error;
      return false;
    }
    return true;
  }`;

test('interrupted SQLite writes roll back together and a retried session survives a reset', async () => {
  const modules = {
    'index.mjs': fixture,
    'worker.mjs': await load('worker.mjs'), 'sql.js': await load('../../../worker/sql.js'),
    'wasm_exec.js': 'export {};', 'kratos.wasm': 'export default null;',
    'runtime.mjs': guest, 'identity.schema.txt': "export default '{}';", 'telemetry.mjs': 'export function timing() {}',
  };
  const mf = new Miniflare(convertV4MiniflareOptions({
    host:'127.0.0.1', port:0, telemetry:{ enabled:false }, workers:[{
      // Match the local workerd pin used by the capacity operator tests.
      name:'kratos-interrupt', compatibilityDate:'2026-11-25',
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
    for (const op of ['interrupt','throw']) assert.deepEqual((await run(op)).counts,[0,0]);
    const accepted = await run('commit');
    assert.deepEqual(accepted.counts,[1,1]);
    assert.deepEqual(await run('restart'), { interrupted:true });
    const restarted = await run('read');
    assert.notEqual(restarted.instance, accepted.instance);
    assert.deepEqual(restarted.counts,[1,1]);
  } finally { await mf.dispose(); }
});
