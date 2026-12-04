// Private owner experiment. Install before issuing any continuation. Every
// change in native authority, visibility or user-ref input advances one
// database-local generation in the same SQLite transaction as the change.
const tables = ['authz_assignments','authz_membership_edges','authz_catalogs','authz_relations','authz_relation_references','authz_relation_closure','authz_expression_edges','authz_bundles','authz_bundle_members','resource_scope_index','users','user_attributes','teams','team_memberships','projects','json_schemas'];
const operations = ['INSERT','UPDATE','DELETE'];
export function installListRevision(storage) {
  storage.transactionSync(() => {
    const sql = storage.sql;
    sql.exec("CREATE TABLE IF NOT EXISTS mapi_admin_list_revision (singleton INTEGER PRIMARY KEY CHECK (singleton=1), revision INTEGER NOT NULL CHECK (typeof(revision)='integer' AND revision>=0))");
    sql.exec('INSERT OR IGNORE INTO mapi_admin_list_revision VALUES (1, 0)');
    for (const table of tables) for (const operation of operations) {
      const name = `mapi_admin_revision_${table}_${operation.toLowerCase()}`;
      sql.exec(`CREATE TRIGGER IF NOT EXISTS ${name} AFTER ${operation} ON ${table} BEGIN UPDATE mapi_admin_list_revision SET revision = revision + 1 WHERE singleton = 1; END`);
    }
    const rows = sql.exec("SELECT count(*) AS n FROM sqlite_schema WHERE type='trigger' AND name GLOB 'mapi_admin_revision_*'").one();
    if (rows.n !== tables.length * operations.length) throw Error('admin revision triggers unavailable');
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
