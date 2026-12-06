// Bounded decision inputs captured synchronously from the authenticated owner.
// Replay reads the same inputs inside the committing SQLite transaction.
const MAX_ROWS = 100;
const MAX_BYTES = 64 * 1024;
function rows(db, sql, ...args) {
  const values = db.prepare(sql + ' LIMIT 101').all(...args).map(row => Object.values(row));
  if (values.length > MAX_ROWS) throw Error('snapshot limit exceeded');
  return values;
}
export function projectSnapshot(db, route, principal, { includeRevoked = false, revision } = {}) {
  if (!route || typeof route.projectId !== 'string' || !route.projectId || typeof route.origin !== 'string' || !route.origin || typeof route.objectName !== 'string' || !route.objectName || !Number.isSafeInteger(route.generation) || route.generation < 1 || typeof principal !== 'string' || !principal) throw Error('invalid snapshot identity');
  const fence = rows(db, 'SELECT project_id, origin, object_name, generation, state FROM mapi_owner_fence WHERE singleton = 1');
  if (fence.length !== 1 || JSON.stringify(fence[0]) !== JSON.stringify([route.projectId,route.origin,route.objectName,route.generation,'active'])) throw Error('owner fence mismatch');
  const catalog = rows(db, "SELECT id, catalog_kind, owner_id, CAST(version AS TEXT), status, source_hash FROM authz_catalogs WHERE catalog_kind = 'system' AND owner_id = 'system' AND status = 'active' ORDER BY id");
  if (catalog.length !== 1) throw Error('active system catalog unavailable');
  const id = catalog[0][0];
  const user = rows(db, 'SELECT id, status FROM users WHERE project_id = ? AND id = ? ORDER BY id',route.projectId,principal);
  // The split owner tracks intervening mutations with its durable revision. The
  // synchronous experiment has no revision and keeps its historical comparison.
  const assignmentScope = includeRevoked
    ? 'WHERE project_id = ? ORDER BY id'
    : 'INDEXED BY idx_authz_assignments_principal_project WHERE project_id = ? AND revoked_at IS NULL ORDER BY principal_type, principal_id, rowid';
  const assignments = rows(db, `SELECT id, catalog_id, principal_type, principal_id, object_type, relation, scope_kind, scope_team_id, scope_resource_id, CAST(expires_at AS TEXT), CAST(revoked_at AS TEXT) FROM authz_assignments ${assignmentScope}`,route.projectId);
  // Expiration changes a decision without any SQLite mutation. This proof
  // excludes it rather than treating identical rows as a fresh decision.
  if (assignments.some(a => a[9] !== null && a[10] === null)) throw Error('expiring assignment unsupported');
  const members = rows(db, 'SELECT member_type, member_id, set_type, set_id FROM authz_membership_edges WHERE project_id = ? ORDER BY set_type, set_id, member_type, member_id',route.projectId);
  const closure = rows(db, 'SELECT from_object_type, from_relation, to_object_type, to_relation, CAST(depth AS TEXT) FROM authz_relation_closure WHERE catalog_id = ? ORDER BY from_object_type, from_relation, to_object_type, to_relation',id);
  const expressions = rows(db, 'SELECT object_type, relation, kind, source_object_type, source_relation, tupleset_object_type, tupleset_relation, CAST(position AS TEXT) FROM authz_expression_edges WHERE catalog_id = ? ORDER BY object_type, relation, position',id);
  const projection = JSON.stringify({version:1,route,principal,catalog,user,assignments,members,closure,expressions,...revision});
  if (new TextEncoder().encode(projection).length > MAX_BYTES) throw Error('snapshot size exceeded');
  return projection;
}
export function assertSnapshotUnchanged(db, route, principal, original, options) {
  if (typeof original !== 'string' || new TextEncoder().encode(original).length > MAX_BYTES || projectSnapshot(db,route,principal,options) !== original) throw Error('snapshot changed');
}
