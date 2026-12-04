// Installation SQL for an isolated candidate. Never install implicitly.
const ident=/^[a-z_][a-z0-9_]{0,62}$/;
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const value=/^[A-Za-z0-9_.:-]{1,200}$/;
function digestSQL({database,ownerRole,readerRole,network,project,organization,schemaId,generation,schemaVersion,requiredAal,managed}={}, prebinding=false) {
  if(!ident.test(database||'') || !ident.test(ownerRole||'') || !ident.test(readerRole||'') || ownerRole===readerRole ||
     (!uuid.test(network||'') || network.toLowerCase()==='00000000-0000-0000-0000-000000000000') || ![project,organization,schemaId,requiredAal].every(x=>typeof x==='string' && value.test(x)) ||
     !Number.isSafeInteger(generation) || generation<1 || !Number.isSafeInteger(schemaVersion) || schemaVersion<1)throw Error('Invalid live-session installation scope');
  if (managed !== undefined) {
    if (!managed || typeof managed !== 'object' || Array.isArray(managed) || !['databaseOwner,grantorRole,migrationRole,provisionerRole','databaseOwner,grantorRole,migrationRole,provisionerRole,trustedControl'].includes(Object.keys(managed).sort().join(',')) ||
        ![managed.databaseOwner,managed.grantorRole,managed.migrationRole,managed.provisionerRole].every(x => ident.test(x||'')) || managed.databaseOwner !== managed.migrationRole ||
        new Set([ownerRole,readerRole,managed.migrationRole,managed.provisionerRole,managed.grantorRole]).size !== 5) throw Error('Invalid managed role scope');
  }
  const control=managed?.trustedControl;
  if (control !== undefined) {
    if (!control || typeof control !== 'object' || Array.isArray(control) || !['acknowledgeUnrelatedMemberships,adminGrantor,migrationInherit,provisionerFlags','acknowledgeUnrelatedMemberships,adminGrantor,inheritGrantor,migrationInherit,provisionerFlags'].includes(Object.keys(control).sort().join(',')) || control.acknowledgeUnrelatedMemberships !== true ||
        !ident.test(control.adminGrantor||'') || [ownerRole,readerRole,managed.migrationRole,managed.provisionerRole].includes(control.adminGrantor) || (control.inheritGrantor !== undefined && (!ident.test(control.inheritGrantor||'') || [ownerRole,readerRole,managed.migrationRole,control.adminGrantor].includes(control.inheritGrantor))) || typeof control.migrationInherit !== 'boolean' ||
        !control.provisionerFlags || typeof control.provisionerFlags !== 'object' || Array.isArray(control.provisionerFlags) || Object.keys(control.provisionerFlags).sort().join(',') !== 'bypassrls,createdb,inherit,replication' || !Object.values(control.provisionerFlags).every(v=>typeof v==='boolean')) throw Error('Invalid trusted control scope');
  }
  const migrationFlags=control ? ` AND rolinherit=${control.migrationInherit}` : '';
  const provisionerFlags=control ? ` AND rolinherit=${control.provisionerFlags.inherit} AND rolcreatedb=${control.provisionerFlags.createdb} AND rolreplication=${control.provisionerFlags.replication} AND rolbypassrls=${control.provisionerFlags.bypassrls} AND NOT rolsuper` : ' AND NOT (rolsuper OR rolcreatedb OR rolreplication OR rolbypassrls)';
  // The migration role may SET ROLE to the function owner only during install.
  // A privileged provisioner must revoke that edge before the routine admits.
  const membershipInvalid = phase => {
    const m=managed;
    const adminEdge=`r.rolname IN ('${ownerRole}','${readerRole}') AND u.rolname='${m.provisionerRole}' AND g.rolname='${m.grantorRole}' AND x.admin_option AND NOT x.inherit_option AND NOT x.set_option`;
    const temporary=`r.rolname='${ownerRole}' AND u.rolname='${m.migrationRole}' AND g.rolname='${m.provisionerRole}' AND NOT x.admin_option AND NOT x.inherit_option AND x.set_option`;
    const rows=`pg_catalog.pg_auth_members x JOIN pg_catalog.pg_roles r ON r.oid=x.roleid JOIN pg_catalog.pg_roles u ON u.oid=x.member JOIN pg_catalog.pg_roles g ON g.oid=x.grantor`;
    const watched=control ? `'${ownerRole}','${readerRole}'` : `'${ownerRole}','${readerRole}','${m.migrationRole}','${m.provisionerRole}'`;
    const controlEdge=control ? `r.rolname='${m.migrationRole}' AND u.rolname='${m.provisionerRole}' AND g.rolname='${control.adminGrantor}' AND x.admin_option AND NOT x.inherit_option AND NOT x.set_option` : '';
    const inheritEdge=control?.inheritGrantor ? `r.rolname='${m.migrationRole}' AND u.rolname='${m.provisionerRole}' AND g.rolname='${control.inheritGrantor}' AND NOT x.admin_option AND x.inherit_option AND NOT x.set_option` : '';
    const controlGuard=control ? `(SELECT count(*) FROM ${rows} WHERE ${controlEdge})<>1 OR ${inheritEdge ? `(SELECT count(*) FROM ${rows} WHERE ${inheritEdge})<>1 OR ` : ''}EXISTS (SELECT 1 FROM ${rows} WHERE r.rolname='${m.migrationRole}' AND u.rolname='${m.provisionerRole}' AND NOT (${controlEdge})${inheritEdge ? ` AND NOT (${inheritEdge})` : ''}) OR` : '';
    return `${controlGuard} (SELECT count(*) FROM ${rows} WHERE ${adminEdge})<>2 OR
      (SELECT count(*) FROM ${rows} WHERE ${temporary})<>${phase==='install' ? 1 : 0} OR
      EXISTS (SELECT 1 FROM ${rows} WHERE (r.rolname IN (${watched}) OR u.rolname IN (${watched})) AND NOT (${adminEdge})${phase==='install' ? ` AND NOT (${temporary})` : ''})`;
  };
  const managedRoleGuard = managed ? `IF pg_catalog.current_setting('server_version_num')::integer < 180000 OR session_user <> '${managed.migrationRole}' OR current_user <> session_user OR
    NOT EXISTS (SELECT 1 FROM pg_catalog.pg_database d JOIN pg_catalog.pg_roles r ON r.oid=d.datdba WHERE d.datname=current_database() AND r.rolname='${managed.databaseOwner}') OR
    NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='${managed.migrationRole}' AND rolcanlogin AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)${migrationFlags}) OR
    NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='${managed.provisionerRole}' AND rolcanlogin AND rolcreaterole${provisionerFlags}) OR
    ${membershipInvalid('install')} THEN RAISE EXCEPTION 'managed roles are not isolated'; END IF;` : '';
  const managedRuntimeGuard = managed ? `IF
    NOT EXISTS (SELECT 1 FROM pg_catalog.pg_database d JOIN pg_catalog.pg_roles r ON r.oid=d.datdba WHERE d.datname=current_database() AND r.rolname='${managed.databaseOwner}') OR
    NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='${ownerRole}' AND NOT (rolcanlogin OR rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)) OR
    NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='${readerRole}' AND rolcanlogin AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)) OR
    NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='${managed.migrationRole}' AND rolcanlogin AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)${migrationFlags}) OR
    NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='${managed.provisionerRole}' AND rolcanlogin AND rolcreaterole${provisionerFlags}) OR
    ${membershipInvalid('runtime')} THEN RETURN QUERY SELECT 'fallback'::text,NULL::timestamptz; RETURN; END IF;` : '';
  if (prebinding && (!managed || requiredAal!=='highest_available')) throw Error('Prebinding requires managed PostgreSQL 18 and highest_available');
  const routine=requiredAal==='highest_available' ? 'read_session_highest_available' : 'read_session';
  const credentialTables=requiredAal==='highest_available' ? ", 'public.identity_credential_identifiers'" : '';
  const credentialGrants=requiredAal==='highest_available' ? `GRANT SELECT (id,config) ON public.identity_credentials TO ${ownerRole};
GRANT SELECT (identity_credential_id,nid,identifier) ON public.identity_credential_identifiers TO ${ownerRole};` : '';
  const routineSignature = `n.nspname='mapi_live_session' AND p.proname='${routine}' AND p.prokind='f' AND p.pronargs=3
   AND p.proargtypes[0]='pg_catalog.uuid'::pg_catalog.regtype AND p.proargtypes[1]='pg_catalog.uuid'::pg_catalog.regtype
   AND p.proargtypes[2]='pg_catalog.bytea'::pg_catalog.regtype`;
  const aclGuard = ` IF EXISTS (SELECT 1 FROM pg_catalog.pg_namespace n CROSS JOIN LATERAL pg_catalog.aclexplode(COALESCE(n.nspacl,pg_catalog.acldefault('n',n.nspowner))) a WHERE n.nspname='mapi_live_session' AND (a.grantee NOT IN ((SELECT oid FROM pg_catalog.pg_roles WHERE rolname='${ownerRole}'),(SELECT oid FROM pg_catalog.pg_roles WHERE rolname='${readerRole}')) OR (a.grantee=(SELECT oid FROM pg_catalog.pg_roles WHERE rolname='${readerRole}') AND (a.privilege_type<>'USAGE' OR a.is_grantable)))) THEN RAISE EXCEPTION 'unexpected schema ACL'; END IF;
 IF EXISTS (SELECT 1 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace CROSS JOIN LATERAL pg_catalog.aclexplode(COALESCE(p.proacl,pg_catalog.acldefault('f',p.proowner))) a WHERE ${routineSignature} AND (a.grantee NOT IN ((SELECT oid FROM pg_catalog.pg_roles WHERE rolname='${ownerRole}'),(SELECT oid FROM pg_catalog.pg_roles WHERE rolname='${readerRole}')) OR (a.grantee=(SELECT oid FROM pg_catalog.pg_roles WHERE rolname='${readerRole}') AND (a.privilege_type<>'EXECUTE' OR a.is_grantable)))) THEN RAISE EXCEPTION 'unexpected function ACL'; END IF;`;
  if (prebinding) return `DO $guard$
DECLARE reader_schema_oid pg_catalog.oid; reader_routine_oid pg_catalog.oid;
BEGIN
 IF pg_catalog.current_setting('server_version_num')::integer / 10000 <> 18 THEN RAISE EXCEPTION 'prebinding requires PostgreSQL 18'; END IF;
 IF current_database()<>'${database}' OR NOT pg_catalog.has_database_privilege('${readerRole}',current_database(),'CONNECT') THEN RAISE EXCEPTION 'reader cannot connect to intended database'; END IF;
 ${managedRuntimeGuard.replace("THEN RETURN QUERY SELECT 'fallback'::text,NULL::timestamptz; RETURN; END IF;", "THEN RAISE EXCEPTION 'managed runtime roles are not isolated'; END IF;")}
 IF EXISTS (SELECT 1 FROM pg_catalog.pg_database d WHERE d.datallowconn AND d.datname<>current_database() AND pg_catalog.has_database_privilege('${readerRole}',d.oid,'CONNECT')) THEN RAISE EXCEPTION 'reader can connect to another database'; END IF;
 SELECT n.oid, p.oid INTO reader_schema_oid, reader_routine_oid
 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
 JOIN pg_catalog.pg_roles r ON r.oid=p.proowner AND r.oid=n.nspowner
 WHERE ${routineSignature} AND p.prosecdef AND r.rolname='${ownerRole}';
 IF reader_routine_oid IS NULL OR NOT pg_catalog.has_schema_privilege('${readerRole}',reader_schema_oid,'USAGE') OR NOT pg_catalog.has_function_privilege('${readerRole}',reader_routine_oid,'EXECUTE') THEN RAISE EXCEPTION 'reader cannot execute intended routine'; END IF;
 ${aclGuard}
 IF EXISTS (SELECT 1 FROM pg_catalog.unnest(ARRAY['public.sessions','public.identities','public.mapi_identity_owner','public.mapi_identity_binding','public.mapi_identity_database','public.identity_credentials','public.identity_credential_types','public.identity_credential_identifiers']) AS t(name) WHERE pg_catalog.has_table_privilege('${readerRole}',t.name,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') OR pg_catalog.has_any_column_privilege('${readerRole}',t.name,'SELECT,INSERT,UPDATE,REFERENCES')) THEN RAISE EXCEPTION 'reader has direct table access'; END IF;
END $guard$;`;
  return `BEGIN;
SET LOCAL lock_timeout='500ms'; SET LOCAL statement_timeout='5000ms';
DO $guard$ BEGIN
 IF current_database()<>'${database}' THEN RAISE EXCEPTION 'wrong database'; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='${ownerRole}' AND NOT (rolcanlogin OR rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)) OR
    NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='${readerRole}' AND rolcanlogin AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)) OR
    ${managed ? 'FALSE' : `EXISTS (SELECT 1 FROM pg_auth_members m JOIN pg_roles r ON r.oid IN (m.member,m.roleid) WHERE r.rolname IN ('${ownerRole}','${readerRole}'))`} THEN RAISE EXCEPTION 'roles are not isolated'; END IF;
 ${managedRoleGuard}
 IF EXISTS (SELECT 1 FROM pg_catalog.unnest(ARRAY['public.sessions','public.identities','public.mapi_identity_owner','public.mapi_identity_binding','public.mapi_identity_database','public.identity_credentials','public.identity_credential_types'${credentialTables}]) AS t(name) WHERE pg_catalog.has_table_privilege('${readerRole}',t.name,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') OR (CASE WHEN pg_catalog.current_setting('server_version_num')::integer>=170000 THEN pg_catalog.has_table_privilege('${readerRole}',t.name,'MAINTAIN') ELSE false END) OR pg_catalog.has_any_column_privilege('${readerRole}',t.name,'SELECT,INSERT,UPDATE,REFERENCES')) THEN RAISE EXCEPTION 'reader has direct table access'; END IF;
 ${managed ? `IF EXISTS (SELECT 1 FROM pg_catalog.unnest(ARRAY['public.sessions','public.identities','public.mapi_identity_owner','public.mapi_identity_binding','public.mapi_identity_database','public.identity_credentials','public.identity_credential_types'${credentialTables}]) AS t(name) WHERE pg_catalog.has_table_privilege('${ownerRole}',t.name,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') OR pg_catalog.has_any_column_privilege('${ownerRole}',t.name,'SELECT,INSERT,UPDATE,REFERENCES')) THEN RAISE EXCEPTION 'owner has pre-existing table access'; END IF;` : ''}
 IF pg_catalog.to_regprocedure('pg_catalog.sha256(bytea)') IS NULL OR pg_catalog.to_regprocedure('pg_catalog.pg_input_is_valid(text,text)') IS NULL THEN RAISE EXCEPTION 'required validation unavailable'; END IF;
END $guard$;
CREATE SCHEMA mapi_live_session AUTHORIZATION ${ownerRole};
GRANT USAGE ON SCHEMA public TO ${ownerRole};
GRANT SELECT (id,nid,identity_id,token,active,expires_at,authentication_methods) ON public.sessions TO ${ownerRole};
GRANT SELECT (id,nid,state,schema_id,available_aal) ON public.identities TO ${ownerRole};
GRANT SELECT (identity_id) ON public.mapi_identity_owner TO ${ownerRole};
GRANT SELECT (project,organization,generation,schema_id,schema_version) ON public.mapi_identity_binding TO ${ownerRole};
GRANT SELECT (organization,singleton) ON public.mapi_identity_database TO ${ownerRole};
GRANT SELECT (identity_id,nid,identity_credential_type_id) ON public.identity_credentials TO ${ownerRole};
GRANT SELECT (id,name) ON public.identity_credential_types TO ${ownerRole};
${credentialGrants}
${managed ? `SET LOCAL ROLE ${ownerRole};` : ''}
REVOKE ALL ON SCHEMA mapi_live_session FROM PUBLIC;
CREATE FUNCTION mapi_live_session.${routine}(p_session uuid,p_identity uuid,p_digest bytea)
RETURNS TABLE(status text, expires_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC' AS $function$
DECLARE checked_at timestamptz := pg_catalog.clock_timestamp();
BEGIN
 ${managedRuntimeGuard}
 RETURN QUERY
 SELECT CASE
   WHEN s.active IS NOT TRUE OR s.expires_at IS NULL OR s.expires_at<=checked_at OR i.state IS DISTINCT FROM 'active' THEN 'unauthenticated'::text
   WHEN '${requiredAal}' NOT IN ('aal1','highest_available') THEN 'fallback'::text
   WHEN i.available_aal IS NOT NULL AND i.available_aal<>'aal1' THEN 'fallback'::text
   WHEN EXISTS (SELECT 1 FROM public.identity_credentials c JOIN public.identity_credential_types t ON t.id=c.identity_credential_type_id WHERE c.identity_id=i.id AND c.nid=i.nid AND t.name<>'password') THEN 'fallback'::text
   WHEN pg_catalog.jsonb_typeof(s.authentication_methods) IS DISTINCT FROM 'array' THEN 'fallback'::text
   WHEN pg_catalog.jsonb_array_length(s.authentication_methods)<>1 THEN 'fallback'::text
   WHEN pg_catalog.jsonb_typeof(s.authentication_methods->0) IS DISTINCT FROM 'object' THEN 'fallback'::text
   WHEN s.authentication_methods->0->>'method' IS DISTINCT FROM 'password' OR s.authentication_methods->0->>'aal' IS DISTINCT FROM 'aal1' THEN 'fallback'::text
   WHEN EXISTS (SELECT 1 FROM pg_catalog.jsonb_object_keys(s.authentication_methods->0) AS k(name) WHERE k.name NOT IN ('method','aal','completed_at','provider','organization')) THEN 'fallback'::text
   WHEN (s.authentication_methods->0 ? 'provider' AND pg_catalog.jsonb_typeof(s.authentication_methods->0->'provider') IS DISTINCT FROM 'string') OR (s.authentication_methods->0 ? 'organization' AND pg_catalog.jsonb_typeof(s.authentication_methods->0->'organization') IS DISTINCT FROM 'string') THEN 'fallback'::text
   WHEN pg_catalog.jsonb_typeof(s.authentication_methods->0->'completed_at') IS DISTINCT FROM 'string' THEN 'fallback'::text
   WHEN (s.authentication_methods->0->>'completed_at') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}([.][0-9]{1,9})?Z$' THEN 'fallback'::text
   WHEN pg_catalog.substring(s.authentication_methods->0->>'completed_at',12,2)::int>23 OR pg_catalog.substring(s.authentication_methods->0->>'completed_at',15,2)::int>59 OR pg_catalog.substring(s.authentication_methods->0->>'completed_at',18,2)::int>59 OR NOT pg_catalog.pg_input_is_valid(s.authentication_methods->0->>'completed_at','timestamp with time zone') THEN 'fallback'::text
   ${requiredAal==='highest_available' ? `WHEN (SELECT count(*) FROM public.identity_credentials c WHERE c.identity_id=i.id AND c.nid=i.nid)<>1 THEN 'fallback'::text
   WHEN NOT EXISTS (SELECT 1 FROM public.identity_credentials c JOIN public.identity_credential_types t ON t.id=c.identity_credential_type_id
     WHERE c.identity_id=i.id AND c.nid=i.nid AND t.name='password' AND pg_catalog.jsonb_typeof(c.config)='object'
     AND pg_catalog.jsonb_typeof(c.config->'hashed_password')='string' AND c.config->>'hashed_password'<>''
     AND (NOT (c.config ? 'use_password_migration_hook') OR c.config->'use_password_migration_hook'='false'::jsonb)
     AND NOT EXISTS (SELECT 1 FROM pg_catalog.jsonb_object_keys(CASE WHEN pg_catalog.jsonb_typeof(c.config)='object' THEN c.config ELSE '{}'::jsonb END) AS k(name) WHERE k.name NOT IN ('hashed_password','use_password_migration_hook'))
     AND EXISTS (SELECT 1 FROM public.identity_credential_identifiers x WHERE x.identity_credential_id=c.id AND x.nid=c.nid AND x.identifier<>'')) THEN 'fallback'::text` : ''}
   ELSE 'active'::text END,
   CASE WHEN s.active IS TRUE AND s.expires_at>checked_at AND i.state='active' THEN s.expires_at ELSE NULL::timestamptz END
 FROM public.sessions s JOIN public.identities i ON i.id=s.identity_id AND i.nid=s.nid
 JOIN public.mapi_identity_owner o ON o.identity_id=i.id
 JOIN public.mapi_identity_binding b ON b.project='${project}' AND b.organization='${organization}' AND b.generation=${generation} AND b.schema_id='${schemaId}' AND b.schema_version=${schemaVersion}
 JOIN public.mapi_identity_database d ON d.singleton=TRUE AND d.organization=b.organization
 WHERE s.id=p_session AND s.identity_id=p_identity AND s.nid='${network}'::uuid AND i.schema_id='${schemaId}'
 AND p_digest IS NOT NULL AND pg_catalog.octet_length(p_digest)=32 AND s.token IS NOT NULL AND s.token<>'' AND pg_catalog.sha256(pg_catalog.convert_to(s.token,'UTF8'))=p_digest;
 IF NOT FOUND THEN RETURN QUERY SELECT 'unauthenticated'::text, NULL::timestamptz; END IF;
END $function$;
ALTER FUNCTION mapi_live_session.${routine}(uuid,uuid,bytea) OWNER TO ${ownerRole};
REVOKE ALL ON FUNCTION mapi_live_session.${routine}(uuid,uuid,bytea) FROM PUBLIC;
GRANT USAGE ON SCHEMA mapi_live_session TO ${readerRole};
GRANT EXECUTE ON FUNCTION mapi_live_session.${routine}(uuid,uuid,bytea) TO ${readerRole};
DO $guard$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_catalog.unnest(ARRAY['public.sessions','public.identities','public.mapi_identity_owner','public.mapi_identity_binding','public.mapi_identity_database','public.identity_credentials','public.identity_credential_types'${credentialTables}]) AS t(name) WHERE pg_catalog.has_table_privilege('${readerRole}',t.name,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') OR (CASE WHEN pg_catalog.current_setting('server_version_num')::integer>=170000 THEN pg_catalog.has_table_privilege('${readerRole}',t.name,'MAINTAIN') ELSE false END) OR pg_catalog.has_any_column_privilege('${readerRole}',t.name,'SELECT,INSERT,UPDATE,REFERENCES')) THEN RAISE EXCEPTION 'reader has direct table access'; END IF;
 ${aclGuard}
END $guard$;
${managed ? 'RESET ROLE;' : ''}
COMMIT;`;
}

export function liveSessionDigestSQL(input={}) { return digestSQL(input); }
// Run on the intended origin after finalizing the managed PostgreSQL 18
// highest_available installation, before binding. This checks effective CONNECT,
// not foreign object ACLs: separately audit those through an administrator or
// verify a dedicated origin inventory, without reading foreign rows.
export function liveSessionPrebindingSQL(input={}) { return digestSQL(input,true); }
