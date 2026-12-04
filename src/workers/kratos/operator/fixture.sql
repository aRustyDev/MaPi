CREATE TABLE mapi_identity_database (singleton BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK(singleton), organization TEXT NOT NULL UNIQUE);
CREATE TABLE mapi_identity_binding (project TEXT PRIMARY KEY, organization TEXT NOT NULL REFERENCES mapi_identity_database(organization), generation BIGINT NOT NULL, schema_id TEXT NOT NULL, schema_version BIGINT NOT NULL);
CREATE TABLE mapi_identity_owner (external_id TEXT PRIMARY KEY, identity_id UUID NOT NULL UNIQUE REFERENCES identities(id));
INSERT INTO mapi_identity_database VALUES (true,'org-a');
INSERT INTO mapi_identity_binding VALUES ('project-a','org-a',1,'default',1), ('project-unicode','org-a',1,'default',1), ('project-stale-schema','org-a',1,'default',1);
INSERT INTO identities(id,schema_id,traits,created_at,updated_at,state) VALUES
('10000000-0000-0000-0000-000000000001','default','{"secret":"synthetic-private"}','2026-01-01 00:00:00.123456','2026-01-01','active'),
('10000000-0000-0000-0000-000000000002','default','{"secret":"synthetic-private"}','2026-01-01 00:00:00.123456','2026-01-01','active'),
('10000000-0000-0000-0000-000000000003','default','{"secret":"synthetic-private"}','2026-01-02','2026-01-02','active'),
('10000000-0000-0000-0000-000000000004','default','{"secret":"foreign"}','2026-01-03','2026-01-03','active'),
('10000000-0000-0000-0000-000000000005','other','{"secret":"other-schema"}','2026-01-01','2026-01-01','active');
INSERT INTO mapi_identity_owner SELECT id::text,id FROM identities WHERE id <> '10000000-0000-0000-0000-000000000004';

CREATE ROLE mapi_operator LOGIN PASSWORD 'synthetic-reader';
GRANT CONNECT ON DATABASE postgres TO mapi_operator;
GRANT USAGE ON SCHEMA public TO mapi_operator;
GRANT SELECT (id,state,schema_id,created_at,updated_at) ON identities TO mapi_operator;
GRANT SELECT (identity_id) ON mapi_identity_owner TO mapi_operator;
GRANT SELECT (project,organization,generation,schema_id,schema_version) ON mapi_identity_binding TO mapi_operator;
GRANT SELECT (organization) ON mapi_identity_database TO mapi_operator;
GRANT UPDATE (generation) ON mapi_identity_binding TO mapi_operator;
GRANT UPDATE (organization) ON mapi_identity_database TO mapi_operator;
