import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { initializeOwnerFence, withOwnerFence } from '../../../../worker/owner-fence.js';
import { assertSnapshotUnchanged, projectSnapshot } from './projection.mjs';

const nextgenSource = process.env.MAPI_NEXTGEN_SOURCE || '.mapi/nextgen';
const nextgenRevision = 'b0b74cd4a198428ea9b82910c217259ffc62b65c';
const route = { projectId: 'p', origin: 'https://p.example', objectName: 'owner-p', generation: 1 };
const actor = 'actor';

function openOwnerFixture(context) {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  for (const migration of ['000001_init.sql', '000002_authz_mvp.sql']) {
    const path = `apps/api/internal/storage/dialect/sqlite/migration/sql/${migration}`;
    const source = execFileSync('git', ['-C', nextgenSource, 'show', `${nextgenRevision}:${path}`], { encoding: 'utf8' });
    db.exec(source.split('-- +goose Down')[0]);
  }
  db.exec(`
    INSERT INTO projects(id, name, created_at, updated_at, preview_origins) VALUES ('p', 'P', 1, 1, '[]');
    INSERT INTO users(project_id, id, schema_url, status, created_at, updated_at)
      VALUES ('p', 'actor', 'schema', 'active', 1, 1), ('p', 'other', 'schema', 'active', 1, 1);
    INSERT INTO authz_assignments(id, project_id, catalog_id, principal_type, principal_id, object_type, relation, scope_kind, created_at, updated_at)
      VALUES ('actor-grant', 'p', 'cat_sys_1', 'user', 'actor', 'project', 'admin', 'project', 1, 1),
             ('other-grant', 'p', 'cat_sys_1', 'user', 'other', 'project', 'admin', 'project', 1, 1);
  `);
  const storage = {
    sql: {
      exec(statement, ...args) {
        const rows = db.prepare(statement).all(...args);
        return { toArray: () => rows, one: () => rows[0] };
      },
    },
    transactionSync(callback) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const value = callback();
        db.exec('COMMIT');
        return value;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
  initializeOwnerFence(storage, route);
  return { db, storage };
}

test('the owner transaction rejects a changed projection for a revoked actor', context => {
  const { db, storage } = openOwnerFixture(context);
  const expected = projectSnapshot(db, route, actor);
  db.exec("UPDATE authz_assignments SET revoked_at = 2 WHERE id = 'actor-grant'");
  assert.throws(() => withOwnerFence(storage, route, () => {
    assertSnapshotUnchanged(db, route, actor, expected);
    assert.fail('the protected continuation must not run');
  }), /snapshot changed/);
});

test('a still-authorized actor requires the current projection inside the owner transaction', context => {
  const { db, storage } = openOwnerFixture(context);
  const expected = projectSnapshot(db, route, actor);
  db.exec("UPDATE authz_assignments SET revoked_at = 2 WHERE id = 'other-grant'");
  assert.equal(db.prepare("SELECT revoked_at FROM authz_assignments WHERE id = 'actor-grant'").get().revoked_at, null);
  assert.throws(() => withOwnerFence(storage, route, () => {
    assertSnapshotUnchanged(db, route, actor, expected);
    assert.fail('the protected continuation must not run');
  }), /snapshot changed/);
  const current = projectSnapshot(db, route, actor);
  assert.doesNotThrow(() => withOwnerFence(storage, route, () => assertSnapshotUnchanged(db, route, actor, current)));
});

test('the pinned active assignment index bounds projection reads and rejects a 101st live grant', context => {
  const { db } = openOwnerFixture(context);
  const traced = { prepare(statement) {
    if (statement.includes('FROM authz_assignments')) {
      const plan = db.prepare('EXPLAIN QUERY PLAN ' + statement).all('p').map(row => row.detail);
      assert.equal(plan.length, 1, 'no temporary sort or additional scan');
      assert.match(plan[0], /SEARCH authz_assignments USING INDEX idx_authz_assignments_principal_project/);
    }
    return db.prepare(statement);
  } };
  const insert = db.prepare(`INSERT INTO authz_assignments (id, project_id, catalog_id, principal_type,
    principal_id, object_type, relation, scope_kind, created_at, updated_at)
    VALUES (?, 'p', 'cat_sys_1', 'user', ?, 'project', 'admin', 'project', 1, 1)`);
  for (let i = 1; i <= 98; i++) insert.run('live-' + i, 'user-' + i);
  assert.equal(JSON.parse(projectSnapshot(traced, route, actor)).assignments.length, 100);
  insert.run('overflow', 'another');
  assert.throws(() => projectSnapshot(traced, route, actor), /snapshot limit exceeded/);
  db.exec("UPDATE authz_assignments SET revoked_at = 2 WHERE id = 'overflow'");
  assert.equal(JSON.parse(projectSnapshot(traced, route, actor)).assignments.length, 100);
});
