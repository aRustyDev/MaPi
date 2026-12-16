import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

// This isolates the synchronous Node SQLite adapter used by the profile.
// It does not claim anything about workerd's SQLite engine or PostgreSQL.
test('aborting during a synchronous SQLite statement does not interrupt that statement', () => {
  const db = new DatabaseSync(':memory:');
  const controller = new AbortController();
  let visits = 0;
  try {
    assert.equal(typeof db.interrupt, 'undefined');
    db.function('fixture_abort', () => {
      if (++visits === 1) controller.abort();
      return 1;
    });
    const result = db.prepare(`WITH RECURSIVE numbers(n) AS (
      VALUES (1) UNION ALL SELECT n + 1 FROM numbers WHERE n < 64
    ) SELECT count(*) AS count FROM numbers WHERE fixture_abort() = 1`).get();
    assert.equal(controller.signal.aborted, true);
    assert.equal(visits, 64);
    assert.equal(result.count, 64);
    assert.equal(db.prepare('SELECT 1 AS ready').get().ready, 1);
  } finally {
    db.close();
  }
});
