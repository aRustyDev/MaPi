// Private RPC only. The caller supplies a previously verified scope; this
// service independently checks the configured database, organization and
// network and the persisted project binding in the same SQL statement.
import { WorkerEntrypoint } from 'cloudflare:workers';
import pg from 'pg';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function normalizePasswordIdentifier(value) {
  // Kratos uses Go's Unicode lower/trim. For this bounded first slice, ASCII
  // lower/trim is identical; reject all other inputs until parity is proven.
  if (typeof value !== 'string' || value.length > 1024 || !/^[\x09-\x0d\x20-\x7e]+$/.test(value)) return null;
  return value.trim().toLowerCase() || null;
}
export class IdentityOwner extends WorkerEntrypoint {
  async lookup(scope, identifier) {
    const normalized = normalizePasswordIdentifier(identifier);
    const env = this.env;
    if (!normalized || !scope || typeof scope.projectId !== 'string' || !scope.projectId ||
        scope.orgId !== env.OWNER_ORGANIZATION || scope.database !== env.OWNER_DATABASE ||
        !env.OWNER_ORGANIZATION || !env.OWNER_DATABASE || !uuid.test(env.OWNER_NETWORK || '') ||
        typeof scope.schemaId !== 'string' || !scope.schemaId ||
        !Number.isSafeInteger(scope.generation) || scope.generation < 1 ||
        !Number.isSafeInteger(scope.schemaVersion) || scope.schemaVersion < 1) return null;
    const client = new pg.Client({connectionString:env.KRATOS_POSTGRES.connectionString, connectionTimeoutMillis:2000, query_timeout:2500, application_name:'mapi_kratos_owner'});
    let disconnected = false;
    client.on('error', () => { disconnected = true; });
    client.on('end', () => { disconnected = true; });
    try {
      await client.connect();
      await client.query('BEGIN');
      await client.query("SET LOCAL lock_timeout = '500ms'; SET LOCAL statement_timeout = '2000ms'; SET LOCAL idle_in_transaction_session_timeout = '4000ms'");
      const binding = await client.query(`SELECT b.project FROM mapi_identity_binding b
JOIN mapi_identity_database d ON d.organization=b.organization AND d.singleton=TRUE
WHERE b.project=$1 AND b.organization=$2 AND b.generation=$3 AND b.schema_id=$4 AND b.schema_version=$5
FOR SHARE OF b, d`, [scope.projectId,scope.orgId,scope.generation,scope.schemaId,scope.schemaVersion]);
      if (binding.rows.length !== 1) { await client.query('ROLLBACK'); return null; }
      const result = await client.query(`SELECT o.identity_id::text AS identity_id
FROM mapi_identity_owner o
JOIN identities i ON i.id=o.identity_id
JOIN mapi_identity_binding b ON b.project=$1
JOIN mapi_identity_database d ON d.organization=b.organization AND d.singleton=TRUE
JOIN identity_credentials ic ON ic.identity_id=i.id AND ic.nid=i.nid
JOIN identity_credential_types ict ON ict.id=ic.identity_credential_type_id
JOIN identity_credential_identifiers ici ON ici.identity_credential_id=ic.id AND ici.identity_credential_type_id=ict.id AND ici.nid=i.nid
WHERE b.organization=$2 AND b.generation=$3 AND b.schema_id=$4 AND b.schema_version=$5
  AND i.nid=$6::uuid AND i.state='active' AND i.schema_id=$4 AND ict.name='password' AND ici.identifier=$7
LIMIT 2`, [scope.projectId,scope.orgId,scope.generation,scope.schemaId,scope.schemaVersion,env.OWNER_NETWORK,normalized]);
      if (disconnected) throw new Error('owner unavailable');
      const commit = await client.query('COMMIT');
      if (disconnected || commit.command !== 'COMMIT') throw new Error('owner unavailable');
      return result.rows.length === 1 && uuid.test(result.rows[0].identity_id) ? result.rows[0].identity_id : null;
    } catch (error) {
      try { await client.query('ROLLBACK'); } catch {}
      throw error;
    } finally { await client.end().catch(() => {}); }
  }
}
export default { fetch() { return new Response(null,{status:404}); } };
