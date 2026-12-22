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
    if (url.pathname === '/cursor' || url.pathname === '/guarded') {
      const guarded = url.pathname === '/guarded';
      // Signal after the first row, while the cursor still has results.
      // This probes iteration only. It cannot interrupt a synchronous step.
      const controller = new AbortController();
      let visited = 0;
      let rolledBack = false;
      try {
        this.ctx.storage.transactionSync(() => {
          sql.exec("INSERT INTO entries VALUES ('partial')");
          const cursor = sql.exec('WITH RECURSIVE series(n) AS (VALUES(1) UNION ALL SELECT n + 1 FROM series WHERE n < 64) SELECT n FROM series');
          for (const row of cursor) {
            if (row.n !== ++visited) throw Error('unexpected cursor order');
            if (visited === 1) controller.abort();
            // Cooperative iteration only. The statement has already yielded.
            if (guarded) controller.signal.throwIfAborted();
          }
          controller.signal.throwIfAborted();
        });
      } catch (error) {
        if (error !== controller.signal.reason) throw error;
        rolledBack = true;
      }
      return Response.json({ visited, rolledBack, rows: sql.exec('SELECT id FROM entries').toArray() });
    }
    if (url.pathname === '/returning') {
      // A guard on row delivery can run after the whole write has been staged.
      const controller = new AbortController();
      let visited = 0;
      let staged = 0;
      try {
        this.ctx.storage.transactionSync(() => {
          const cursor = sql.exec('WITH RECURSIVE series(n) AS (VALUES(1) UNION ALL SELECT n + 1 FROM series WHERE n < 64) INSERT INTO entries SELECT n FROM series RETURNING id');
          if (!cursor.next().value?.id) throw Error('missing inserted id');
          visited++;
          controller.abort();
          staged = sql.exec('SELECT count(*) AS n FROM entries').one().n;
          // Finish the bounded write cursor before rolling back the savepoint.
          if (cursor.toArray().length !== 63) throw Error('short write cursor');
          controller.signal.throwIfAborted();
        });
      } catch (error) {
        if (error !== controller.signal.reason) throw error;
      }
      return Response.json({ visited, staged, rows: sql.exec('SELECT id FROM entries').toArray() });
    }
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
  const cursor = await mf.dispatchFetch('http://localhost/cursor?id=cursor').then(r => r.json());
  assert.deepEqual(cursor, { visited: 64, rolledBack: true, rows: [] });
  const guarded = await mf.dispatchFetch('http://localhost/guarded?id=guarded').then(r => r.json());
  assert.deepEqual(guarded, { visited: 1, rolledBack: true, rows: [] });
  const guardedRetry = await mf.dispatchFetch('http://localhost/commit?id=guarded').then(r => r.json());
  assert.deepEqual(guardedRetry.rows, [{ id: 'committed' }]);
  const returning = await mf.dispatchFetch('http://localhost/returning?id=write').then(r => r.json());
  assert.deepEqual(returning, { visited: 1, staged: 64, rows: [] });
  const writeRetry = await mf.dispatchFetch('http://localhost/commit?id=write').then(r => r.json());
  assert.deepEqual(writeRetry.rows, [{ id: 'committed' }]);
  const retry = await mf.dispatchFetch('http://localhost/commit?id=cursor').then(r => r.json());
  assert.deepEqual(retry.rows, [{ id: 'committed' }]);
  const [cancel, neighbor] = await Promise.all([
    mf.dispatchFetch('http://localhost/abort?id=cancel').then(r => r.json()),
    mf.dispatchFetch('http://localhost/commit?id=neighbor').then(r => r.json()),
  ]);
  assert.deepEqual(cancel.rows, []);
  assert.deepEqual(neighbor.rows, [{ id: 'committed' }]);
  const resumed = await mf.dispatchFetch('http://localhost/commit?id=cancel').then(r => r.json());
  assert.deepEqual(resumed.rows, [{ id: 'committed' }]);
  assert.equal(typeof cancel.interrupt, 'string');
  console.log(JSON.stringify({ rollback: true, neighbor: true, cursorRows: cursor.visited, guardedRows: guarded.visited,
    stagedAtFirstRow: returning.staged, sqlInterruptProperty: cancel.interrupt, scope: 'workerd-local-synthetic' }));
} finally {
  await mf.dispose();
}
