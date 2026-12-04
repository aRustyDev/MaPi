-- Existing databases: run this file with the migration role outside a transaction.
-- CONCURRENTLY avoids blocking ordinary writes; a failed concurrent build may
-- leave an invalid index that must be dropped concurrently before retrying.
CREATE INDEX CONCURRENTLY IF NOT EXISTS mapi_hydra_identity_session_lookup_idx
  ON mapi_hydra_identity (project_id, user_id, issuer, session_id COLLATE "C");

-- IF NOT EXISTS alone also accepts an invalid or unrelated same-named index.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_index i JOIN pg_class idx ON idx.oid = i.indexrelid
    WHERE i.indrelid = 'mapi_hydra_identity'::regclass
      AND idx.relname = 'mapi_hydra_identity_session_lookup_idx'
      AND i.indisvalid AND i.indisready
      AND NOT i.indisunique AND i.indpred IS NULL AND i.indexprs IS NULL
      AND pg_get_indexdef(i.indexrelid, 1, true) = 'project_id'
      AND pg_get_indexdef(i.indexrelid, 2, true) = 'user_id'
      AND pg_get_indexdef(i.indexrelid, 3, true) = 'issuer'
      AND pg_get_indexdef(i.indexrelid, 4, true) = 'session_id'
      AND i.indnkeyatts = 4 AND i.indnatts = 4
      AND i.indcollation[3] = '"C"'::regcollation
      AND pg_get_indexdef(i.indexrelid) LIKE '% USING btree (project_id, user_id, issuer, session_id COLLATE "C")'
  ) THEN
    RAISE EXCEPTION 'Hydra history index is invalid or does not match the required definition';
  END IF;
END $$;
