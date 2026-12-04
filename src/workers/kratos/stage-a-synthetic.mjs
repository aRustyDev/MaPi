// Scope and SQL for the dedicated synthetic staging proof.
import { validateDsn } from './stage-db-dsn.mjs';
import { loopbackOrigin, stageALane } from './stage-a-lanes.mjs';
import { contextSessionHandle, syntheticHTTPS } from './synthetic-https-client.mjs';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ident=/^[a-z_][a-z0-9_]{0,62}$/;
const secondaryDatabase = stageALane('secondary').dedicatedDatabase;
function matchesDatabase(lane, database) {
  return ident.test(database || '') && (lane.dedicatedDatabase === database ||
    (!lane.dedicatedDatabase && database !== secondaryDatabase));
}
export function stageAGuard(env) {
  const lane = stageALane(env.SYNTHETIC_STAGE_LANE);
  if (env.MAPI_STAGE_A_SYNTHETIC !== lane.guard || env.KRATOS_SYNTHETIC_DB_NAME !== env.KRATOS_DB_NAME ||
      !matchesDatabase(lane, env.KRATOS_DB_NAME) ||
      env.KRATOS_OWNER_ROLE !== lane.ownerRole || !ident.test(env.KRATOS_MIGRATION_ROLE || '') ||
      !ident.test(env.KRATOS_RUNTIME_ROLE || '') || new Set([env.KRATOS_MIGRATION_ROLE, env.KRATOS_RUNTIME_ROLE, lane.ownerRole]).size !== 3 ||
      !uuid.test(env.KRATOS_NETWORK_ID || '') || env.STAGE_A_PROVISION_URL !== loopbackOrigin(lane.ports.stockAdmin) ||
      env.STAGE_A_REVOKE_URL !== loopbackOrigin(lane.ports.revoke)) throw Error('Stage A synthetic guard failed');
  return validateDsn(env.KRATOS_MIGRATION_DSN,stagingTargetFrom(env));
}
function stagingTargetFrom(env) {return {origin:env.KRATOS_DB_ORIGIN,database:env.KRATOS_DB_NAME,role:env.KRATOS_MIGRATION_ROLE};}
function check(id,email,network) {
  if(!uuid.test(id||'') || !uuid.test(network||'') || !/^stage-a-[0-9a-f]{32}@example\.invalid$/.test(email||'')) throw Error('invalid synthetic identity');
}
export function setupSQL(id,email,network,laneName) {
  check(id,email,network);
  const { ownerRole, scope } = stageALane(laneName);
  return `BEGIN;
SET LOCAL lock_timeout='500ms'; SET LOCAL statement_timeout='5000ms';
DO $guard$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='${ownerRole}' AND rolcanlogin AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)) OR EXISTS (SELECT 1 FROM pg_auth_members m JOIN pg_roles r ON r.oid=m.member WHERE r.rolname='${ownerRole}') THEN RAISE EXCEPTION 'owner role is not isolated'; END IF;
 IF NOT EXISTS (SELECT 1 FROM identities i JOIN identity_credentials c ON c.identity_id=i.id AND c.nid=i.nid JOIN identity_credential_types t ON t.id=c.identity_credential_type_id JOIN identity_credential_identifiers n ON n.identity_credential_id=c.id AND n.identity_credential_type_id=t.id AND n.nid=i.nid WHERE i.id='${id}'::uuid AND i.nid='${network}'::uuid AND i.schema_id='${scope.schemaId}' AND i.state='active' AND t.name='password' AND n.identifier='${email}') THEN RAISE EXCEPTION 'synthetic identity mismatch'; END IF;
END $guard$;
CREATE TABLE IF NOT EXISTS mapi_identity_database (singleton BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK(singleton), organization TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS mapi_identity_binding (project TEXT PRIMARY KEY, organization TEXT NOT NULL REFERENCES mapi_identity_database(organization), generation BIGINT NOT NULL, schema_id TEXT NOT NULL, schema_version BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS mapi_identity_owner (external_id TEXT PRIMARY KEY, identity_id UUID NOT NULL UNIQUE REFERENCES identities(id));
INSERT INTO mapi_identity_database VALUES(TRUE,'${scope.orgId}') ON CONFLICT DO NOTHING;
INSERT INTO mapi_identity_binding VALUES('${scope.projectId}','${scope.orgId}',${scope.generation},'${scope.schemaId}',${scope.schemaVersion}) ON CONFLICT DO NOTHING;
INSERT INTO mapi_identity_owner VALUES('${email}','${id}'::uuid) ON CONFLICT DO NOTHING;
DO $guard$ BEGIN
 IF (SELECT count(*) FROM mapi_identity_database WHERE singleton=TRUE AND organization='${scope.orgId}')<>1 OR (SELECT count(*) FROM mapi_identity_binding WHERE project='${scope.projectId}' AND organization='${scope.orgId}' AND generation=${scope.generation} AND schema_id='${scope.schemaId}' AND schema_version=${scope.schemaVersion})<>1 OR (SELECT count(*) FROM mapi_identity_owner WHERE external_id='${email}' AND identity_id='${id}'::uuid)<>1 THEN RAISE EXCEPTION 'synthetic ownership conflict'; END IF;
END $guard$;
GRANT CONNECT ON DATABASE CURRENT_DATABASE_PLACEHOLDER TO ${ownerRole};
GRANT USAGE ON SCHEMA public TO ${ownerRole};
GRANT SELECT (id,nid,state,schema_id) ON identities TO ${ownerRole};
GRANT SELECT (identity_id) ON mapi_identity_owner TO ${ownerRole};
GRANT SELECT (project,organization,generation,schema_id,schema_version), UPDATE (generation) ON mapi_identity_binding TO ${ownerRole};
GRANT SELECT (organization,singleton), UPDATE (organization) ON mapi_identity_database TO ${ownerRole};
GRANT SELECT (id,nid,identity_id,identity_credential_type_id) ON identity_credentials TO ${ownerRole};
GRANT SELECT (id,name) ON identity_credential_types TO ${ownerRole};
GRANT SELECT (nid,identity_credential_id,identity_credential_type_id,identifier) ON identity_credential_identifiers TO ${ownerRole};
DO $guard$ BEGIN IF has_column_privilege('${ownerRole}','identity_credentials','config','SELECT') THEN RAISE EXCEPTION 'owner role can read credential config'; END IF; END $guard$;
COMMIT;`;
}
export function prepareSQL(id,email,network,database,laneName) {
  const lane = stageALane(laneName);
  if (!matchesDatabase(lane, database)) throw Error('invalid database');
  return setupSQL(id,email,network,laneName).replace('CURRENT_DATABASE_PLACEHOLDER',`"${database}"`);
}
export function cleanupSQL(id,email,network) {check(id,email,network);return `DELETE FROM mapi_identity_owner WHERE external_id='${email}' AND identity_id='${id}'::uuid;`;}
export function sessionSQL(id) {if(!uuid.test(id||'')) throw Error('invalid synthetic identity');return `SELECT id::text FROM sessions WHERE identity_id='${id}'::uuid AND active=true ORDER BY id;`;}
// The update remains in the dedicated migration connection and requires the
// exact synthetic owner as well as the stock network, identity and session.
export function expireSessionSQL(id,email,network,session) {
  check(id,email,network);if(!uuid.test(session||'')) throw Error('invalid synthetic session');
  return `WITH expired AS (UPDATE sessions SET expires_at=clock_timestamp()-interval '1 minute' WHERE id='${session}'::uuid AND nid='${network}'::uuid AND identity_id='${id}'::uuid AND active=true AND expires_at>clock_timestamp() AND EXISTS (SELECT 1 FROM mapi_identity_owner WHERE external_id='${email}' AND identity_id='${id}'::uuid) RETURNING id) SELECT count(*) FROM expired;`;
}
// Chromium must not inherit database DSNs or other operator environment.
export function stageABrowserEnvironment(env) {
  return Object.fromEntries(['PATH','HOME','TMPDIR'].filter(key=>typeof env[key]==='string').map(key=>[key,env[key]]));
}
export function assertStageAAppURL(value, laneName) { if (value !== stageALane(laneName).scope.origin + '/app') throw Error('unexpected browser destination'); }
export async function stageASession(context, laneName) { const origin=stageALane(laneName).scope.origin;return syntheticHTTPS({origin,operation:'session',handle:await contextSessionHandle(context,origin)}); }
