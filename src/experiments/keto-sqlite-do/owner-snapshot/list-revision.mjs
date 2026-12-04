// Private owner experiment. Install before issuing any continuation. Every
// change in native authority, visibility or user-ref input advances one
// database-local generation in the same SQLite transaction as the change.
import { assertOwnerFence } from '../../../../worker/owner-fence.js';

const tables = ['authz_assignments','authz_membership_edges','authz_catalogs','authz_relations','authz_relation_references','authz_relation_closure','authz_expression_edges','authz_bundles','authz_bundle_members','resource_scope_index','users','user_attributes','teams','team_memberships','projects','json_schemas'];
const operations = ['INSERT','UPDATE','DELETE'];
const tableSQL = "CREATE TABLE mapi_admin_list_revision (singleton INTEGER PRIMARY KEY CHECK (singleton=1), revision INTEGER NOT NULL CHECK (typeof(revision)='integer' AND revision>=0))";
const triggers = tables.flatMap(table => operations.map(operation => {
  const name = `mapi_admin_revision_${table}_${operation.toLowerCase()}`;
  return [name, `CREATE TRIGGER ${name} AFTER ${operation} ON ${table} BEGIN UPDATE mapi_admin_list_revision SET revision = revision + 1 WHERE singleton = 1; END`];
}));
export function installListRevision(storage, route) {
  storage.transactionSync(() => {
    assertOwnerFence(storage, route);
    const sql = storage.sql;
    let table = sql.exec("SELECT sql FROM sqlite_schema WHERE type='table' AND name='mapi_admin_list_revision'").toArray();
    const existing = sql.exec("SELECT name, sql FROM sqlite_schema WHERE type='trigger' AND name GLOB 'mapi_admin_revision_*'").toArray();
    if (table.length === 0) {
      if (existing.length) throw Error('orphaned admin revision triggers');
      sql.exec(tableSQL);
      sql.exec('INSERT INTO mapi_admin_list_revision VALUES (1, 0)');
      for (const [, definition] of triggers) sql.exec(definition);
      table = [{sql:tableSQL}];
    } else {
      if (existing.length !== triggers.length) throw Error('admin revision triggers unavailable');
      const actual = new Map(existing.map(row => [row.name,row.sql]));
      if (triggers.some(([name,definition]) => actual.get(name)!==definition)) throw Error('admin revision trigger changed');
    }
    if (table.length !== 1 || table[0].sql !== tableSQL) throw Error('admin revision schema changed');
    const row = sql.exec("SELECT CAST(revision AS TEXT) AS revision FROM mapi_admin_list_revision WHERE singleton=1 AND typeof(revision)='integer' AND revision>=0").toArray();
    if (row.length !== 1 || !/^(0|[1-9][0-9]*)$/.test(row[0].revision)) throw Error('admin revision unavailable');
  });
}
export function snapshotWithRevision(db, route, principal, projectSnapshot) {
  const snapshot = JSON.parse(projectSnapshot(db,route,principal));
  const exists = db.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name='mapi_admin_list_revision'").all();
  if (exists.length) {
    const revision = db.prepare('SELECT CAST(revision AS TEXT) AS revision FROM mapi_admin_list_revision WHERE singleton=1').all();
    if (revision.length !== 1 || !/^(0|[1-9][0-9]*)$/.test(revision[0].revision)) throw Error('admin revision unavailable');
    snapshot.adminRevision = revision[0].revision;
  }
  return JSON.stringify(snapshot);
}
