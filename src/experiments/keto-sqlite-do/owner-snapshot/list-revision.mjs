// Install before evaluating any split-owner request. Every
// change in native authority, visibility or user-ref input advances one
// database-local generation in the same SQLite transaction as the change.
import { assertOwnerFence } from '../../../../worker/owner-fence.js';
import { adminListSchema } from '../../../../worker/admin-list-schema.js';
import { toHex } from './hex.mjs';
import { projectSnapshot } from './projection.mjs';

const [revisionTable, ...triggers] = adminListSchema;

export function installListRevision(storage, route, policyDigest) {
  if (!/^[0-9a-f]{64}$/.test(policyDigest)) throw Error('admin policy digest unavailable');
  return storage.transactionSync(() => {
    assertOwnerFence(storage, route);
    const sql = storage.sql;
    let table = sql.exec("SELECT sql FROM sqlite_schema WHERE type='table' AND name='mapi_admin_list_revision'").toArray();
    const existing = sql.exec(`SELECT name, tbl_name,
      CASE WHEN length(CAST(sql AS BLOB)) <= 1024 THEN sql END AS sql
      FROM sqlite_schema WHERE type='trigger' AND name GLOB 'mapi_admin_revision_*' LIMIT ?`, triggers.length + 1).toArray();
    if (table.length === 0) {
      if (existing.length) throw Error('orphaned admin revision triggers');
      sql.exec(revisionTable.sql);
      const cursorKey = crypto.getRandomValues(new Uint8Array(32));
      sql.exec('INSERT INTO mapi_admin_list_revision VALUES (1, 0, ?, ?)', toHex(cursorKey), policyDigest);
      for (const trigger of triggers) sql.exec(trigger.sql);
      table = [revisionTable];
    } else {
      if (existing.length !== triggers.length) throw Error('admin revision triggers unavailable');
      const actual = new Map(existing.map(row => [row.name, row]));
      if (triggers.some(({ name, tbl_name, sql }) => actual.get(name)?.sql !== sql || actual.get(name).tbl_name !== tbl_name)) throw Error('admin revision trigger changed');
    }
    if (table.length !== 1 || table[0].sql !== revisionTable.sql) throw Error('admin revision schema changed');
    const current = readListState({ prepare: statement => ({ all: () => sql.exec(statement).toArray() }) });
    if (current.policy_digest !== policyDigest) {
      sql.exec('UPDATE mapi_admin_list_revision SET revision = revision + 1, policy_digest = ? WHERE singleton = 1', policyDigest);
    }
    return table[0] === revisionTable || current.policy_digest !== policyDigest;
  });
}

export function snapshotWithRevision(db, route, principal, { preflight = false } = {}) {
  // A new owner authenticates once before installing the revision triggers.
  // Only this preliminary capture may see an uninitialized revision.
  if (preflight && !db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='mapi_admin_list_revision'").all().length) {
    return null;
  }
  const state = readListState(db);
  const epochs = db.prepare(`SELECT CASE WHEN typeof(epoch) = 'text' AND length(CAST(epoch AS BLOB)) BETWEEN 1 AND 128
    THEN epoch END AS epoch FROM mapi_recovery_epoch LIMIT 2`).all();
  if (epochs.length !== 1 || typeof epochs[0].epoch !== 'string' || !epochs[0].epoch) throw Error('admin dataset epoch unavailable');
  const revision = { adminRevision: state.revision, policyDigest: state.policy_digest, datasetEpoch: epochs[0].epoch };
  return projectSnapshot(db, route, principal, { revision });
}

export function readListState(db) {
  const rows = db.prepare(`SELECT CAST(revision AS TEXT) AS revision,
    CASE WHEN typeof(cursor_key) = 'text' AND length(CAST(cursor_key AS BLOB)) = 64 THEN cursor_key END AS cursor_key,
    CASE WHEN typeof(policy_digest) = 'text' AND length(CAST(policy_digest AS BLOB)) = 64 THEN policy_digest END AS policy_digest
    FROM mapi_admin_list_revision WHERE typeof(revision)='integer' AND revision>=0 AND singleton=1`).all();
  if (rows.length !== 1 || !/^(0|[1-9][0-9]*)$/.test(rows[0].revision) || !/^[0-9a-f]{64}$/.test(rows[0].cursor_key) ||
      !/^[0-9a-f]{64}$/.test(rows[0].policy_digest)) {
    throw Error('admin revision unavailable');
  }
  return rows[0];
}
