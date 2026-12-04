// Owner-local pagination state. The exact schema is shared by installation and
// relocation inspection. Its signing key is not part of the project archive.
const tables = ['authz_assignments','authz_membership_edges','authz_catalogs','authz_relations','authz_relation_references','authz_relation_closure','authz_expression_edges','authz_bundles','authz_bundle_members','resource_scope_index','users','user_attributes','teams','team_memberships','projects','json_schemas'];
const operations = ['INSERT','UPDATE','DELETE'];
const table = { type: "table", name: "mapi_admin_list_revision", tbl_name: "mapi_admin_list_revision", sql: "CREATE TABLE mapi_admin_list_revision (singleton INTEGER PRIMARY KEY CHECK (singleton=1), revision INTEGER NOT NULL CHECK (typeof(revision)='integer' AND revision>=0), cursor_key TEXT NOT NULL, policy_digest TEXT NOT NULL)" };
const triggers = tables.flatMap(table => operations.map(operation => {
  const name = `mapi_admin_revision_${table}_${operation.toLowerCase()}`;
  return { type: "trigger", name, tbl_name: table, sql: `CREATE TRIGGER ${name} AFTER ${operation} ON ${table} BEGIN UPDATE mapi_admin_list_revision SET revision = revision + 1 WHERE singleton = 1; END` };
}));
export const adminListSchema = [table, ...triggers];
