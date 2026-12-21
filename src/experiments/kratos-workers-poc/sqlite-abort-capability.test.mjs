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

test('a canceled write can be rolled back at the transaction boundary after synchronous execution', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec("CREATE TABLE sessions(id TEXT PRIMARY KEY, active INTEGER); INSERT INTO sessions VALUES ('neighbor',1)");
    let attempts = 0;
    const controller = new AbortController();
    db.function('cancel_during_write', () => {
      attempts++;
      controller.abort();
      return 1;
    });
    // AbortSignal alone left a real row visible in the transaction. A caller
    // must check cancellation before commit, even after a successful write.
    db.exec("BEGIN; INSERT INTO sessions VALUES ('retry',cancel_during_write())");
    assert.equal(controller.signal.aborted,true);
    const count = () => db.prepare('SELECT count(*) AS n FROM sessions').get().n;
    assert.equal(count(),2);
    if (controller.signal.aborted) db.exec('ROLLBACK');
    assert.equal(count(),1);
    assert.equal(db.prepare("SELECT active FROM sessions WHERE id='neighbor'").get().active,1);
    db.exec("BEGIN; INSERT INTO sessions VALUES ('retry',1); COMMIT");
    assert.equal(attempts,1);
    assert.equal(count(),2);
  } finally {
    db.close();
  }
});
