const encoder = new TextEncoder();

export async function machineStorageEvidence(sql, bootId, observations = {}) {
  const changes = sql.exec('SELECT total_changes() AS count').one().count;
  const schema = sql.exec('SELECT type, name, tbl_name, sql FROM sqlite_schema ORDER BY type, name').toArray();
  const hash = await crypto.subtle.digest('SHA-256', encoder.encode(JSON.stringify(schema)));
  return { bootId, changes, schemaDigest: new Uint8Array(hash).toHex(), ...observations };
}
