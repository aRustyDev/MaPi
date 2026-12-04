// Installation SQL for an isolated candidate. Never install implicitly.
const ident=/^[a-z_][a-z0-9_]{0,62}$/;
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const value=/^[A-Za-z0-9_.:-]{1,200}$/;
export function liveSessionDigestSQL({database,ownerRole,readerRole,network,project,organization,schemaId,generation,schemaVersion,requiredAal}={}) {
  if(!ident.test(database||'') || !ident.test(ownerRole||'') || !ident.test(readerRole||'') || ownerRole===readerRole ||
     !uuid.test(network||'') || ![project,organization,schemaId,requiredAal].every(x=>typeof x==='string' && value.test(x)) ||
     !Number.isSafeInteger(generation) || generation<1 || !Number.isSafeInteger(schemaVersion) || schemaVersion<1)throw Error('Invalid live-session installation scope');
  return `BEGIN;
SET LOCAL lock_timeout='500ms'; SET LOCAL statement_timeout='5000ms';
DO $guard$ BEGIN
 IF current_database()<>'${database}' THEN RAISE EXCEPTION 'wrong database'; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='${ownerRole}' AND NOT (rolcanlogin OR rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)) OR
    NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='${readerRole}' AND rolcanlogin AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)) OR
    EXISTS (SELECT 1 FROM pg_auth_members m JOIN pg_roles r ON r.oid IN (m.member,m.roleid) WHERE r.rolname IN ('${ownerRole}','${readerRole}')) THEN RAISE EXCEPTION 'roles are not isolated'; END IF;
 IF EXISTS (SELECT 1 FROM pg_catalog.unnest(ARRAY['public.sessions','public.identities','public.mapi_identity_owner','public.mapi_identity_binding','public.mapi_identity_database','public.identity_credentials','public.identity_credential_types']) AS t(name) WHERE pg_catalog.has_table_privilege('${readerRole}',t.name,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') OR (CASE WHEN pg_catalog.current_setting('server_version_num')::integer>=170000 THEN pg_catalog.has_table_privilege('${readerRole}',t.name,'MAINTAIN') ELSE false END) OR pg_catalog.has_any_column_privilege('${readerRole}',t.name,'SELECT,INSERT,UPDATE,REFERENCES')) THEN RAISE EXCEPTION 'reader has direct table access'; END IF;
 IF pg_catalog.to_regprocedure('pg_catalog.sha256(bytea)') IS NULL THEN RAISE EXCEPTION 'sha256 unavailable'; END IF;
END $guard$;
CREATE SCHEMA mapi_live_session AUTHORIZATION ${ownerRole};
REVOKE ALL ON SCHEMA mapi_live_session FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO ${ownerRole};
GRANT SELECT (id,nid,identity_id,token,active,expires_at,authentication_methods) ON public.sessions TO ${ownerRole};
GRANT SELECT (id,nid,state,schema_id,available_aal) ON public.identities TO ${ownerRole};
GRANT SELECT (identity_id) ON public.mapi_identity_owner TO ${ownerRole};
GRANT SELECT (project,organization,generation,schema_id,schema_version) ON public.mapi_identity_binding TO ${ownerRole};
GRANT SELECT (organization,singleton) ON public.mapi_identity_database TO ${ownerRole};
GRANT SELECT (identity_id,nid,identity_credential_type_id) ON public.identity_credentials TO ${ownerRole};
GRANT SELECT (id,name) ON public.identity_credential_types TO ${ownerRole};
CREATE FUNCTION mapi_live_session.read_session(p_session uuid,p_identity uuid,p_digest bytea)
RETURNS TABLE(status text, expires_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $function$
DECLARE checked_at timestamptz := pg_catalog.clock_timestamp();
BEGIN
 RETURN QUERY
 SELECT CASE
   WHEN s.active IS NOT TRUE OR s.expires_at IS NULL OR s.expires_at<=checked_at OR i.state IS DISTINCT FROM 'active' THEN 'unauthenticated'::text
   WHEN '${requiredAal}'<>'aal1' THEN 'fallback'::text
   WHEN i.available_aal IS NOT NULL AND i.available_aal<>'aal1' THEN 'fallback'::text
   WHEN EXISTS (SELECT 1 FROM public.identity_credentials c JOIN public.identity_credential_types t ON t.id=c.identity_credential_type_id WHERE c.identity_id=i.id AND c.nid=i.nid AND t.name<>'password') THEN 'fallback'::text
   WHEN pg_catalog.jsonb_typeof(s.authentication_methods) IS DISTINCT FROM 'array' THEN 'fallback'::text
   WHEN pg_catalog.jsonb_array_length(s.authentication_methods)<>1 OR s.authentication_methods->0->>'method' IS DISTINCT FROM 'password' OR s.authentication_methods->0->>'aal' IS DISTINCT FROM 'aal1' THEN 'fallback'::text
   ELSE 'active'::text END,
   CASE WHEN s.active IS TRUE AND s.expires_at>checked_at AND i.state='active' THEN s.expires_at ELSE NULL::timestamptz END
 FROM public.sessions s JOIN public.identities i ON i.id=s.identity_id AND i.nid=s.nid
 JOIN public.mapi_identity_owner o ON o.identity_id=i.id
 JOIN public.mapi_identity_binding b ON b.project='${project}' AND b.organization='${organization}' AND b.generation=${generation} AND b.schema_id='${schemaId}' AND b.schema_version=${schemaVersion}
 JOIN public.mapi_identity_database d ON d.singleton=TRUE AND d.organization=b.organization
 WHERE s.id=p_session AND s.identity_id=p_identity AND s.nid='${network}'::uuid AND i.schema_id='${schemaId}'
 AND p_digest IS NOT NULL AND pg_catalog.octet_length(p_digest)=32 AND s.token IS NOT NULL AND pg_catalog.sha256(pg_catalog.convert_to(s.token,'UTF8'))=p_digest;
 IF NOT FOUND THEN RETURN QUERY SELECT 'unauthenticated'::text, NULL::timestamptz; END IF;
END $function$;
ALTER FUNCTION mapi_live_session.read_session(uuid,uuid,bytea) OWNER TO ${ownerRole};
REVOKE ALL ON FUNCTION mapi_live_session.read_session(uuid,uuid,bytea) FROM PUBLIC;
GRANT USAGE ON SCHEMA mapi_live_session TO ${readerRole};
GRANT EXECUTE ON FUNCTION mapi_live_session.read_session(uuid,uuid,bytea) TO ${readerRole};
DO $guard$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_catalog.unnest(ARRAY['public.sessions','public.identities','public.mapi_identity_owner','public.mapi_identity_binding','public.mapi_identity_database','public.identity_credentials','public.identity_credential_types']) AS t(name) WHERE pg_catalog.has_table_privilege('${readerRole}',t.name,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') OR (CASE WHEN pg_catalog.current_setting('server_version_num')::integer>=170000 THEN pg_catalog.has_table_privilege('${readerRole}',t.name,'MAINTAIN') ELSE false END) OR pg_catalog.has_any_column_privilege('${readerRole}',t.name,'SELECT,INSERT,UPDATE,REFERENCES')) THEN RAISE EXCEPTION 'reader has direct table access'; END IF;
 IF EXISTS (SELECT 1 FROM pg_catalog.pg_namespace n CROSS JOIN LATERAL pg_catalog.aclexplode(COALESCE(n.nspacl,pg_catalog.acldefault('n',n.nspowner))) a WHERE n.nspname='mapi_live_session' AND (a.grantee NOT IN ((SELECT oid FROM pg_catalog.pg_roles WHERE rolname='${ownerRole}'),(SELECT oid FROM pg_catalog.pg_roles WHERE rolname='${readerRole}')) OR (a.grantee=(SELECT oid FROM pg_catalog.pg_roles WHERE rolname='${readerRole}') AND (a.privilege_type<>'USAGE' OR a.is_grantable)))) THEN RAISE EXCEPTION 'unexpected schema ACL'; END IF;
 IF EXISTS (SELECT 1 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace CROSS JOIN LATERAL pg_catalog.aclexplode(COALESCE(p.proacl,pg_catalog.acldefault('f',p.proowner))) a WHERE n.nspname='mapi_live_session' AND p.oid='mapi_live_session.read_session(uuid,uuid,bytea)'::regprocedure AND (a.grantee NOT IN ((SELECT oid FROM pg_catalog.pg_roles WHERE rolname='${ownerRole}'),(SELECT oid FROM pg_catalog.pg_roles WHERE rolname='${readerRole}')) OR (a.grantee=(SELECT oid FROM pg_catalog.pg_roles WHERE rolname='${readerRole}') AND (a.privilege_type<>'EXECUTE' OR a.is_grantable)))) THEN RAISE EXCEPTION 'unexpected function ACL'; END IF;
END $guard$;
COMMIT;`;
}
