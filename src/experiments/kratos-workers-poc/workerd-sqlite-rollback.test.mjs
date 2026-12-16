// Local workerd SQL rollback and neighbor isolation. This does not claim that
// an AbortSignal interrupts a synchronous SQL statement already executing.
import assert from 'node:assert/strict';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

const script = `
import { DurableObject } from 'cloudflare:workers';
export class SqlFixture extends DurableObject {
  async fetch(request) {
    const sql = this.ctx.storage.sql;
    sql.exec('CREATE TABLE IF NOT EXISTS entries (id TEXT PRIMARY KEY)');
    const url = new URL(request.url);
    if (url.pathname === '/abort') {
      try {
        this.ctx.storage.transactionSync(() => {
          sql.exec("INSERT INTO entries VALUES ('rolled-back')");
          throw Error('synthetic cancel before commit');
        });
      } catch (e) {
        if (e.message !== 'synthetic cancel before commit') throw e;
      }
    } else if (url.pathname === '/commit') {
      sql.exec("INSERT INTO entries VALUES ('committed')");
    }
    return Response.json({
      rows: sql.exec('SELECT id FROM entries ORDER BY id').toArray(),
      interrupt: typeof sql.interrupt,
    });
  }
}
export default {
  fetch(request, env) {
    const id = env.SQL.idFromName(new URL(request.url).searchParams.get('id'));
    return env.SQL.get(id).fetch(request);
  }
};
`;
const mf = new Miniflare(convertV4MiniflareOptions({
  host: '127.0.0.1', port: 0, telemetry: { enabled: false }, workers: [{
    name: 'sqlite-neighbor-fixture', compatibilityDate: '2026-11-18',
    modules: [{ type: 'ESModule', path: 'fixture.mjs', contents: script }],
    durableObjects: { SQL: { className: 'SqlFixture', useSQLite: true } },
  }],
}));
try {
  const [cancel, neighbor] = await Promise.all([
    mf.dispatchFetch('http://localhost/abort?id=cancel').then(r => r.json()),
    mf.dispatchFetch('http://localhost/commit?id=neighbor').then(r => r.json()),
  ]);
  assert.deepEqual(cancel.rows, []);
  assert.deepEqual(neighbor.rows, [{ id: 'committed' }]);
  const resumed = await mf.dispatchFetch('http://localhost/commit?id=cancel').then(r => r.json());
  assert.deepEqual(resumed.rows, [{ id: 'committed' }]);
  assert.equal(typeof cancel.interrupt, 'string');
  console.log(JSON.stringify({ rollback: true, neighbor: true,
    sqlInterruptProperty: cancel.interrupt, scope: 'workerd-local-synthetic' }));
} finally {
  await mf.dispose();
}
