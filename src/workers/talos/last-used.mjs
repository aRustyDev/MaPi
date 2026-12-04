export function prepareLastUsed(sql) {
  sql.exec(`CREATE TABLE IF NOT EXISTS mapi_pending_last_used (
    project TEXT NOT NULL,
    key_id TEXT NOT NULL,
    generation TEXT NOT NULL,
    observed_at TEXT NOT NULL,
    PRIMARY KEY (project, key_id)
  )`);
}

export function queueLastUsed(sql, project, keyId, observedAt) {
  // Debounce successful verification and cap pending rows independently of key count.
  sql.exec(`INSERT OR IGNORE INTO mapi_pending_last_used
    SELECT ?, key_id, updated_at, ? FROM issued_api_keys
    WHERE key_id = ? AND status = 1
      AND (expires_at IS NULL OR julianday(expires_at) > julianday(?))
      AND (last_used_at IS NULL OR julianday(last_used_at) < julianday(?, '-1 day'))
      AND (SELECT count(*) FROM mapi_pending_last_used) < 128`,
  project, observedAt, keyId, observedAt, observedAt);
  return sql.exec('SELECT 1 FROM mapi_pending_last_used WHERE project = ? LIMIT 1', project).toArray().length > 0;
}

export function flushLastUsed(storage, project) {
  storage.transactionSync(() => {
    storage.sql.exec(`UPDATE issued_api_keys AS issued
      SET last_used_at = usage.observed_at
      FROM mapi_pending_last_used AS usage
      WHERE usage.project = ? AND issued.key_id = usage.key_id
        AND issued.updated_at = usage.generation AND issued.status = 1
        AND (issued.expires_at IS NULL OR julianday(issued.expires_at) > julianday('now'))
        AND (issued.last_used_at IS NULL OR julianday(issued.last_used_at) < julianday(usage.observed_at))`, project);
    storage.sql.exec('DELETE FROM mapi_pending_last_used WHERE project = ?', project);
  });
}
