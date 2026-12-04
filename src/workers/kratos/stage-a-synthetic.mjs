// Scope and SQL for the single dedicated synthetic staging proof.
import {validateDsn,stagingTarget} from './stage-db-dsn.mjs';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ident=/^[a-z_][a-z0-9_]{0,62}$/;
export function stageAGuard(env) {
  if(env.MAPI_STAGE_A_SYNTHETIC!=='dedicated-kratos-stage-a-143' || !env.KRATOS_SYNTHETIC_DB_NAME || env.KRATOS_SYNTHETIC_DB_NAME!==env.KRATOS_DB_NAME || env.KRATOS_OWNER_ROLE!=='mapi_kratos_owner_143' || !ident.test(env.KRATOS_MIGRATION_ROLE||'') || !ident.test(env.KRATOS_RUNTIME_ROLE||'') || env.KRATOS_RUNTIME_ROLE===env.KRATOS_MIGRATION_ROLE || env.KRATOS_OWNER_ROLE===env.KRATOS_MIGRATION_ROLE || env.KRATOS_OWNER_ROLE===env.KRATOS_RUNTIME_ROLE || !uuid.test(env.KRATOS_NETWORK_ID||'') || env.STAGE_A_PROVISION_URL!=='http://127.0.0.1:18791' || env.STAGE_A_REVOKE_URL!=='http://127.0.0.1:18790') throw Error('Stage A synthetic guard failed');
  return validateDsn(env.KRATOS_MIGRATION_DSN,stagingTargetFrom(env));
}
function stagingTargetFrom(env) {return {origin:env.KRATOS_DB_ORIGIN,database:env.KRATOS_DB_NAME,role:env.KRATOS_MIGRATION_ROLE};}
function check(id,email,network) {
  if(!uuid.test(id||'') || !uuid.test(network||'') || !/^stage-a-[0-9a-f]{32}@example\.invalid$/.test(email||'')) throw Error('invalid synthetic identity');
}
export function setupSQL(id,email,network) {
  check(id,email,network);
  return `BEGIN;
SET LOCAL lock_timeout='500ms'; SET LOCAL statement_timeout='5000ms';
DO $guard$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='mapi_kratos_owner_143' AND rolcanlogin AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)) OR EXISTS (SELECT 1 FROM pg_auth_members m JOIN pg_roles r ON r.oid=m.member WHERE r.rolname='mapi_kratos_owner_143') THEN RAISE EXCEPTION 'owner role is not isolated'; END IF;
 IF NOT EXISTS (SELECT 1 FROM identities i JOIN identity_credentials c ON c.identity_id=i.id AND c.nid=i.nid JOIN identity_credential_types t ON t.id=c.identity_credential_type_id JOIN identity_credential_identifiers n ON n.identity_credential_id=c.id AND n.identity_credential_type_id=t.id AND n.nid=i.nid WHERE i.id='${id}'::uuid AND i.nid='${network}'::uuid AND i.schema_id='default' AND i.state='active' AND t.name='password' AND n.identifier='${email}') THEN RAISE EXCEPTION 'synthetic identity mismatch'; END IF;
END $guard$;
CREATE TABLE IF NOT EXISTS mapi_identity_database (singleton BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK(singleton), organization TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS mapi_identity_binding (project TEXT PRIMARY KEY, organization TEXT NOT NULL REFERENCES mapi_identity_database(organization), generation BIGINT NOT NULL, schema_id TEXT NOT NULL, schema_version BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS mapi_identity_owner (external_id TEXT PRIMARY KEY, identity_id UUID NOT NULL UNIQUE REFERENCES identities(id));
INSERT INTO mapi_identity_database VALUES(TRUE,'org-mapi-synthetic-143') ON CONFLICT DO NOTHING;
INSERT INTO mapi_identity_binding VALUES('proj_mapi_synthetic_143','org-mapi-synthetic-143',1,'default',1) ON CONFLICT DO NOTHING;
INSERT INTO mapi_identity_owner VALUES('${email}','${id}'::uuid) ON CONFLICT DO NOTHING;
DO $guard$ BEGIN
 IF (SELECT count(*) FROM mapi_identity_database WHERE singleton=TRUE AND organization='org-mapi-synthetic-143')<>1 OR (SELECT count(*) FROM mapi_identity_binding WHERE project='proj_mapi_synthetic_143' AND organization='org-mapi-synthetic-143' AND generation=1 AND schema_id='default' AND schema_version=1)<>1 OR (SELECT count(*) FROM mapi_identity_owner WHERE external_id='${email}' AND identity_id='${id}'::uuid)<>1 THEN RAISE EXCEPTION 'synthetic ownership conflict'; END IF;
END $guard$;
GRANT CONNECT ON DATABASE CURRENT_DATABASE_PLACEHOLDER TO mapi_kratos_owner_143;
GRANT USAGE ON SCHEMA public TO mapi_kratos_owner_143;
GRANT SELECT (id,nid,state,schema_id) ON identities TO mapi_kratos_owner_143;
GRANT SELECT (identity_id) ON mapi_identity_owner TO mapi_kratos_owner_143;
GRANT SELECT (project,organization,generation,schema_id,schema_version), UPDATE (generation) ON mapi_identity_binding TO mapi_kratos_owner_143;
GRANT SELECT (organization,singleton), UPDATE (organization) ON mapi_identity_database TO mapi_kratos_owner_143;
GRANT SELECT (id,nid,identity_id,identity_credential_type_id) ON identity_credentials TO mapi_kratos_owner_143;
GRANT SELECT (id,name) ON identity_credential_types TO mapi_kratos_owner_143;
GRANT SELECT (nid,identity_credential_id,identity_credential_type_id,identifier) ON identity_credential_identifiers TO mapi_kratos_owner_143;
DO $guard$ BEGIN IF has_column_privilege('mapi_kratos_owner_143','identity_credentials','config','SELECT') THEN RAISE EXCEPTION 'owner role can read credential config'; END IF; END $guard$;
COMMIT;`;
}
export function prepareSQL(id,email,network,database) {
  if(!ident.test(database||'')) throw Error('invalid database');
  return setupSQL(id,email,network).replace('CURRENT_DATABASE_PLACEHOLDER',`"${database}"`);
}
export function cleanupSQL(id,email,network) {check(id,email,network);return `DELETE FROM mapi_identity_owner WHERE external_id='${email}' AND identity_id='${id}'::uuid;`;}
export function sessionSQL(id) {if(!uuid.test(id||'')) throw Error('invalid synthetic identity');return `SELECT id::text FROM sessions WHERE identity_id='${id}'::uuid AND active=true ORDER BY id;`;}
// Chromium must not inherit database DSNs or other operator environment.
export function stageABrowserEnvironment(env) {
  return Object.fromEntries(['PATH','HOME','TMPDIR'].filter(key=>typeof env[key]==='string').map(key=>[key,env[key]]));
}
export const stageAAppURL='https://localhost:18476/app';
export function assertStageAAppURL(value) { if(value!==stageAAppURL) throw Error('unexpected browser destination'); }
export function stageASession(context) { return context.request.get('https://localhost:18476/app/session',{maxRedirects:0}); }
