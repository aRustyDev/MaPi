import { DurableObject } from "cloudflare:workers";
import { beginRegistryMove, initializeMoveRegistry, validRelocationDigest } from "./registry-move.js";
import { initializeHistoryCheckpoint, readHistoryCheckpoint, advanceHistoryCheckpoint } from "./registry-history.js";
import { assertRecoveryEnvelope, readAnchoredRecoveryScopes, recoveryPageDigest, validRecoveryStamp, validateRecoveryScope, validateRecoveryScopePage } from "./recovery-scopes.js";
import { recoveryEpochConfiguration } from "./recovery-epochs.js";
import { recoveryInventoryAuthorityDigest, verifyRecoveryRelyingParties } from "./recovery-rp-evidence.js";
import { isRelocationRealTag, RELOCATION_CHUNK_VERSION, RELOCATION_RECONCILIATION_VERSION } from "./relocation-values.js";
import { authorizeSchemaMigration } from "./schema-migration.js";
import { readPriorRecoveryLineage, priorRecoveryLineageDigest } from "./recovery-prior-lineage.js";

// Control rows can survive restores and corruption. Bound every text value
// before it crosses the SQLite-to-JavaScript boundary.
function recoverySecurity(sql, projectId) {
  return sql.exec(`SELECT
    CASE WHEN typeof(recovery_id)='text' AND length(CAST(recovery_id AS BLOB))<=128 THEN recovery_id END AS recovery_id,
    CASE WHEN typeof(epoch)='text' AND length(CAST(epoch AS BLOB))<=128 THEN epoch END AS epoch,
    CASE WHEN typeof(object_id)='text' AND length(CAST(object_id AS BLOB))<=64 THEN object_id END AS object_id,
    CASE WHEN typeof(generation)='integer' THEN generation ELSE -1 END AS generation,
    CASE WHEN typeof(closed_at)='integer' THEN closed_at ELSE -1 END AS closed_at
    FROM mapi_recovery_security_context WHERE project_id=?`,projectId).toArray()[0];
}
function recoveryRPEvidence(sql, projectId) {
  return sql.exec(`SELECT
    CASE WHEN typeof(recovery_id)='text' AND length(CAST(recovery_id AS BLOB))<=128 THEN recovery_id END AS recovery_id,
    CASE WHEN typeof(epoch)='text' AND length(CAST(epoch AS BLOB))<=128 THEN epoch END AS epoch,
    CASE WHEN typeof(object_id)='text' AND length(CAST(object_id AS BLOB))<=64 THEN object_id END AS object_id,
    CASE WHEN typeof(generation)='integer' THEN generation ELSE -1 END AS generation,
    CASE WHEN typeof(inventory_digest)='text' AND length(CAST(inventory_digest AS BLOB))<=64 THEN inventory_digest END AS inventory_digest,
    CASE WHEN typeof(authority_digest)='text' AND length(CAST(authority_digest AS BLOB))<=64 THEN authority_digest END AS authority_digest,
    CASE WHEN typeof(backup_digest)='text' AND length(CAST(backup_digest AS BLOB))<=64 THEN backup_digest END AS backup_digest,
    CASE WHEN typeof(consumer_count)='integer' THEN consumer_count ELSE -1 END AS consumer_count,
    CASE WHEN typeof(valid_until)='integer' THEN valid_until ELSE -1 END AS valid_until,
    CASE WHEN typeof(verified_at)='integer' THEN verified_at ELSE -1 END AS verified_at
    FROM mapi_recovery_rp_evidence WHERE project_id=?`,projectId).toArray()[0];
}
function recoveryBackup(sql, projectId) {
  return sql.exec(`SELECT
    CASE WHEN typeof(recovery_id)='text' AND length(CAST(recovery_id AS BLOB))<=128 THEN recovery_id END AS recovery_id,
    CASE WHEN typeof(epoch)='text' AND length(CAST(epoch AS BLOB))<=128 THEN epoch END AS epoch,
    CASE WHEN typeof(object_id)='text' AND length(CAST(object_id AS BLOB))<=64 THEN object_id END AS object_id,
    CASE WHEN typeof(generation)='integer' THEN generation ELSE -1 END AS generation,
    CASE WHEN typeof(backup_digest)='text' AND length(CAST(backup_digest AS BLOB))<=64 THEN backup_digest END AS backup_digest
    FROM mapi_recovery_backup_context WHERE project_id=?`,projectId).toArray()[0];
}
function recoveryRestoreJournal(sql, projectId) {
  return sql.exec(`SELECT
    CASE WHEN typeof(recovery_id)='text' AND length(CAST(recovery_id AS BLOB))<=128 THEN recovery_id END AS recovery_id,
    CASE WHEN typeof(epoch)='text' AND length(CAST(epoch AS BLOB))<=128 THEN epoch END AS epoch,
    CASE WHEN typeof(object_id)='text' AND length(CAST(object_id AS BLOB))<=64 THEN object_id END AS object_id,
    CASE WHEN typeof(generation)='integer' THEN generation ELSE -1 END AS generation,
    CASE WHEN typeof(backup_digest)='text' AND length(CAST(backup_digest AS BLOB))<=64 THEN backup_digest END AS backup_digest,
    CASE WHEN typeof(bookmark_digest)='text' AND length(CAST(bookmark_digest AS BLOB))<=64 THEN bookmark_digest END AS bookmark_digest,
    CASE WHEN typeof(undo_digest)='text' AND length(CAST(undo_digest AS BLOB))<=64 THEN undo_digest END AS undo_digest,
    CASE WHEN typeof(verification_digest)='text' AND length(CAST(verification_digest AS BLOB))<=64 THEN verification_digest END AS verification_digest,
    CASE WHEN typeof(phase)='text' AND length(CAST(phase AS BLOB))<=16 THEN phase END AS phase
    FROM mapi_recovery_restore_journal WHERE project_id=?`,projectId).toArray()[0];
}
function recoveryCredentialEvidence(sql, recoveryId) {
  return sql.exec(`SELECT
    CASE WHEN typeof(project_id)='text' AND length(CAST(project_id AS BLOB))<=128 THEN project_id END AS project_id,
    CASE WHEN typeof(epoch)='text' AND length(CAST(epoch AS BLOB))<=128 THEN epoch END AS epoch,
    CASE WHEN typeof(object_id)='text' AND length(CAST(object_id AS BLOB))<=64 THEN object_id END AS object_id,
    CASE WHEN typeof(generation)='integer' THEN generation ELSE -1 END AS generation,
    CASE WHEN typeof(backup_digest)='text' AND length(CAST(backup_digest AS BLOB))<=64 THEN backup_digest END AS backup_digest,
    CASE WHEN typeof(restore_digest)='text' AND length(CAST(restore_digest AS BLOB))<=64 THEN restore_digest END AS restore_digest,
    CASE WHEN typeof(scope_digest)='text' AND length(CAST(scope_digest AS BLOB))<=64 THEN scope_digest END AS scope_digest,
    CASE WHEN typeof(inventory_digest)='text' AND length(CAST(inventory_digest AS BLOB))<=64 THEN inventory_digest END AS inventory_digest,
    CASE WHEN typeof(evidence_digest)='text' AND length(CAST(evidence_digest AS BLOB))<=64 THEN evidence_digest END AS evidence_digest
    FROM mapi_recovery_credential_evidence WHERE recovery_id=?`,recoveryId).toArray()[0];
}
function recoveryReopenIntent(sql, projectId) {
  return sql.exec(`SELECT
    CASE WHEN typeof(recovery_id)='text' AND length(CAST(recovery_id AS BLOB))<=128 THEN recovery_id END AS recovery_id,
    CASE WHEN typeof(epoch)='text' AND length(CAST(epoch AS BLOB))<=128 THEN epoch END AS epoch,
    CASE WHEN typeof(object_id)='text' AND length(CAST(object_id AS BLOB))<=64 THEN object_id END AS object_id,
    CASE WHEN typeof(generation)='integer' THEN generation ELSE -1 END AS generation,
    CASE WHEN typeof(backup_digest)='text' AND length(CAST(backup_digest AS BLOB))<=64 THEN backup_digest END AS backup_digest,
    CASE WHEN typeof(rp_digest)='text' AND length(CAST(rp_digest AS BLOB))<=64 THEN rp_digest END AS rp_digest,
    CASE WHEN typeof(credential_digest)='text' AND length(CAST(credential_digest AS BLOB))<=64 THEN credential_digest END AS credential_digest
    FROM mapi_recovery_reopen_intent WHERE project_id=?`,projectId).toArray()[0];
}

function authorizeRelocation(env, secret) {
  if (env.MAPI_RELOCATION_ENABLED !== "1" || !env.MAPI_RELOCATION_CONTROL_TOKEN ||
      typeof secret !== "string" || secret.length !== env.MAPI_RELOCATION_CONTROL_TOKEN.length) throw new Error("Relocation control denied");
  let difference = 0;
  for (let index = 0; index < secret.length; index++) difference |= secret.charCodeAt(index) ^ env.MAPI_RELOCATION_CONTROL_TOKEN.charCodeAt(index);
  if (difference) throw new Error("Relocation control denied");
}

// Bound new durable identifiers before an intent is written or a source is
// frozen. Existing intents retain their original ID for interruption recovery.
export function validNewRelocationMoveId(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 128) return false;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      if (++i >= value.length) return false;
      const low = value.charCodeAt(i);
      if (low < 0xdc00 || low > 0xdfff) return false;
    } else if (code >= 0xdc00 && code <= 0xdfff) return false;
  }
  return new TextEncoder().encode(value).byteLength <= 128;
}

function currentReconciliation(sql, projectId, moveId) {
  const row = sql.exec('SELECT * FROM mapi_move_reconciliation WHERE project_id = ?', projectId).toArray()[0];
  if (!row || row.move_id !== moveId || row.journal_version !== RELOCATION_RECONCILIATION_VERSION || row.cursor !== null) return false;
  let tables;
  try { tables = JSON.parse(row.tables); } catch { return false; }
  return Array.isArray(tables) && tables.length > 0 && row.table_index === tables.length && !!sql.exec('SELECT 1 FROM mapi_move_journals WHERE move_id = ? AND project_id = ? AND complete = 1', moveId, projectId).toArray().length;
}

function validateRecoveryScopeCheckpoint(row, projectId, recoveryId, sql) {
  if (!row || row.project_id !== projectId || row.recovery_id !== recoveryId ||
      !Number.isSafeInteger(row.row_count) || row.row_count < 0 || ![0, 1].includes(row.done)) throw new Error('Invalid recovery scope checkpoint');
  if (row.row_count === 0) {
    if (row.cursor !== null || row.digest !== '' || row.done !== 0) throw new Error('Invalid recovery scope checkpoint');
  } else {
    if (typeof row.digest !== 'string' || !/^[0-9a-f]{64}$/.test(row.digest) || typeof row.cursor !== 'string') throw new Error('Invalid recovery scope checkpoint');
    validateRecoveryScope(row.cursor, projectId, sql);
  }
  return row;
}

// Matching responses are not sufficient: both owners could return the same
// malformed page, which must never advance the durable evidence journal.
function validBase64(value) {
  const length = value.length;
  if (length % 4 !== 0) return false;
  const padding = length && value.charCodeAt(length - 1) === 61
    ? (value.charCodeAt(length - 2) === 61 ? 2 : 1) : 0;
  const end = length - padding;
  let last = 0;
  for (let index = 0; index < end; index++) {
    const code = value.charCodeAt(index);
    const digit = code >= 65 && code <= 90 ? code - 65
      : code >= 97 && code <= 122 ? code - 71
      : code >= 48 && code <= 57 ? code + 4
      : code === 43 ? 62 : code === 47 ? 63 : -1;
    if (digit < 0) return false;
    last = digit;
  }
  return padding === 0 || (padding === 1 ? (last & 3) === 0 : (last & 15) === 0);
}

function validReconciliationKey(value) {
  if (typeof value === 'string') return true;
  if (typeof value === 'number') return Number.isFinite(value) && !Object.is(value, -0);
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  if (keys.length !== 1) return false;
  if (keys[0] === 'integer') {
    const integer = value.integer;
    if (typeof integer !== 'string' || integer.length > 20 || !/^(?:0|-[1-9][0-9]*|[1-9][0-9]*)(?![\s\S])/.test(integer)) return false;
    const number = BigInt(integer);
    return number >= -9223372036854775808n && number <= 9223372036854775807n;
  }
  if (keys[0] === 'real') return isRelocationRealTag(value.real);
  // Validate toBase64() output without regex backtracking or allocating a
  // decoded copy of a potentially large key.
  return keys[0] === 'blob' && typeof value.blob === 'string' && validBase64(value.blob);
}

export function validateReconciliationPage(page, cursor) {
  if (!page || typeof page !== 'object' || Array.isArray(page) ||
      page.guardVersion !== RELOCATION_RECONCILIATION_VERSION ||
      !Number.isSafeInteger(page.count) || page.count < 0 || page.count > 64 ||
      typeof page.done !== 'boolean' || typeof page.digest !== 'string' || page.digest.length !== 64 || !/^[0-9a-f]{64}$/.test(page.digest) ||
      !(page.cursor === null || (Array.isArray(page.cursor) && page.cursor.length > 0 && page.cursor.length <= 100 && page.cursor.every(validReconciliationKey)))) throw new Error('Invalid reconciliation page');
  const next = JSON.stringify(page.cursor), previous = JSON.stringify(cursor);
  if ((page.count === 0 && (!page.done || next !== previous)) ||
      (page.count > 0 && (page.cursor === null || next === previous))) throw new Error('Invalid reconciliation page');
}

export function canonicalOrigin(value) {
  const url = new URL(value);
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if ((url.protocol !== "https:" && !(url.protocol === "http:" && loopback)) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Invalid project origin");
  }
  return url.origin;
}

export class ProjectRegistry extends DurableObject {
  moveDestinationCandidate() { return `project:${crypto.randomUUID()}`; }

  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.transactionSync(() => {
      ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS project_routes (
        origin TEXT PRIMARY KEY,
        object_name TEXT NOT NULL UNIQUE,
        project_id TEXT UNIQUE,
        state TEXT NOT NULL CHECK (state IN ('pending', 'active')),
        generation INTEGER NOT NULL DEFAULT 1 CHECK (generation > 0)
      )`);
      const columns = ctx.storage.sql.exec("PRAGMA table_info(project_routes)").toArray();
      if (!columns.some((column) => column.name === "generation")) {
        ctx.storage.sql.exec("ALTER TABLE project_routes ADD COLUMN generation INTEGER NOT NULL DEFAULT 1 CHECK (generation > 0)");
      }
      initializeMoveRegistry(ctx.storage);
      ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS mapi_move_intents (
        project_id TEXT PRIMARY KEY, move_id TEXT NOT NULL UNIQUE, origin TEXT NOT NULL,
        source_object TEXT NOT NULL, destination_object TEXT NOT NULL UNIQUE,
        generation INTEGER NOT NULL
      )`);
      ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS mapi_project_recoveries (
        project_id TEXT PRIMARY KEY,
        recovery_id TEXT NOT NULL UNIQUE,
        origin TEXT NOT NULL,
        object_name TEXT NOT NULL,
        object_id TEXT NOT NULL,
        generation INTEGER NOT NULL,
        epoch TEXT NOT NULL UNIQUE,
        phase TEXT NOT NULL CHECK (phase IN ('closing', 'anchored')),
        clock_highwater TEXT
      )`);
      ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS mapi_recovery_intents (
        project_id TEXT PRIMARY KEY, recovery_id TEXT NOT NULL UNIQUE, origin TEXT NOT NULL,
        object_name TEXT NOT NULL, object_id TEXT NOT NULL, generation INTEGER NOT NULL,
        epoch TEXT NOT NULL UNIQUE
      )`);
      ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS mapi_schema_migrations (
        project_id TEXT PRIMARY KEY, migration_id TEXT NOT NULL UNIQUE, origin TEXT NOT NULL,
        object_name TEXT NOT NULL, object_id TEXT NOT NULL, generation INTEGER NOT NULL,
        epoch TEXT NOT NULL, target_version INTEGER NOT NULL, phase TEXT NOT NULL CHECK (phase IN ('reserved', 'committed', 'complete'))
      )`);
      const recoveryColumns = ctx.storage.sql.exec("PRAGMA table_info(mapi_project_recoveries)").toArray();
      if (!recoveryColumns.some(column => column.name === "clock_kind")) ctx.storage.sql.exec("ALTER TABLE mapi_project_recoveries ADD COLUMN clock_kind TEXT");
      ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS mapi_recovery_scope_progress (project_id TEXT PRIMARY KEY, recovery_id TEXT NOT NULL UNIQUE, cursor TEXT, row_count INTEGER NOT NULL, digest TEXT NOT NULL, done INTEGER NOT NULL)");
      ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS mapi_recovery_scope_anchors (recovery_id TEXT NOT NULL, project_id TEXT NOT NULL, scope TEXT NOT NULL, stamp TEXT NOT NULL, PRIMARY KEY (recovery_id, scope))");
      ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS mapi_recovery_epoch_deployments (object_id TEXT PRIMARY KEY, epoch TEXT NOT NULL)");
      ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS mapi_recovery_security_context (project_id TEXT PRIMARY KEY, recovery_id TEXT NOT NULL UNIQUE, epoch TEXT NOT NULL, object_id TEXT NOT NULL, generation INTEGER NOT NULL, closed_at INTEGER NOT NULL)");
      ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS mapi_recovery_backup_context (project_id TEXT PRIMARY KEY, recovery_id TEXT NOT NULL UNIQUE, epoch TEXT NOT NULL, object_id TEXT NOT NULL, generation INTEGER NOT NULL, backup_digest TEXT NOT NULL)");
      ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS mapi_recovery_restore_journal (project_id TEXT PRIMARY KEY, recovery_id TEXT NOT NULL UNIQUE, epoch TEXT NOT NULL, object_id TEXT NOT NULL, generation INTEGER NOT NULL, backup_digest TEXT NOT NULL, bookmark_digest TEXT NOT NULL, undo_digest TEXT, verification_digest TEXT, phase TEXT NOT NULL CHECK (phase IN ('reserved','claimed','scheduled','verified')))");
      ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS mapi_recovery_checkpoint_archive (recovery_id TEXT PRIMARY KEY, project_id TEXT NOT NULL, epoch TEXT NOT NULL UNIQUE, object_id TEXT NOT NULL, generation INTEGER NOT NULL, backup_digest TEXT NOT NULL, bookmark_digest TEXT NOT NULL, undo_digest TEXT NOT NULL, verification_digest TEXT NOT NULL, scope_digest TEXT NOT NULL, sessions INTEGER NOT NULL, attempts INTEGER NOT NULL, handoffs INTEGER NOT NULL, credentials INTEGER NOT NULL)");
      ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS mapi_recovery_prior_snapshot_journal (recovery_id TEXT PRIMARY KEY, project_id TEXT NOT NULL, epoch TEXT NOT NULL, object_id TEXT NOT NULL, generation INTEGER NOT NULL, backup_digest TEXT NOT NULL, bookmark_digest TEXT NOT NULL, restore_digest TEXT NOT NULL, prior_recovery_id TEXT NOT NULL, prior_epoch TEXT NOT NULL, prior_generation INTEGER NOT NULL, prior_scope_digest TEXT NOT NULL, state_digest TEXT NOT NULL, evidence_digest TEXT NOT NULL)");
      ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS mapi_recovery_prior_snapshot_lineage (recovery_id TEXT PRIMARY KEY, project_id TEXT NOT NULL, lineage_digest TEXT NOT NULL, lineage_length INTEGER NOT NULL, evidence_digest TEXT NOT NULL)");
      ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS mapi_recovery_credential_evidence (recovery_id TEXT PRIMARY KEY, project_id TEXT NOT NULL, epoch TEXT NOT NULL, object_id TEXT NOT NULL, generation INTEGER NOT NULL, backup_digest TEXT NOT NULL, restore_digest TEXT NOT NULL, scope_digest TEXT NOT NULL, inventory_digest TEXT NOT NULL, evidence_digest TEXT NOT NULL)");
      ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS mapi_recovery_reopen_intent (project_id TEXT PRIMARY KEY, recovery_id TEXT NOT NULL UNIQUE, epoch TEXT NOT NULL, object_id TEXT NOT NULL, generation INTEGER NOT NULL, backup_digest TEXT NOT NULL, rp_digest TEXT NOT NULL, credential_digest TEXT NOT NULL)");
      ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS mapi_recovery_completion (recovery_id TEXT PRIMARY KEY, project_id TEXT NOT NULL, origin TEXT NOT NULL, object_name TEXT NOT NULL, object_id TEXT NOT NULL, generation INTEGER NOT NULL, epoch TEXT NOT NULL UNIQUE, clock_highwater TEXT NOT NULL, clock_kind TEXT NOT NULL, scope_digest TEXT NOT NULL, backup_digest TEXT NOT NULL, rp_digest TEXT NOT NULL, rp_authority_digest TEXT NOT NULL, rp_valid_until INTEGER NOT NULL, credential_digest TEXT NOT NULL)");
      ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS mapi_recovery_rp_evidence (project_id TEXT PRIMARY KEY, recovery_id TEXT NOT NULL UNIQUE, epoch TEXT NOT NULL, object_id TEXT NOT NULL, generation INTEGER NOT NULL, inventory_digest TEXT NOT NULL, authority_digest TEXT NOT NULL, backup_digest TEXT NOT NULL, consumer_count INTEGER NOT NULL, valid_until INTEGER NOT NULL, verified_at INTEGER NOT NULL)");
      const epochs = recoveryEpochConfiguration(env);
      const deployed = ctx.storage.sql.exec('SELECT object_id FROM mapi_recovery_epoch_deployments').toArray();
      for (const item of deployed) if (!epochs || !Object.hasOwn(epochs, item.object_id)) throw new Error('Registry recovery epoch entry missing');
      if (epochs) {
        for (const [objectId, epoch] of Object.entries(epochs)) {
          const anchored = ctx.storage.sql.exec("SELECT clock_highwater, clock_kind FROM mapi_project_recoveries WHERE object_id = ? AND epoch = ? AND phase = 'anchored' UNION ALL SELECT clock_highwater, clock_kind FROM mapi_recovery_completion WHERE object_id = ? AND epoch = ?", objectId, epoch, objectId, epoch).toArray();
          if (anchored.length !== 1 || !validRecoveryStamp(anchored[0].clock_highwater) || !['revision', 'timestamp'].includes(anchored[0].clock_kind)) throw new Error("Registry recovery anchor missing");
          ctx.storage.sql.exec('INSERT INTO mapi_recovery_epoch_deployments VALUES (?, ?) ON CONFLICT(object_id) DO UPDATE SET epoch = excluded.epoch', objectId, epoch);
        }
      }
    });
  }

  resolve(origin) {
    const sql = this.ctx.storage.sql;
    const route = sql.exec("SELECT r.origin, r.object_name, r.project_id, CASE WHEN p.project_id IS NOT NULL THEN 'recovering' WHEN m.phase = 'moving' THEN 'moving' ELSE r.state END AS state, r.generation FROM project_routes AS r LEFT JOIN mapi_route_moves AS m ON m.project_id = r.project_id LEFT JOIN mapi_project_recoveries AS p ON p.project_id = r.project_id WHERE r.origin = ?", canonicalOrigin(origin)).toArray()[0] ?? null;
    if (route?.state === 'active') {
      const move = sql.exec("SELECT move_id FROM mapi_route_moves WHERE project_id = ? AND phase = 'committed'", route.project_id).toArray()[0];
      if (move && !sql.exec('SELECT 1 FROM mapi_move_completion WHERE project_id = ? AND move_id = ?', route.project_id, move.move_id).toArray().length && !currentReconciliation(sql, route.project_id, move.move_id)) {
        route.state = 'moving';
      }
    }
    return route;
  }

  schemaMigrationStatus(secret, projectId) {
    authorizeSchemaMigration(this.env, secret);
    return this.ctx.storage.sql.exec('SELECT * FROM mapi_schema_migrations WHERE project_id = ?', projectId).toArray()[0] ?? null;
  }

  async advanceSchemaMigration(secret, origin, projectId, migrationId) {
    authorizeSchemaMigration(this.env, secret);
    origin = canonicalOrigin(origin);
    if (typeof projectId !== 'string' || !projectId || typeof migrationId !== 'string' || !migrationId || new TextEncoder().encode(migrationId).length > 128) throw new Error('Invalid schema migration identity');
    const sql = this.ctx.storage.sql, namespace = this.env.NEXTGEN_APPLICATION;
    let intent = this.schemaMigrationStatus(secret, projectId);
    if (!intent) {
      const route = this.resolve(origin);
      if (!route || route.state !== 'active' || route.project_id !== projectId || !Number.isSafeInteger(route.generation) || route.generation < 1 || route.generation === Number.MAX_SAFE_INTEGER) throw new Error('Schema migration route is not active');
      if (sql.exec('SELECT 1 FROM mapi_move_intents WHERE project_id = ?', projectId).toArray().length || sql.exec('SELECT 1 FROM mapi_recovery_intents WHERE project_id = ?', projectId).toArray().length) throw new Error('Project maintenance is pending');
      const move = sql.exec('SELECT move_id, phase FROM mapi_route_moves WHERE project_id = ?', projectId).toArray()[0];
      if (move?.phase === 'committed' && !sql.exec('SELECT 1 FROM mapi_move_completion WHERE project_id = ? AND move_id = ?', projectId, move.move_id).toArray().length) throw new Error('Previous move has not been finalized');
      const objectId = namespace.idFromName(route.object_name).toString();
      const epoch = sql.exec('SELECT epoch FROM mapi_recovery_epoch_deployments WHERE object_id = ?', objectId).toArray()[0]?.epoch ?? '0';
      const authority = { projectId, origin, objectName: route.object_name, generation: route.generation };
      const proof = await namespace.getByName(route.object_name).schemaMigrationReadiness(secret, authority, epoch);
      if (!proof || proof.projectId !== projectId || proof.origin !== origin || proof.objectName !== route.object_name || proof.generation !== route.generation || proof.objectId !== objectId || proof.epoch !== epoch || proof.version !== 1) throw new Error('Schema migration readiness mismatch');
      intent = this.ctx.storage.transactionSync(() => {
        const current = this.resolve(origin), prior = this.schemaMigrationStatus(secret, projectId);
        if (prior) return prior;
        if (!current || current.state !== 'active' || current.project_id !== projectId || current.object_name !== route.object_name || current.generation !== route.generation || sql.exec('SELECT 1 FROM mapi_move_intents WHERE project_id = ?', projectId).toArray().length || sql.exec('SELECT 1 FROM mapi_recovery_intents WHERE project_id = ?', projectId).toArray().length || (sql.exec('SELECT epoch FROM mapi_recovery_epoch_deployments WHERE object_id = ?', objectId).toArray()[0]?.epoch ?? '0') !== epoch) throw new Error('Schema route changed before intent');
        sql.exec("INSERT INTO mapi_schema_migrations VALUES (?, ?, ?, ?, ?, ?, ?, 2, 'reserved')", projectId, migrationId, origin, route.object_name, objectId, route.generation, epoch);
        return this.schemaMigrationStatus(secret, projectId);
      });
    }
    if (intent.migration_id !== migrationId || intent.origin !== origin || intent.target_version !== 2 || !Number.isSafeInteger(intent.generation) || intent.generation < 1 || intent.generation === Number.MAX_SAFE_INTEGER || intent.object_id !== namespace.idFromName(intent.object_name).toString()) throw new Error('Conflicting schema migration');
    const owner = namespace.getByName(intent.object_name);
    if (intent.phase === 'reserved') {
      const proof = await owner.applySchemaMigration(secret, projectId, migrationId);
      if (!proof || proof.state !== 'frozen' || proof.projectId !== projectId || proof.origin !== origin || proof.objectName !== intent.object_name || proof.generation !== intent.generation || proof.objectId !== intent.object_id || proof.epoch !== intent.epoch || proof.migrationId !== migrationId || proof.version !== 2) throw new Error('Schema migration result mismatch');
      intent = this.ctx.storage.transactionSync(() => {
        const current = this.schemaMigrationStatus(secret, projectId), route = this.resolve(origin);
        if (!current || current.phase !== 'reserved' || current.migration_id !== migrationId || current.object_id !== intent.object_id || current.generation !== intent.generation || !route || route.state !== 'active' || route.project_id !== projectId || route.object_name !== intent.object_name || route.generation !== intent.generation) throw new Error('Schema migration changed before commit');
        sql.exec('UPDATE project_routes SET generation = ? WHERE project_id = ? AND object_name = ? AND generation = ?', intent.generation + 1, projectId, intent.object_name, intent.generation);
        sql.exec("UPDATE mapi_schema_migrations SET phase = 'committed' WHERE project_id = ? AND migration_id = ?", projectId, migrationId);
        return this.schemaMigrationStatus(secret, projectId);
      });
    }
    if (intent.phase === 'committed') {
      const proof = await owner.activateSchemaMigration(secret, projectId, migrationId);
      if (!proof || proof.state !== 'active' || proof.projectId !== projectId || proof.origin !== origin || proof.objectName !== intent.object_name || proof.generation !== intent.generation + 1 || proof.objectId !== intent.object_id || proof.epoch !== intent.epoch || proof.migrationId !== migrationId || proof.version !== 2) throw new Error('Schema activation result mismatch');
      intent = this.ctx.storage.transactionSync(() => {
        const current = this.schemaMigrationStatus(secret, projectId), route = this.resolve(origin);
        if (!current || current.phase !== 'committed' || current.migration_id !== migrationId || current.object_id !== intent.object_id || current.generation !== intent.generation || !route || route.state !== 'active' || route.project_id !== projectId || route.object_name !== intent.object_name || route.generation !== intent.generation + 1) throw new Error('Schema migration changed before completion');
        sql.exec("UPDATE mapi_schema_migrations SET phase = 'complete' WHERE project_id = ? AND migration_id = ?", projectId, migrationId);
        return this.schemaMigrationStatus(secret, projectId);
      });
    }
    return intent;
  }

  relocationStatus(secret, projectId) {
    authorizeRelocation(this.env, secret);
    const sql = this.ctx.storage.sql;
    const route = sql.exec("SELECT origin, project_id, object_name, state, generation FROM project_routes WHERE project_id = ?", projectId).toArray()[0];
    const move = sql.exec("SELECT * FROM mapi_route_moves WHERE project_id = ?", projectId).toArray()[0] ?? null;
    if (move) {
      move.reconciliationReady = currentReconciliation(sql, projectId, move.move_id);
      move.finalized = !!sql.exec('SELECT 1 FROM mapi_move_completion WHERE project_id = ? AND move_id = ?', projectId, move.move_id).toArray().length;
    }
    const intent = sql.exec("SELECT * FROM mapi_move_intents WHERE project_id = ?", projectId).toArray()[0] ?? null;
    if (move?.phase === "moving" && (!route || !intent || intent.project_id !== projectId || intent.origin !== route.origin || intent.move_id !== move.move_id || intent.source_object !== move.source_object || intent.destination_object !== move.destination_object || intent.generation !== move.generation || route.object_name !== move.source_object || route.generation !== move.generation)) throw new Error("Legacy or inconsistent moving route requires manual reconciliation");
    return { route: route ?? null, move, intent };
  }

  recoveryStatus(secret, projectId) {
    authorizeRelocation(this.env, secret);
    return this.ctx.storage.sql.exec("SELECT * FROM mapi_project_recoveries WHERE project_id = ?", projectId).toArray()[0] ?? null;
  }

  recoveryIntentStatus(secret, projectId) {
    authorizeRelocation(this.env, secret);
    return this.ctx.storage.sql.exec("SELECT * FROM mapi_recovery_intents WHERE project_id = ?", projectId).toArray()[0] ?? null;
  }

  async beginProjectRecovery(secret, origin, projectId, recoveryId, epoch) {
    authorizeRelocation(this.env, secret);
    origin = canonicalOrigin(origin);
    if (typeof projectId !== 'string' || !projectId || new TextEncoder().encode(projectId).length > 128 || typeof recoveryId !== "string" || !recoveryId || new TextEncoder().encode(recoveryId).length > 128 || typeof epoch !== "string" || !epoch || epoch === "0" || new TextEncoder().encode(epoch).length > 128) throw new Error("Invalid recovery identity");
    const existing = this.recoveryStatus(secret, projectId);
    if (existing) {
      if (existing.recovery_id !== recoveryId || existing.epoch !== epoch || existing.origin !== origin) throw new Error("Conflicting recovery");
      return existing;
    }
    const before = this.resolve(origin);
    if (!before || before.state !== "active" || before.project_id !== projectId) throw new Error("Project route is not active");
    const sql = this.ctx.storage.sql;
    if (sql.exec('SELECT 1 FROM mapi_recovery_completion WHERE recovery_id=? OR epoch=?',recoveryId,epoch).toArray().length) throw Error('Recovery ID or epoch already completed');
    if (sql.exec("SELECT 1 FROM mapi_move_intents WHERE project_id = ?", projectId).toArray().length) throw new Error("Project relocation is pending");
    if (sql.exec("SELECT 1 FROM mapi_schema_migrations WHERE project_id = ? AND phase <> 'complete'", projectId).toArray().length) throw new Error('Project schema migration is pending');
    const previousMove = sql.exec("SELECT move_id, phase FROM mapi_route_moves WHERE project_id = ?", projectId).toArray()[0];
    if (previousMove?.phase === "committed" && !sql.exec("SELECT 1 FROM mapi_move_completion WHERE project_id = ? AND move_id = ?", projectId, previousMove.move_id).toArray().length) throw new Error("Previous move has not been finalized");
    const routeAuthority = { projectId, origin, objectName: before.object_name, generation: before.generation };
    const namespace = this.env.NEXTGEN_APPLICATION;
    let intent = this.recoveryIntentStatus(secret, projectId);
    if (!intent) {
      const proof = await namespace.getByName(before.object_name).activeRecoveryAttestation(secret, routeAuthority, epoch);
      if (!proof || !["active", "legacy"].includes(proof.state) || proof.projectId !== projectId || proof.origin !== origin || proof.objectName !== before.object_name || proof.generation !== before.generation || proof.proposedEpoch !== epoch || proof.objectId !== namespace.idFromName(before.object_name).toString()) throw new Error("Recovery owner attestation mismatch");
      intent = this.ctx.storage.transactionSync(() => {
        const current = this.resolve(origin);
        if (!current || current.state !== "active" || current.project_id !== projectId || current.object_name !== before.object_name || current.generation !== before.generation || sql.exec("SELECT 1 FROM mapi_move_intents WHERE project_id = ?", projectId).toArray().length || sql.exec("SELECT 1 FROM mapi_schema_migrations WHERE project_id = ? AND phase <> 'complete'", projectId).toArray().length) throw new Error("Recovery route changed before intent");
        const prior = this.recoveryIntentStatus(secret, projectId);
        if (prior) return prior;
        if (sql.exec("SELECT 1 FROM mapi_project_recoveries WHERE recovery_id = ? OR epoch = ?", recoveryId, epoch).toArray().length) throw new Error("Recovery ID or epoch already recorded");
        sql.exec("INSERT INTO mapi_recovery_intents VALUES (?, ?, ?, ?, ?, ?, ?)", projectId, recoveryId, origin, before.object_name, proof.objectId, before.generation, epoch);
        return this.recoveryIntentStatus(secret, projectId);
      });
    }
    if (intent.recovery_id !== recoveryId || intent.epoch !== epoch || intent.origin !== origin || intent.object_name !== before.object_name || intent.object_id !== namespace.idFromName(before.object_name).toString() || intent.generation !== before.generation) throw new Error("Conflicting recovery intent");
    if (sql.exec("SELECT 1 FROM mapi_project_recoveries WHERE project_id <> ? AND (recovery_id = ? OR epoch = ?)", projectId, recoveryId, epoch).toArray().length) throw new Error("Recovery ID or epoch already recorded");
    const frozen = await namespace.getByName(before.object_name).preFreezeRecovery(secret, routeAuthority, recoveryId, epoch);
    if (!frozen || frozen.state !== "frozen" || frozen.projectId !== projectId || frozen.origin !== origin || frozen.objectName !== before.object_name || frozen.generation !== before.generation || frozen.recoveryId !== recoveryId || frozen.epoch !== epoch || frozen.objectId !== intent.object_id) throw new Error("Recovery freeze attestation mismatch");
    return this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql;
      const current = sql.exec("SELECT * FROM mapi_project_recoveries WHERE project_id = ?", projectId).toArray()[0];
      if (current) {
        if (current.recovery_id !== recoveryId || current.epoch !== epoch || current.origin !== origin) throw new Error("Conflicting recovery");
        return current;
      }
      const route = this.resolve(origin);
      if (!route || route.state !== "active" || route.project_id !== projectId || route.object_name !== before.object_name || route.generation !== before.generation) throw new Error("Project route is not active");
      const durableIntent = this.recoveryIntentStatus(secret, projectId);
      if (!durableIntent || durableIntent.recovery_id !== recoveryId || durableIntent.epoch !== epoch || durableIntent.origin !== origin || durableIntent.object_name !== before.object_name || durableIntent.object_id !== intent.object_id || durableIntent.generation !== before.generation) throw new Error("Recovery intent changed during freeze");
      if (sql.exec("SELECT 1 FROM mapi_move_intents WHERE project_id = ?", projectId).toArray().length) throw new Error("Project relocation is pending");
      const move = sql.exec("SELECT move_id, phase FROM mapi_route_moves WHERE project_id = ?", projectId).toArray()[0];
      if (move?.phase === "committed" && !sql.exec("SELECT 1 FROM mapi_move_completion WHERE project_id = ? AND move_id = ?", projectId, move.move_id).toArray().length) throw new Error("Previous move has not been finalized");
      const objectId = this.env.NEXTGEN_APPLICATION.idFromName(route.object_name).toString();
      sql.exec("INSERT INTO mapi_project_recoveries (project_id, recovery_id, origin, object_name, object_id, generation, epoch, phase, clock_highwater, clock_kind) VALUES (?, ?, ?, ?, ?, ?, ?, 'closing', NULL, NULL)", projectId, recoveryId, origin, route.object_name, objectId, route.generation, epoch);
      const closedAt = Date.now();
      if (!Number.isSafeInteger(closedAt) || closedAt < 0) throw new Error('Invalid recovery clock');
      sql.exec("INSERT INTO mapi_recovery_security_context VALUES (?, ?, ?, ?, ?, ?)", projectId, recoveryId, epoch, objectId, route.generation, closedAt);
      return sql.exec("SELECT * FROM mapi_project_recoveries WHERE project_id = ?", projectId).one();
    });
  }

  async captureRecoveryClock(secret, projectId, recoveryId) {
    authorizeRelocation(this.env, secret);
    const pending = this.recoveryStatus(secret, projectId);
    if (!pending || pending.recovery_id !== recoveryId) throw new Error("Unknown recovery");
    if (pending.phase === "anchored") {
      if (!['revision', 'timestamp'].includes(pending.clock_kind) || typeof pending.clock_highwater !== 'string' || !/^(0|[1-9][0-9]*)$/.test(pending.clock_highwater) || BigInt(pending.clock_highwater) > 9223372036854775807n) throw new Error("Registry recovery anchor missing");
      return pending;
    }
    const owner = this.env.NEXTGEN_APPLICATION.getByName(pending.object_name);
    const proof = await owner.recoveryClockAttestation(secret, projectId, recoveryId);
    if (!proof || proof.objectId !== pending.object_id || proof.generation !== pending.generation || !['revision', 'timestamp'].includes(proof.clockKind) ||
        typeof proof.highwater !== "string" || !/^(0|[1-9][0-9]*)$/.test(proof.highwater) || BigInt(proof.highwater) > 9223372036854775807n) throw new Error("Invalid recovery clock proof");
    return this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql;
      const current = sql.exec("SELECT * FROM mapi_project_recoveries WHERE project_id = ?", projectId).toArray()[0];
      if (!current || current.recovery_id !== recoveryId || current.object_id !== proof.objectId || current.generation !== proof.generation) throw new Error("Recovery changed during clock capture");
      if (current.phase === "anchored") {
        if (current.clock_highwater !== proof.highwater || current.clock_kind !== proof.clockKind) throw new Error("Conflicting recovery clock proof");
        return current;
      }
      sql.exec("UPDATE mapi_project_recoveries SET phase = 'anchored', clock_highwater = ?, clock_kind = ? WHERE project_id = ?", proof.highwater, proof.clockKind, projectId);
      return sql.exec("SELECT * FROM mapi_project_recoveries WHERE project_id = ?", projectId).one();
    });
  }

  async captureRecoveryScopes(secret, projectId, recoveryId) {
    authorizeRelocation(this.env, secret);
    const recovery = this.recoveryStatus(secret, projectId);
    if (!recovery || recovery.recovery_id !== recoveryId || recovery.phase !== 'anchored' || recovery.clock_kind !== 'revision' || !validRecoveryStamp(recovery.clock_highwater)) throw new Error('Revision recovery anchor is not available');
    const checkpoint = this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql;
      const row = sql.exec('SELECT * FROM mapi_recovery_scope_progress WHERE project_id = ?', projectId).toArray()[0];
      if (row && row.recovery_id !== recoveryId) throw new Error('Conflicting scope capture');
      if (row) return validateRecoveryScopeCheckpoint(row, projectId, recoveryId, sql);
      sql.exec("INSERT INTO mapi_recovery_scope_progress VALUES (?, ?, NULL, 0, '', 0)", projectId, recoveryId);
      return validateRecoveryScopeCheckpoint(sql.exec('SELECT * FROM mapi_recovery_scope_progress WHERE project_id = ?', projectId).one(), projectId, recoveryId, sql);
    });
    if (checkpoint.done) return { done: true, count: checkpoint.row_count, digest: checkpoint.digest };
    const page = await this.env.NEXTGEN_APPLICATION.getByName(recovery.object_name).recoveryScopePage(secret, projectId, recoveryId, checkpoint.cursor);
    validateRecoveryScopePage(page, projectId, checkpoint.cursor, recovery.clock_highwater, this.ctx.storage.sql);
    const digest = await recoveryPageDigest(checkpoint.digest, projectId, recoveryId, page);
    return this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql;
      const currentRecovery = sql.exec('SELECT * FROM mapi_project_recoveries WHERE project_id = ?', projectId).toArray()[0];
      const current = sql.exec('SELECT * FROM mapi_recovery_scope_progress WHERE project_id = ?', projectId).toArray()[0];
      if (!currentRecovery || currentRecovery.recovery_id !== recoveryId || currentRecovery.phase !== 'anchored' || currentRecovery.clock_kind !== 'revision' || currentRecovery.clock_highwater !== recovery.clock_highwater ||
          ['project_id', 'origin', 'object_name', 'object_id', 'generation', 'epoch'].some(key => currentRecovery[key] !== recovery[key]) ||
          !current || current.recovery_id !== recoveryId || current.cursor !== checkpoint.cursor || current.row_count !== checkpoint.row_count || current.digest !== checkpoint.digest || current.done !== checkpoint.done) throw new Error('Recovery scope checkpoint changed; retry');
      validateRecoveryScopeCheckpoint(current, projectId, recoveryId, sql);
      const count = current.row_count + page.rows.length;
      if (!Number.isSafeInteger(count)) throw new Error('Recovery scope count exceeds safe range');
      for (const row of page.rows) sql.exec('INSERT INTO mapi_recovery_scope_anchors VALUES (?, ?, ?, ?)', recoveryId, projectId, row.scope, row.stamp);
      if (page.done && !count) throw new Error('Recovery scope anchor is empty');
      sql.exec('UPDATE mapi_recovery_scope_progress SET cursor = ?, row_count = ?, digest = ?, done = ? WHERE project_id = ?', page.cursor, count, digest, page.done ? 1 : 0, projectId);
      return { done: page.done, count, digest };
    });
  }

  recoveryScopeStatus(secret, projectId, recoveryId) {
    authorizeRelocation(this.env, secret);
    const recovery = this.recoveryStatus(secret, projectId);
    const progress = this.ctx.storage.sql.exec('SELECT * FROM mapi_recovery_scope_progress WHERE project_id = ?', projectId).toArray()[0];
    if (!recovery || recovery.recovery_id !== recoveryId || recovery.phase !== 'anchored' || recovery.clock_kind !== 'revision') throw new Error('Recovery scope anchor is incomplete');
    validateRecoveryScopeCheckpoint(progress, projectId, recoveryId, this.ctx.storage.sql);
    if (progress.done !== 1) throw new Error('Recovery scope anchor is incomplete');
    return assertRecoveryEnvelope({ recovery, count: progress.row_count, digest: progress.digest });
  }

  // The independent precondition authority verifies the manifest; this record
  // only prevents a retry from switching to another backup during preparation.
  recordRecoveryBackup(secret, projectId, recoveryId, backupDigest) {
    authorizeRelocation(this.env,secret);
    if (typeof backupDigest!=='string' || !/^[a-f0-9]{64}$/.test(backupDigest)) throw new Error('Invalid recovery backup digest');
    return this.ctx.storage.transactionSync(() => {
      const rec=this.recoveryStatus(secret,projectId), sql=this.ctx.storage.sql;
      if (!rec || rec.recovery_id!==recoveryId || !['closing','anchored'].includes(rec.phase)) throw new Error('Recovery backup reservation unavailable');
      const route=this.resolve(rec.origin);
      if (!route || route.state!=='recovering' || route.project_id!==projectId || route.object_name!==rec.object_name || route.generation!==rec.generation) throw new Error('Recovery route changed');
      const prior=recoveryBackup(sql,projectId);
      if (prior) {
        if (prior.recovery_id!==recoveryId || prior.epoch!==rec.epoch || prior.object_id!==rec.object_id || prior.generation!==rec.generation || prior.backup_digest!==backupDigest) throw new Error('Recovery backup changed');
        return {backupDigest};
      }
      sql.exec('INSERT INTO mapi_recovery_backup_context VALUES (?, ?, ?, ?, ?, ?)',projectId,recoveryId,rec.epoch,rec.object_id,rec.generation,backupDigest);
      return {backupDigest};
    });
  }

  // This journal is deliberately staging-only until the independent restore
  // authority and production reconciliation protocol have been qualified.
  recoveryRestoreStatus(secret, projectId, recoveryId) {
    authorizeRelocation(this.env,secret);
    if (this.env.MAPI_LOCAL_TEST!=='1' || this.env.MAPI_RECOVERY_RESTORE_STAGING_ENABLED!=='1') throw Error('Recovery restore is not enabled');
    const rec=this.recoveryScopeStatus(secret,projectId,recoveryId).recovery, sql=this.ctx.storage.sql;
    const backup=recoveryBackup(sql,projectId), route=this.resolve(rec.origin);
    const deployment=sql.exec('SELECT epoch FROM mapi_recovery_epoch_deployments WHERE object_id=?',rec.object_id).toArray()[0];
    if (!backup || backup.recovery_id!==recoveryId || backup.epoch!==rec.epoch || backup.object_id!==rec.object_id || backup.generation!==rec.generation ||
        typeof backup.backup_digest!=='string' || !/^[a-f0-9]{64}$/.test(backup.backup_digest) || !route || route.state!=='recovering' ||
        route.project_id!==projectId || route.object_name!==rec.object_name || route.generation!==rec.generation || deployment?.epoch!==rec.epoch) throw Error('Recovery restore authority mismatch');
    const journal=recoveryRestoreJournal(sql,projectId);
    if (journal && (journal.recovery_id!==recoveryId || journal.epoch!==rec.epoch || journal.object_id!==rec.object_id || journal.generation!==rec.generation || journal.backup_digest!==backup.backup_digest ||
        typeof journal.bookmark_digest!=='string' || !/^[a-f0-9]{64}$/.test(journal.bookmark_digest) || !['reserved','claimed','scheduled','verified'].includes(journal.phase) ||
        (['scheduled','verified'].includes(journal.phase) ? typeof journal.undo_digest!=='string' || !/^[a-f0-9]{64}$/.test(journal.undo_digest) : journal.undo_digest!==null) ||
        (journal.phase==='verified' ? typeof journal.verification_digest!=='string' || !/^[a-f0-9]{64}$/.test(journal.verification_digest) : journal.verification_digest!==null))) throw Error('Invalid recovery restore journal');
    return {recovery:rec,backupDigest:backup.backup_digest,journal:journal??null};
  }

  reserveRecoveryRestore(secret, projectId, recoveryId, bookmarkDigest) {
    if (typeof bookmarkDigest!=='string' || !/^[a-f0-9]{64}$/.test(bookmarkDigest)) throw Error('Invalid recovery bookmark digest');
    return this.ctx.storage.transactionSync(() => {
      const status=this.recoveryRestoreStatus(secret,projectId,recoveryId), {recovery:rec,journal}=status;
      if (journal) {
        if(journal.bookmark_digest!==bookmarkDigest) throw Error('Recovery bookmark changed');
        return journal;
      }
      this.ctx.storage.sql.exec("INSERT INTO mapi_recovery_restore_journal VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, 'reserved')",projectId,recoveryId,rec.epoch,rec.object_id,rec.generation,status.backupDigest,bookmarkDigest);
      return recoveryRestoreJournal(this.ctx.storage.sql,projectId);
    });
  }

  claimRecoveryRestore(secret, projectId, recoveryId, bookmarkDigest) {
    return this.ctx.storage.transactionSync(() => {
      const {journal}=this.recoveryRestoreStatus(secret,projectId,recoveryId);
      if (!journal || journal.bookmark_digest!==bookmarkDigest) throw Error('Recovery restore not reserved');
      if (journal.phase!=='reserved') return false;
      this.ctx.storage.sql.exec("UPDATE mapi_recovery_restore_journal SET phase='claimed' WHERE project_id=? AND recovery_id=? AND phase='reserved'",projectId,recoveryId);
      if(this.ctx.storage.sql.exec('SELECT changes() AS n').one().n!==1) throw Error('Recovery restore claim failed');
      return true;
    });
  }

  acknowledgeRecoveryRestore(secret, projectId, recoveryId, bookmarkDigest, undoDigest) {
    if(typeof undoDigest!=='string'||!/^[a-f0-9]{64}$/.test(undoDigest)) throw Error('Invalid recovery undo digest');
    return this.ctx.storage.transactionSync(() => {
      const {journal}=this.recoveryRestoreStatus(secret,projectId,recoveryId);
      if (!journal || journal.bookmark_digest!==bookmarkDigest) throw Error('Recovery restore not reserved');
      if (['scheduled','verified'].includes(journal.phase)) { if(journal.undo_digest!==undoDigest)throw Error('Conflicting recovery undo');return true; }
      if(journal.phase!=='claimed')throw Error('Recovery restore is not claimed');
      this.ctx.storage.sql.exec("UPDATE mapi_recovery_restore_journal SET phase='scheduled',undo_digest=? WHERE project_id=? AND recovery_id=? AND phase='claimed'",undoDigest,projectId,recoveryId);
      if(this.ctx.storage.sql.exec('SELECT changes() AS n').one().n!==1)throw Error('Recovery restore acknowledgment failed');
      return true;
    });
  }

  async verifyStagingRecoveryApplied(secret, projectId, recoveryId) {
    const status=this.recoveryRestoreStatus(secret,projectId,recoveryId), rec=status.recovery, journal=status.journal;
    if(!journal||!['claimed','scheduled','verified'].includes(journal.phase))throw Error('Recovery restore is not claimed');
    if(journal.phase==='verified')return {verified:true,evidenceDigest:journal.verification_digest};
    if(!this.env.RECOVERY_RESTORE_AUTHORITY||typeof this.env.RECOVERY_RESTORE_AUTHORITY.verifyApplied!=='function')throw Error('Independent restore authority unavailable');
    const nonce=crypto.randomUUID(),request={version:1,nonce,projectId,recoveryId,epoch:rec.epoch,objectId:rec.object_id,generation:rec.generation,backupDigest:status.backupDigest,bookmarkDigest:journal.bookmark_digest};
    const proof=await this.env.RECOVERY_RESTORE_AUTHORITY.verifyApplied(request),now=Date.now();
    if(!proof||Object.keys(request).some(k=>proof[k]!==request[k])||proof.restoredSnapshotVerified!==true||proof.ownerIdentityVerified!==true||proof.undoStored!==true||proof.writersDrained!==true||
       typeof proof.undoDigest!=='string'||!/^[a-f0-9]{64}$/.test(proof.undoDigest)||typeof proof.evidenceDigest!=='string'||!/^[a-f0-9]{64}$/.test(proof.evidenceDigest)||
       !Number.isSafeInteger(now)||!Number.isSafeInteger(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt-now>30000)throw Error('Recovery restore verification failed');
    return this.ctx.storage.transactionSync(()=>{
      const current=this.recoveryRestoreStatus(secret,projectId,recoveryId),row=current.journal;
      if(!row||row.bookmark_digest!==journal.bookmark_digest||current.backupDigest!==status.backupDigest||current.recovery.object_id!==rec.object_id||current.recovery.epoch!==rec.epoch||current.recovery.generation!==rec.generation||
          !['claimed','scheduled','verified'].includes(row.phase)||(row.undo_digest!==null&&row.undo_digest!==proof.undoDigest)||Date.now()>=proof.expiresAt)throw Error('Recovery changed during restore verification');
      if(row.phase==='verified'){if(row.verification_digest!==proof.evidenceDigest)throw Error('Recovery restore verification changed');return {verified:true,evidenceDigest:row.verification_digest};}
      this.ctx.storage.sql.exec("UPDATE mapi_recovery_restore_journal SET phase='verified',undo_digest=?,verification_digest=? WHERE project_id=? AND recovery_id=? AND phase IN ('claimed','scheduled')",proof.undoDigest,proof.evidenceDigest,projectId,recoveryId);
      if(this.ctx.storage.sql.exec('SELECT changes() AS n').one().n!==1)throw Error('Recovery restore verification did not commit');
      return {verified:true,evidenceDigest:proof.evidenceDigest};
    });
  }

  async verifyStagingPriorRecoverySnapshot(secret,projectId,recoveryId,prior){
    authorizeRelocation(this.env,secret);
    if(this.env.MAPI_LOCAL_TEST!=='1'||this.env.MAPI_RECOVERY_PRIOR_SNAPSHOT_STAGING_ENABLED!=='1')throw Error('Prior recovery snapshot reconciliation is not enabled');
    const keys=['recoveryId','epoch','generation','scopeDigest','stateDigest'];
    if(!prior||typeof prior!=='object'||Array.isArray(prior)||Object.keys(prior).length!==keys.length||keys.some(k=>!Object.hasOwn(prior,k))||!['recoveryId','epoch'].every(k=>typeof prior[k]==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(prior[k]))||!Number.isSafeInteger(prior.generation)||prior.generation<2||!['scopeDigest','stateDigest'].every(k=>typeof prior[k]==='string'&&/^[a-f0-9]{64}$/.test(prior[k])))throw Error('Invalid prior recovery snapshot');
    const status=this.recoveryRestoreStatus(secret,projectId,recoveryId),rec=status.recovery,journal=status.journal,sql=this.ctx.storage.sql;
    if(!journal||journal.phase!=='verified'||prior.recoveryId===recoveryId||prior.epoch===rec.epoch)throw Error('Prior recovery archive mismatch');
    const lineage=readPriorRecoveryLineage(sql,projectId,rec,prior),lineageSerialized=JSON.stringify(lineage),lineageDigest=await priorRecoveryLineageDigest(lineage);
    const authority=this.env.RECOVERY_PRIOR_SNAPSHOT_AUTHORITY;if(!authority||typeof authority.verifyPriorSnapshot!=='function')throw Error('Independent prior snapshot authority unavailable');
    const request={version:1,nonce:crypto.randomUUID(),projectId,recoveryId,epoch:rec.epoch,objectId:rec.object_id,generation:rec.generation,backupDigest:status.backupDigest,bookmarkDigest:journal.bookmark_digest,restoreDigest:journal.verification_digest,priorRecoveryId:prior.recoveryId,priorEpoch:prior.epoch,priorGeneration:prior.generation,priorScopeDigest:prior.scopeDigest,stateDigest:prior.stateDigest,lineageDigest,lineageLength:lineage.length};
    const proof=await authority.verifyPriorSnapshot(request),now=Date.now();
    if(!proof||Object.keys(request).some(k=>proof[k]!==request[k])||['snapshotStateVerified','priorRecoveryCompleted','checkpointArchived','lineageArchived','interveningHistoryVerified','interveningGrantsHeld','interveningRPSessionsHeld','writersDrained','heldUntilRelease','invalidationWillRerun'].some(k=>proof[k]!==true)||typeof proof.evidenceDigest!=='string'||!/^[a-f0-9]{64}$/.test(proof.evidenceDigest)||!Number.isSafeInteger(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt-now>30000)throw Error('Prior recovery snapshot not independently verified');
    return this.ctx.storage.transactionSync(()=>{const current=this.recoveryRestoreStatus(secret,projectId,recoveryId),j=current.journal;
      if(!j||j.phase!=='verified'||current.recovery.object_id!==rec.object_id||current.recovery.epoch!==rec.epoch||current.recovery.generation!==rec.generation||current.backupDigest!==status.backupDigest||j.bookmark_digest!==journal.bookmark_digest||j.verification_digest!==journal.verification_digest||JSON.stringify(readPriorRecoveryLineage(sql,projectId,rec,prior))!==lineageSerialized||Date.now()>=proof.expiresAt)throw Error('Prior recovery evidence changed');
      if(sql.exec("SELECT 1 FROM sqlite_schema WHERE type='trigger' AND tbl_name COLLATE NOCASE IN ('mapi_recovery_prior_snapshot_journal','mapi_recovery_prior_snapshot_lineage') LIMIT 1").toArray().length)throw Error('Prior recovery journal trigger denied');
      const args=[recoveryId,projectId,rec.epoch,rec.object_id,rec.generation,status.backupDigest,journal.bookmark_digest,journal.verification_digest,prior.recoveryId,prior.epoch,prior.generation,prior.scopeDigest,prior.stateDigest,proof.evidenceDigest];
      const existing=sql.exec('SELECT 1 FROM mapi_recovery_prior_snapshot_journal WHERE recovery_id=?',recoveryId).toArray().length;
      if(existing){if(!sql.exec('SELECT 1 FROM mapi_recovery_prior_snapshot_journal WHERE recovery_id=? AND project_id=? AND epoch=? AND object_id=? AND generation=? AND backup_digest=? AND bookmark_digest=? AND restore_digest=? AND prior_recovery_id=? AND prior_epoch=? AND prior_generation=? AND prior_scope_digest=? AND state_digest=? AND evidence_digest=?',...args).toArray().length)throw Error('Prior recovery journal conflict');}
      else sql.exec('INSERT INTO mapi_recovery_prior_snapshot_journal VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',...args);
      const lineageArgs=[recoveryId,projectId,lineageDigest,lineage.length,proof.evidenceDigest],lineageExists=sql.exec('SELECT 1 FROM mapi_recovery_prior_snapshot_lineage WHERE recovery_id=?',recoveryId).toArray().length;
      if(lineageExists){if(!sql.exec('SELECT 1 FROM mapi_recovery_prior_snapshot_lineage WHERE recovery_id=? AND project_id=? AND lineage_digest=? AND lineage_length=? AND evidence_digest=?',...lineageArgs).toArray().length)throw Error('Prior recovery lineage journal conflict');}
      else sql.exec('INSERT INTO mapi_recovery_prior_snapshot_lineage VALUES (?,?,?,?,?)',...lineageArgs);
      return {...request,evidenceDigest:proof.evidenceDigest,expiresAt:proof.expiresAt};
    });
  }

  async archiveStagingRecoveryCheckpoint(secret, projectId, recoveryId) {
    authorizeRelocation(this.env,secret);
    if(this.env.MAPI_LOCAL_TEST!=='1'||this.env.MAPI_RECOVERY_ARCHIVE_STAGING_ENABLED!=='1')throw Error('Recovery checkpoint archive is not enabled');
    const status=this.recoveryRestoreStatus(secret,projectId,recoveryId), scope=this.recoveryScopeStatus(secret,projectId,recoveryId);
    const rec=status.recovery, journal=status.journal;
    if(!journal||journal.phase!=='verified')throw Error('Recovery restore journal is incomplete');
    const proof=await this.env.NEXTGEN_APPLICATION.getByName(rec.object_name).stagingRecoveryCheckpoint(secret,projectId,recoveryId);
    if(!proof||proof.projectId!==projectId||proof.recoveryId!==recoveryId||proof.epoch!==rec.epoch||proof.objectId!==rec.object_id||proof.generation!==rec.generation||proof.scopeDigest!==scope.digest||
        ['sessions','attempts','handoffs','credentials'].some(k=>!Number.isSafeInteger(proof[k])||proof[k]<0))throw Error('Invalid recovery checkpoint attestation');
    return this.ctx.storage.transactionSync(()=>{
      const current=this.recoveryRestoreStatus(secret,projectId,recoveryId), anchored=this.recoveryScopeStatus(secret,projectId,recoveryId);
      if(!current.journal||current.journal.phase!=='verified'||current.recovery.object_id!==rec.object_id||current.recovery.epoch!==rec.epoch||current.recovery.generation!==rec.generation||current.backupDigest!==status.backupDigest||
          current.journal.bookmark_digest!==journal.bookmark_digest||current.journal.undo_digest!==journal.undo_digest||current.journal.verification_digest!==journal.verification_digest||anchored.digest!==scope.digest||anchored.count!==scope.count)throw Error('Recovery changed during checkpoint archive');
      const sql=this.ctx.storage.sql, args=[recoveryId,projectId,rec.epoch,rec.object_id,rec.generation,status.backupDigest,journal.bookmark_digest,journal.undo_digest,journal.verification_digest,scope.digest,proof.sessions,proof.attempts,proof.handoffs,proof.credentials];
      const existing=sql.exec('SELECT 1 FROM mapi_recovery_checkpoint_archive WHERE recovery_id=?',recoveryId).toArray().length;
      if(existing){
        if(!sql.exec('SELECT 1 FROM mapi_recovery_checkpoint_archive WHERE recovery_id=? AND project_id=? AND epoch=? AND object_id=? AND generation=? AND backup_digest=? AND bookmark_digest=? AND undo_digest=? AND verification_digest=? AND scope_digest=? AND sessions=? AND attempts=? AND handoffs=? AND credentials=?',...args).toArray().length)throw Error('Recovery checkpoint archive conflict');
      } else sql.exec('INSERT INTO mapi_recovery_checkpoint_archive VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',...args);
      return {recoveryId,scopeDigest:scope.digest,sessions:proof.sessions,attempts:proof.attempts,handoffs:proof.handoffs,credentials:proof.credentials};
    });
  }

  async reconcileStagingCredentials(secret, projectId, recoveryId) {
    authorizeRelocation(this.env,secret);
    if(this.env.MAPI_LOCAL_TEST!=='1'||this.env.MAPI_RECOVERY_CREDENTIAL_STAGING_ENABLED!=='1')throw Error('Recovery credential reconciliation is not enabled');
    const status=this.recoveryRestoreStatus(secret,projectId,recoveryId),scope=this.recoveryScopeStatus(secret,projectId,recoveryId),rec=status.recovery,journal=status.journal,sql=this.ctx.storage.sql;
    if(!journal||journal.phase!=='verified'||!sql.exec('SELECT 1 FROM mapi_recovery_checkpoint_archive WHERE recovery_id=? AND project_id=? AND epoch=? AND object_id=? AND generation=? AND backup_digest=? AND bookmark_digest=? AND undo_digest=? AND verification_digest=? AND scope_digest=?',recoveryId,projectId,rec.epoch,rec.object_id,rec.generation,status.backupDigest,journal.bookmark_digest,journal.undo_digest,journal.verification_digest,scope.digest).toArray().length)throw Error('Recovery checkpoint archive unavailable');
    if(!this.env.RECOVERY_CREDENTIAL_AUTHORITY||typeof this.env.RECOVERY_CREDENTIAL_AUTHORITY.verifyReconciliation!=='function')throw Error('Independent credential authority unavailable');
    const nonce=crypto.randomUUID(),request={version:1,nonce,projectId,recoveryId,epoch:rec.epoch,objectId:rec.object_id,generation:rec.generation,backupDigest:status.backupDigest,restoreDigest:journal.verification_digest,scopeDigest:scope.digest};
    const proof=await this.env.RECOVERY_CREDENTIAL_AUTHORITY.verifyReconciliation(request),now=Date.now();
    const claims=['storedCredentialsInvalidated','legacyCredentialsHandled','issuerGrantsReconciled','clientSecretsReconciled','replayStateReconciled','independentSourceVerified'];
    if(!proof||Object.keys(request).some(k=>proof[k]!==request[k])||claims.some(k=>proof[k]!==true)||typeof proof.inventoryDigest!=='string'||!/^[a-f0-9]{64}$/.test(proof.inventoryDigest)||typeof proof.evidenceDigest!=='string'||!/^[a-f0-9]{64}$/.test(proof.evidenceDigest)||
       !Number.isSafeInteger(now)||!Number.isSafeInteger(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt-now>30000)throw Error('Recovery credential reconciliation not verified');
    return this.ctx.storage.transactionSync(()=>{
      const current=this.recoveryRestoreStatus(secret,projectId,recoveryId),anchored=this.recoveryScopeStatus(secret,projectId,recoveryId),row=current.journal;
      if(!row||row.phase!=='verified'||current.recovery.object_id!==rec.object_id||current.recovery.epoch!==rec.epoch||current.recovery.generation!==rec.generation||current.backupDigest!==status.backupDigest||row.verification_digest!==journal.verification_digest||anchored.digest!==scope.digest||Date.now()>=proof.expiresAt||
          !sql.exec('SELECT 1 FROM mapi_recovery_checkpoint_archive WHERE recovery_id=? AND project_id=? AND epoch=? AND object_id=? AND generation=? AND backup_digest=? AND bookmark_digest=? AND undo_digest=? AND verification_digest=? AND scope_digest=?',recoveryId,projectId,rec.epoch,rec.object_id,rec.generation,status.backupDigest,journal.bookmark_digest,journal.undo_digest,journal.verification_digest,scope.digest).toArray().length)throw Error('Recovery changed during credential reconciliation');
      const args=[recoveryId,projectId,rec.epoch,rec.object_id,rec.generation,status.backupDigest,journal.verification_digest,scope.digest,proof.inventoryDigest,proof.evidenceDigest];
      if(sql.exec('SELECT 1 FROM mapi_recovery_credential_evidence WHERE recovery_id=?',recoveryId).toArray().length){
        if(!sql.exec('SELECT 1 FROM mapi_recovery_credential_evidence WHERE recovery_id=? AND project_id=? AND epoch=? AND object_id=? AND generation=? AND backup_digest=? AND restore_digest=? AND scope_digest=? AND inventory_digest=? AND evidence_digest=?',...args).toArray().length)throw Error('Recovery credential evidence changed');
      } else sql.exec('INSERT INTO mapi_recovery_credential_evidence VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',...args);
      return {inventoryDigest:proof.inventoryDigest,evidenceDigest:proof.evidenceDigest};
    });
  }

  // Reopening is available only in synthetic staging. A production authority,
  // independent drain and complete consumer integration are not configured.
  async stagingRecoveryReopenStatus(secret, projectId, recoveryId, requireIntent=true) {
    authorizeRelocation(this.env,secret);
    if(this.env.MAPI_LOCAL_TEST!=='1'||this.env.MAPI_RECOVERY_REOPEN_STAGING_ENABLED!=='1')throw Error('Recovery reopening is not enabled');
    const status=this.recoveryRestoreStatus(secret,projectId,recoveryId),scope=this.recoveryScopeStatus(secret,projectId,recoveryId),rec=status.recovery,journal=status.journal,sql=this.ctx.storage.sql;
    if(!journal||journal.phase!=='verified')throw Error('Recovery restore has not been verified');
    const rp=await this.assertRecoveryRPEvidence(secret,projectId,recoveryId),cred=recoveryCredentialEvidence(sql,recoveryId);
    if(!cred||cred.project_id!==projectId||cred.epoch!==rec.epoch||cred.object_id!==rec.object_id||cred.generation!==rec.generation||cred.backup_digest!==status.backupDigest||cred.restore_digest!==journal.verification_digest||cred.scope_digest!==scope.digest||
       typeof cred.inventory_digest!=='string'||!/^[a-f0-9]{64}$/.test(cred.inventory_digest)||typeof cred.evidence_digest!=='string'||!/^[a-f0-9]{64}$/.test(cred.evidence_digest)||
       !sql.exec('SELECT 1 FROM mapi_recovery_checkpoint_archive WHERE recovery_id=? AND project_id=? AND epoch=? AND object_id=? AND generation=? AND backup_digest=? AND bookmark_digest=? AND undo_digest=? AND verification_digest=? AND scope_digest=?',recoveryId,projectId,rec.epoch,rec.object_id,rec.generation,status.backupDigest,journal.bookmark_digest,journal.undo_digest,journal.verification_digest,scope.digest).toArray().length)throw Error('Recovery reconciliation evidence unavailable');
    const intent=recoveryReopenIntent(sql,projectId);
    if(requireIntent&&!intent)throw Error('Recovery reopen not prepared');
    if(intent&&(intent.recovery_id!==recoveryId||intent.epoch!==rec.epoch||intent.object_id!==rec.object_id||intent.generation!==rec.generation||intent.backup_digest!==status.backupDigest||intent.rp_digest!==rp.inventoryDigest||intent.credential_digest!==cred.evidence_digest))throw Error('Recovery reopen intent mismatch');
    return {recovery:rec,backupDigest:status.backupDigest,scopeDigest:scope.digest,rpDigest:rp.inventoryDigest,rpAuthorityDigest:rp.authorityDigest,rpValidUntil:rp.validUntil,credentialDigest:cred.evidence_digest,intent:!!intent};
  }

  async prepareStagingRecoveryReopen(secret, projectId, recoveryId) {
    const status=await this.stagingRecoveryReopenStatus(secret,projectId,recoveryId,false),rec=status.recovery;
    if(!this.env.RECOVERY_RELEASE_AUTHORITY||typeof this.env.RECOVERY_RELEASE_AUTHORITY.verifyReopen!=='function')throw Error('Independent recovery release authority unavailable');
    const nonce=crypto.randomUUID(),request={version:1,nonce,projectId,recoveryId,epoch:rec.epoch,objectId:rec.object_id,generation:rec.generation,backupDigest:status.backupDigest,scopeDigest:status.scopeDigest,rpDigest:status.rpDigest,credentialDigest:status.credentialDigest};
    const proof=await this.env.RECOVERY_RELEASE_AUTHORITY.verifyReopen(request),now=Date.now();
    if(!proof||Object.keys(request).some(k=>proof[k]!==request[k])||proof.rpBarriersHeld!==true||proof.credentialsVerified!==true||proof.epochDeployed!==true||proof.writersDrained!==true||proof.cutoverAuthorized!==true||
       !Number.isSafeInteger(now)||!Number.isSafeInteger(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt-now>30000)throw Error('Recovery reopening preconditions not verified');
    const fresh=await this.stagingRecoveryReopenStatus(secret,projectId,recoveryId,false);
    if(fresh.recovery.epoch!==rec.epoch||fresh.recovery.object_id!==rec.object_id||fresh.recovery.generation!==rec.generation||fresh.backupDigest!==status.backupDigest||fresh.scopeDigest!==status.scopeDigest||fresh.rpDigest!==status.rpDigest||fresh.rpAuthorityDigest!==status.rpAuthorityDigest||fresh.credentialDigest!==status.credentialDigest||Date.now()>=proof.expiresAt)throw Error('Recovery changed during reopening verification');
    return this.ctx.storage.transactionSync(()=>{
      const sql=this.ctx.storage.sql,current=this.recoveryRestoreStatus(secret,projectId,recoveryId),rp=recoveryRPEvidence(sql,projectId),cred=recoveryCredentialEvidence(sql,recoveryId);
      if(!current.journal||current.journal.phase!=='verified'||current.recovery.epoch!==rec.epoch||current.recovery.object_id!==rec.object_id||current.recovery.generation!==rec.generation||current.backupDigest!==status.backupDigest||
          !rp||rp.inventory_digest!==status.rpDigest||rp.authority_digest!==status.rpAuthorityDigest||rp.backup_digest!==status.backupDigest||rp.valid_until<=Date.now()||!cred||cred.evidence_digest!==status.credentialDigest||Date.now()>=proof.expiresAt)throw Error('Recovery changed before reopening intent');
      const args=[projectId,recoveryId,rec.epoch,rec.object_id,rec.generation,status.backupDigest,status.rpDigest,status.credentialDigest];
      const prior=recoveryReopenIntent(sql,projectId);
      if(prior){if(prior.recovery_id!==recoveryId||prior.epoch!==rec.epoch||prior.object_id!==rec.object_id||prior.generation!==rec.generation||prior.backup_digest!==status.backupDigest||prior.rp_digest!==status.rpDigest||prior.credential_digest!==status.credentialDigest)throw Error('Recovery reopen intent mismatch');}
      else sql.exec('INSERT INTO mapi_recovery_reopen_intent VALUES (?, ?, ?, ?, ?, ?, ?, ?)',...args);
      return {...status,expiresAt:proof.expiresAt,intent:true};
    });
  }

  stagingRecoveryCompletion(secret, projectId, recoveryId) {
    authorizeRelocation(this.env,secret);
    if(this.env.MAPI_LOCAL_TEST!=='1'||this.env.MAPI_RECOVERY_REOPEN_STAGING_ENABLED!=='1')throw Error('Recovery reopening is not enabled');
    const sql=this.ctx.storage.sql,row=sql.exec(`SELECT
      CASE WHEN typeof(origin)='text' AND length(CAST(origin AS BLOB))<=2048 THEN origin END AS origin,
      CASE WHEN typeof(object_name)='text' AND length(CAST(object_name AS BLOB))<=256 THEN object_name END AS object_name,
      CASE WHEN typeof(object_id)='text' AND length(CAST(object_id AS BLOB))<=64 THEN object_id END AS object_id,
      CASE WHEN typeof(epoch)='text' AND length(CAST(epoch AS BLOB))<=128 THEN epoch END AS epoch,
      CASE WHEN typeof(generation)='integer' THEN generation ELSE -1 END AS generation
      FROM mapi_recovery_completion WHERE recovery_id=? AND project_id=?`,recoveryId,projectId).toArray()[0];
    if(!row)return null;
    if(typeof row.origin!=='string'||typeof row.object_name!=='string'||typeof row.object_id!=='string'||!/^[a-f0-9]{64}$/.test(row.object_id)||typeof row.epoch!=='string'||!row.epoch||!Number.isSafeInteger(row.generation)||row.generation<2)throw Error('Invalid recovery completion');
    const route=this.resolve(row.origin),deployment=sql.exec('SELECT 1 FROM mapi_recovery_epoch_deployments WHERE object_id=? AND epoch=?',row.object_id,row.epoch).toArray().length;
    if(!route||route.state!=='active'||route.project_id!==projectId||route.object_name!==row.object_name||route.generation!==row.generation||!deployment)throw Error('Recovery completion route mismatch');
    return {done:true,epoch:row.epoch,generation:row.generation};
  }

  stagingRecoveryArchivedActivation(secret, projectId, marker) {
    authorizeRelocation(this.env,secret);
    if(this.env.MAPI_LOCAL_TEST!=='1'||this.env.MAPI_RECOVERY_REOPEN_STAGING_ENABLED!=='1')throw Error('Recovery reopening is not enabled');
    if(!marker||typeof marker.recoveryId!=='string'||marker.recoveryId.length>128||typeof marker.epoch!=='string'||marker.epoch.length>128||typeof marker.objectId!=='string'||!/^[a-f0-9]{64}$/.test(marker.objectId)||!Number.isSafeInteger(marker.generation)||marker.generation<2||
       ['scopeDigest','backupDigest','rpDigest','credentialDigest'].some(k=>typeof marker[k]!=='string'||!/^[a-f0-9]{64}$/.test(marker[k])))throw Error('Invalid archived recovery activation');
    const sql=this.ctx.storage.sql;
    return !!sql.exec('SELECT 1 FROM mapi_recovery_completion WHERE recovery_id=? AND project_id=? AND epoch=? AND object_id=? AND generation=? AND scope_digest=? AND backup_digest=? AND rp_digest=? AND credential_digest=?',marker.recoveryId,projectId,marker.epoch,marker.objectId,marker.generation,marker.scopeDigest,marker.backupDigest,marker.rpDigest,marker.credentialDigest).toArray().length &&
      !!sql.exec('SELECT 1 FROM mapi_recovery_checkpoint_archive WHERE recovery_id=? AND project_id=? AND epoch=? AND object_id=? AND generation=? AND scope_digest=? AND backup_digest=?',marker.recoveryId,projectId,marker.epoch,marker.objectId,marker.generation-1,marker.scopeDigest,marker.backupDigest).toArray().length;
  }

  async finalizeStagingRecovery(secret, projectId, recoveryId) {
    const completed=this.stagingRecoveryCompletion(secret,projectId,recoveryId);if(completed)return completed;
    const configuredKey=this.env.MAPI_RECOVERY_RP_INVENTORY_KEY;
    const prepared=await this.prepareStagingRecoveryReopen(secret,projectId,recoveryId),rec=prepared.recovery;
    const activation=await this.env.NEXTGEN_APPLICATION.getByName(rec.object_name).stagingRecoveryActivation(secret,projectId,recoveryId);
    if(!activation||activation.projectId!==projectId||activation.recoveryId!==recoveryId||activation.epoch!==rec.epoch||activation.objectId!==rec.object_id||activation.generation!==rec.generation+1||activation.scopeDigest!==prepared.scopeDigest||activation.backupDigest!==prepared.backupDigest||activation.rpDigest!==prepared.rpDigest||activation.credentialDigest!==prepared.credentialDigest)throw Error('Recovery owner activation mismatch');
    return this.ctx.storage.transactionSync(()=>{
      const already=this.stagingRecoveryCompletion(secret,projectId,recoveryId);if(already)return already;
      const sql=this.ctx.storage.sql,status=this.recoveryRestoreStatus(secret,projectId,recoveryId),scope=this.recoveryScopeStatus(secret,projectId,recoveryId),rp=recoveryRPEvidence(sql,projectId),cred=recoveryCredentialEvidence(sql,recoveryId),intent=recoveryReopenIntent(sql,projectId),now=Date.now();
      if(this.env.MAPI_RECOVERY_RP_EVIDENCE_ENABLED!=='1'||this.env.MAPI_RECOVERY_RP_INVENTORY_KEY!==configuredKey||!status.journal||status.journal.phase!=='verified'||status.recovery.epoch!==rec.epoch||status.recovery.object_id!==rec.object_id||status.recovery.generation!==rec.generation||status.backupDigest!==prepared.backupDigest||scope.digest!==prepared.scopeDigest||
         !rp||rp.inventory_digest!==prepared.rpDigest||rp.authority_digest!==prepared.rpAuthorityDigest||rp.backup_digest!==prepared.backupDigest||!Number.isSafeInteger(rp.valid_until)||rp.valid_until<=now||!cred||cred.evidence_digest!==prepared.credentialDigest||!intent||intent.recovery_id!==recoveryId||intent.epoch!==rec.epoch||intent.object_id!==rec.object_id||intent.generation!==rec.generation||intent.backup_digest!==prepared.backupDigest||intent.rp_digest!==prepared.rpDigest||intent.credential_digest!==prepared.credentialDigest||now>=prepared.expiresAt)throw Error('Recovery changed before atomic reopening');
      if(sql.exec("SELECT 1 FROM sqlite_schema WHERE type='trigger' AND tbl_name IN ('project_routes','mapi_recovery_completion','mapi_recovery_scope_progress','mapi_recovery_rp_evidence','mapi_recovery_restore_journal','mapi_recovery_backup_context','mapi_recovery_security_context','mapi_recovery_reopen_intent','mapi_recovery_intents','mapi_project_recoveries') LIMIT 1").toArray().length)throw Error('Recovery route trigger denied');
      sql.exec('INSERT INTO mapi_recovery_completion VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',recoveryId,projectId,rec.origin,rec.object_name,rec.object_id,rec.generation+1,rec.epoch,rec.clock_highwater,rec.clock_kind,scope.digest,prepared.backupDigest,prepared.rpDigest,prepared.rpAuthorityDigest,rp.valid_until,prepared.credentialDigest);
      sql.exec("UPDATE project_routes SET generation=? WHERE project_id=? AND origin=? AND object_name=? AND generation=? AND state='active'",rec.generation+1,projectId,rec.origin,rec.object_name,rec.generation);
      if(sql.exec('SELECT changes() AS n').one().n!==1)throw Error('Recovery route cutover failed');
      for(const table of ['mapi_recovery_scope_progress','mapi_recovery_rp_evidence','mapi_recovery_restore_journal','mapi_recovery_backup_context','mapi_recovery_security_context','mapi_recovery_reopen_intent','mapi_recovery_intents','mapi_project_recoveries']) {
        sql.exec(`DELETE FROM ${table} WHERE project_id=? AND recovery_id=?`,projectId,recoveryId);
        if(sql.exec('SELECT changes() AS n').one().n!==1)throw Error('Recovery transition cleanup failed');
      }
      const route=this.resolve(rec.origin);
      if(!route||route.state!=='active'||route.project_id!==projectId||route.object_name!==rec.object_name||route.generation!==rec.generation+1)throw Error('Recovery route postcondition failed');
      const completion=this.stagingRecoveryCompletion(secret,projectId,recoveryId);
      if(!completion||completion.epoch!==rec.epoch||completion.generation!==rec.generation+1)throw Error('Recovery completion postcondition failed');
      return completion;
    });
  }

  // A separate inventory authority and all listed RPs must sign the same
  // recovery-specific barrier. Recording evidence does not reopen the route.
  async recordRecoveryRPEvidence(secret, projectId, recoveryId, evidence) {
    authorizeRelocation(this.env, secret);
    if (this.env.MAPI_RECOVERY_RP_EVIDENCE_ENABLED !== '1' || typeof this.env.MAPI_RECOVERY_RP_INVENTORY_KEY !== 'string') throw new Error('Recovery relying-party authority unavailable');
    const status = this.recoveryScopeStatus(secret, projectId, recoveryId), rec = status.recovery;
    const sql = this.ctx.storage.sql;
    const security = recoverySecurity(sql,projectId);
    if (!security || security.recovery_id !== recoveryId || security.epoch !== rec.epoch || security.object_id !== rec.object_id || security.generation !== rec.generation) throw new Error('Recovery security context missing');
    const backup=recoveryBackup(sql,projectId);
    if (!backup || backup.recovery_id!==recoveryId || backup.epoch!==rec.epoch || backup.object_id!==rec.object_id || backup.generation!==rec.generation || typeof backup.backup_digest!=='string' || !/^[a-f0-9]{64}$/.test(backup.backup_digest)) throw new Error('Recovery backup context missing');
    const issuer = `${rec.origin}/oauth/${projectId}`;
    if (this.env.HYDRA_ISSUER !== issuer) throw new Error('Recovery issuer mismatch');
    const configuredKey = this.env.MAPI_RECOVERY_RP_INVENTORY_KEY;
    let inventoryKey;
    try { inventoryKey = JSON.parse(configuredKey); } catch { throw new Error('Recovery relying-party authority unavailable'); }
    const context = {projectId,recoveryId,epoch:rec.epoch,objectId:rec.object_id,generation:rec.generation,issuer,closedAt:security.closed_at,backupDigest:backup.backup_digest};
    const proof = await verifyRecoveryRelyingParties({context,inventory:evidence?.inventory,signature:evidence?.signature,receipts:evidence?.receipts,inventoryKey});
    return this.ctx.storage.transactionSync(() => {
      const current=this.recoveryScopeStatus(secret,projectId,recoveryId).recovery;
      const state=recoverySecurity(sql,projectId);
      const currentBackup=recoveryBackup(sql,projectId);
      const route=this.resolve(rec.origin);
      if (this.env.MAPI_RECOVERY_RP_EVIDENCE_ENABLED!=='1' || this.env.MAPI_RECOVERY_RP_INVENTORY_KEY!==configuredKey || this.env.HYDRA_ISSUER!==issuer ||
          !state || state.recovery_id!==recoveryId || state.epoch!==rec.epoch || state.object_id!==rec.object_id || state.generation!==rec.generation || state.closed_at!==security.closed_at ||
          !currentBackup || currentBackup.recovery_id!==recoveryId || currentBackup.epoch!==rec.epoch || currentBackup.object_id!==rec.object_id || currentBackup.generation!==rec.generation || currentBackup.backup_digest!==backup.backup_digest ||
          !route || route.state!=='recovering' || route.project_id!==projectId || route.object_name!==rec.object_name || route.generation!==rec.generation ||
          current.epoch!==rec.epoch || current.object_id!==rec.object_id || current.generation!==rec.generation || current.origin!==rec.origin || proof.validUntil<=Date.now()) throw new Error('Recovery changed during relying-party verification');
      const prior=recoveryRPEvidence(sql,projectId);
      if (prior && (prior.recovery_id!==recoveryId || prior.epoch!==rec.epoch || prior.object_id!==rec.object_id || prior.generation!==rec.generation || prior.inventory_digest!==proof.inventoryDigest || prior.authority_digest!==proof.authorityDigest || prior.backup_digest!==backup.backup_digest || prior.consumer_count!==proof.consumerCount)) throw new Error('Recovery consumer inventory changed');
      const now=Date.now();
      sql.exec('INSERT INTO mapi_recovery_rp_evidence VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(project_id) DO UPDATE SET valid_until=excluded.valid_until, verified_at=excluded.verified_at',projectId,recoveryId,rec.epoch,rec.object_id,rec.generation,proof.inventoryDigest,proof.authorityDigest,backup.backup_digest,proof.consumerCount,proof.validUntil,now);
      return {...proof,verifiedAt:now};
    });
  }

  async assertRecoveryRPEvidence(secret, projectId, recoveryId) {
    authorizeRelocation(this.env, secret);
    if (this.env.MAPI_RECOVERY_RP_EVIDENCE_ENABLED !== '1' || typeof this.env.MAPI_RECOVERY_RP_INVENTORY_KEY !== 'string') throw new Error('Recovery relying-party authority unavailable');
    const configuredKey=this.env.MAPI_RECOVERY_RP_INVENTORY_KEY;
    let key; try { key=JSON.parse(configuredKey); } catch { throw new Error('Recovery relying-party authority unavailable'); }
    const authorityDigest=await recoveryInventoryAuthorityDigest(key);
    return this.ctx.storage.transactionSync(() => {
      const rec=this.recoveryScopeStatus(secret,projectId,recoveryId).recovery;
      const sql=this.ctx.storage.sql, now=Date.now();
      const state=recoverySecurity(sql,projectId);
      const proof=recoveryRPEvidence(sql,projectId);
      const backup=recoveryBackup(sql,projectId);
      const route=this.resolve(rec.origin);
      if (this.env.MAPI_RECOVERY_RP_EVIDENCE_ENABLED!=='1' || this.env.MAPI_RECOVERY_RP_INVENTORY_KEY!==configuredKey || !Number.isSafeInteger(now) || !state || state.recovery_id!==recoveryId || state.epoch!==rec.epoch || state.object_id!==rec.object_id || state.generation!==rec.generation || !Number.isSafeInteger(state.closed_at) || state.closed_at<0 ||
          !route || route.state!=='recovering' || route.project_id!==projectId || route.object_name!==rec.object_name || route.generation!==rec.generation ||
          !backup || backup.recovery_id!==recoveryId || backup.epoch!==rec.epoch || backup.object_id!==rec.object_id || backup.generation!==rec.generation || typeof backup.backup_digest!=='string' || !/^[a-f0-9]{64}$/.test(backup.backup_digest) ||
          !proof || proof.recovery_id!==recoveryId || proof.epoch!==rec.epoch || proof.object_id!==rec.object_id || proof.generation!==rec.generation ||
          proof.authority_digest!==authorityDigest || proof.backup_digest!==backup.backup_digest || typeof proof.inventory_digest!=='string' || !/^[a-f0-9]{64}$/.test(proof.inventory_digest) || !Number.isSafeInteger(proof.consumer_count) || proof.consumer_count<1 || proof.consumer_count>128 ||
          !Number.isSafeInteger(proof.valid_until) || proof.valid_until<=now || !Number.isSafeInteger(proof.verified_at) || proof.verified_at<state.closed_at || proof.verified_at>now || proof.valid_until-proof.verified_at>15*60*1000 ||
          this.env.HYDRA_ISSUER!==`${rec.origin}/oauth/${projectId}`) throw new Error('Recovery relying-party evidence is unavailable or expired');
      return {inventoryDigest:proof.inventory_digest,authorityDigest,consumerCount:proof.consumer_count,validUntil:proof.valid_until,verifiedAt:proof.verified_at};
    });
  }

  recoveryScopeSnapshot(secret, projectId, recoveryId, cursor = null) {
    authorizeRelocation(this.env, secret);
    const recovery = this.recoveryStatus(secret, projectId);
    const progress = this.ctx.storage.sql.exec('SELECT * FROM mapi_recovery_scope_progress WHERE project_id = ?', projectId).toArray()[0];
    if (!recovery || recovery.recovery_id !== recoveryId || recovery.phase !== 'anchored' || recovery.clock_kind !== 'revision') throw new Error('Recovery scope anchor is incomplete');
    validateRecoveryScopeCheckpoint(progress, projectId, recoveryId, this.ctx.storage.sql);
    if (progress.done !== 1) throw new Error('Recovery scope anchor is incomplete');
    return assertRecoveryEnvelope({ recovery: { object_id: recovery.object_id, epoch: recovery.epoch, generation: recovery.generation, clock_highwater: recovery.clock_highwater }, count: progress.row_count, digest: progress.digest, page: readAnchoredRecoveryScopes(this.ctx.storage.sql, recoveryId, projectId, cursor) });
  }

  async beginRelocation(secret, origin, projectId, moveId) {
    authorizeRelocation(this.env, secret);
    origin = canonicalOrigin(origin);
    const route = this.resolve(origin);
    if (!route || route.project_id !== projectId) throw new Error("Project route mismatch");
    const existing = this.ctx.storage.sql.exec("SELECT * FROM mapi_route_moves WHERE project_id = ?", projectId).toArray()[0];
    if (existing?.phase === "moving") {
      this.relocationStatus(secret, projectId);
      if (existing.move_id !== moveId || existing.source_object !== route.object_name || existing.generation !== route.generation) throw new Error("Conflicting move");
      return existing;
    }
    if (existing?.phase === "committed") {
      if (existing.move_id === moveId && route.object_name === existing.destination_object && route.generation === existing.generation + 1) return this.relocationStatus(secret, projectId).move;
      const complete = this.ctx.storage.sql.exec("SELECT 1 FROM mapi_move_completion WHERE project_id = ? AND move_id = ?", projectId, existing.move_id).toArray()[0];
      if (!complete) throw new Error("Previous move has not been finalized");
    }
    if (route.state !== "active") throw new Error("Project route is not active");
    // The destination needs the next exact generation. Reject exhaustion
    // before recording an intent or asking the current owner to freeze.
    if (!Number.isSafeInteger(route.generation) || route.generation < 1 || route.generation >= Number.MAX_SAFE_INTEGER) throw new Error("Project generation cannot advance");
    const intent = this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql;
      const current = this.resolve(origin);
      if (!current || current.state !== "active" || current.project_id !== projectId || current.object_name !== route.object_name || current.generation !== route.generation) throw new Error("Project route changed before relocation intent");
      if (sql.exec("SELECT 1 FROM mapi_recovery_intents WHERE project_id = ?", projectId).toArray().length) throw new Error("Project recovery is pending");
      if (sql.exec("SELECT 1 FROM mapi_schema_migrations WHERE project_id = ? AND phase <> 'complete'", projectId).toArray().length) throw new Error('Project schema migration is pending');
      const prior = sql.exec("SELECT * FROM mapi_move_intents WHERE project_id = ?", projectId).toArray()[0];
      if (prior) {
        if (prior.move_id !== moveId || prior.origin !== origin || prior.source_object !== route.object_name || prior.generation !== route.generation) throw new Error("Conflicting relocation intent");
        return prior;
      }
      if (!validNewRelocationMoveId(moveId)) throw new Error("Invalid move ID");
      if (sql.exec("SELECT 1 FROM mapi_route_move_ids WHERE move_id = ?", moveId).toArray().length) throw new Error("Move ID already used");
      let destination;
      for (let attempt = 0; attempt < 8; attempt++) {
        const candidate = this.moveDestinationCandidate();
        if (typeof candidate !== "string" || !candidate.startsWith("project:") || candidate.length > 256) throw new Error("Invalid relocation destination");
        if (!sql.exec("SELECT 1 FROM project_routes WHERE object_name = ?", candidate).toArray().length &&
            !sql.exec("SELECT 1 FROM mapi_move_intents WHERE destination_object = ?", candidate).toArray().length &&
            !sql.exec("SELECT 1 FROM mapi_route_move_objects WHERE object_name = ?", candidate).toArray().length) { destination = candidate; break; }
      }
      if (!destination) throw new Error("Could not allocate relocation destination");
      sql.exec("INSERT INTO mapi_move_intents VALUES (?, ?, ?, ?, ?, ?)", projectId, moveId, origin, route.object_name, destination, route.generation);
      return sql.exec("SELECT * FROM mapi_move_intents WHERE project_id = ?", projectId).one();
    });
    const sourceRoute = { projectId, origin, objectName: route.object_name, generation: route.generation };
    const namespace = this.env.NEXTGEN_APPLICATION;
    const capabilities = await Promise.all([
      namespace.getByName(route.object_name).relocationCapabilities(secret),
      namespace.getByName(intent.destination_object).relocationCapabilities(secret),
    ]);
    if (capabilities.some(value => value?.chunkVersion !== RELOCATION_CHUNK_VERSION || value?.reconciliationVersion !== RELOCATION_RECONCILIATION_VERSION)) throw new Error("Relocation owner version mismatch");
    const beforeFreeze = this.relocationStatus(secret, projectId);
    if (!beforeFreeze.route || beforeFreeze.route.state !== 'active' || beforeFreeze.route.object_name !== route.object_name || beforeFreeze.route.generation !== route.generation || beforeFreeze.intent?.move_id !== moveId || beforeFreeze.intent.destination_object !== intent.destination_object) throw new Error('Relocation changed before source freeze');
    const proof = await namespace.getByName(route.object_name).preFreezeRelocation(secret, sourceRoute, moveId);
    if (proof?.state !== "frozen" || proof.projectId !== projectId || proof.origin !== origin || proof.objectName !== route.object_name || proof.generation !== route.generation || proof.moveId !== moveId || proof.objectId !== namespace.idFromName(route.object_name).toString()) throw new Error("Source freeze attestation mismatch");
    const latest = this.relocationStatus(secret, projectId);
    if (latest.move?.phase === "moving" && latest.move.move_id === moveId && latest.move.source_object === route.object_name && latest.move.generation === route.generation && latest.move.destination_object === intent.destination_object) return latest.move;
    const current = this.resolve(origin);
    if (!current || current.state !== "active" || current.project_id !== projectId || current.object_name !== route.object_name || current.generation !== route.generation) throw new Error("Project route changed during source freeze");
    if (!latest.intent || latest.intent.move_id !== moveId || latest.intent.destination_object !== intent.destination_object) throw new Error("Relocation intent changed during source freeze");
    return beginRegistryMove(this.ctx.storage, projectId, route.object_name, intent.destination_object, route.generation, moveId);
  }

  async relocationProofs(secret, projectId, moveId) {
    authorizeRelocation(this.env, secret);
    const { route, move } = this.relocationStatus(secret, projectId);
    if (!route || move?.phase !== "moving" || move.move_id !== moveId ||
        move.source_object !== route.object_name || move.generation !== route.generation) throw new Error("Stale relocation");
    const namespace = this.env.NEXTGEN_APPLICATION;
    const [source, destination] = await Promise.all([
      namespace.getByName(move.source_object).relocationAttestation(secret, projectId),
      namespace.getByName(move.destination_object).relocationAttestation(secret, projectId),
    ]);
    const current = this.relocationStatus(secret, projectId);
    if (current.move?.phase !== "moving" || current.move.move_id !== moveId ||
        current.route?.object_name !== move.source_object || current.route.generation !== move.generation ||
        source?.project_id !== projectId || source.object_name !== move.source_object || source.generation !== move.generation || source.state !== "frozen" || source.move_id !== moveId || !validRelocationDigest(source.digest) ||
        destination?.project_id !== projectId || destination.object_name !== move.destination_object || destination.generation !== move.generation + 1 || destination.state !== "staged" || destination.move_id !== moveId || destination.digest !== source.digest) throw new Error("Relocation attestations do not match");
    return { source, destination };
  }

  // Advance one bounded source payload and destination receipt per call.
  async verifyRelocationHistory(secret, projectId, moveId) {
    authorizeRelocation(this.env, secret);
    const initial = this.relocationStatus(secret, projectId);
    const move = initial.move;
    const assertCurrent = () => {
      const current = this.relocationStatus(secret, projectId);
      if (current.move?.phase !== 'moving' || current.move.move_id !== moveId || current.move.source_object !== move.source_object || current.move.destination_object !== move.destination_object || current.move.generation !== move.generation || current.route?.object_name !== move.source_object || current.route.generation !== move.generation || current.route.project_id !== projectId) throw new Error('Stale relocation');
    };
    if (!move || move.phase !== 'moving' || move.move_id !== moveId || !initial.route || initial.route.object_name !== move.source_object || initial.route.generation !== move.generation) throw new Error('Stale relocation');
    const identity = { projectId, moveId, sourceObject: move.source_object, destinationObject: move.destination_object, generation: move.generation };
    const proofs = await this.relocationProofs(secret, projectId, moveId);
    const digest = proofs.source.digest;
    const namespace = this.env.NEXTGEN_APPLICATION;
    const source = namespace.getByName(move.source_object), destination = namespace.getByName(move.destination_object);
    const [a, b] = await Promise.all([source.relocationSourceHistoryStatus(secret, projectId, moveId, digest), destination.relocationDestinationHistoryStatus(secret, projectId, moveId, digest)]);
    if (!Number.isSafeInteger(a?.total) || a.total < 1 || b?.total !== a.total || a.digest !== digest || b.digest !== digest) throw new Error('Transfer history status mismatch');
    const checkpoint = this.ctx.storage.transactionSync(() => {
      assertCurrent();
      return initializeHistoryCheckpoint(this.ctx.storage.sql, identity, a.total, digest);
    });
    if (checkpoint.complete) return { done: true, nextIndex: checkpoint.next, total: a.total };
    const [s, d] = await Promise.all([source.relocationSourceHistory(secret, projectId, moveId, digest, checkpoint.next), destination.relocationDestinationHistory(secret, projectId, moveId, digest, checkpoint.next)]);
    const last = checkpoint.next === a.total - 1;
    if (s?.total !== a.total || d?.total !== a.total || s.digest !== digest || d.digest !== digest || s.index !== checkpoint.next || d.index !== checkpoint.next || s.previous !== checkpoint.chain || s.done !== last || !validRelocationDigest(s.chunkDigest) || d.chunkDigest !== s.chunkDigest || (last && s.chunkDigest !== digest)) throw new Error('Transfer history page mismatch');
    const currentProofs = await this.relocationProofs(secret, projectId, moveId);
    if (currentProofs.source.digest !== digest || currentProofs.destination.digest !== digest) throw new Error('Transfer history owner proof changed');
    return this.ctx.storage.transactionSync(() => {
      assertCurrent();
      const current = readHistoryCheckpoint(this.ctx.storage.sql, identity, a.total, digest);
      if (!current || current.next !== checkpoint.next || current.chain !== checkpoint.chain || current.complete !== checkpoint.complete) throw new Error('Transfer history checkpoint changed; retry');
      const updated = advanceHistoryCheckpoint(this.ctx.storage.sql, identity, a.total, digest, checkpoint, s.chunkDigest);
      return { done: !!updated.complete, nextIndex: updated.next, total: a.total };
    });
  }

  // The registry chooses both owners, the table and cursor, and durably
  // checkpoints each bounded comparison. Callers cannot supply evidence.
  async reconcileRelocation(secret, projectId, moveId) {
    authorizeRelocation(this.env, secret);
    const { route, move } = this.relocationStatus(secret, projectId);
    if (!route || move?.phase !== "moving" || move.move_id !== moveId || route.object_name !== move.source_object || route.generation !== move.generation) throw new Error("Stale relocation");
    const namespace = this.env.NEXTGEN_APPLICATION;
    const source = namespace.getByName(move.source_object), destination = namespace.getByName(move.destination_object);
    const manifest = await source.relocationManifest(secret, projectId, moveId);
    const tables = JSON.stringify(manifest.tables);
    const checkpoint = this.ctx.storage.transactionSync(() => {
      const current = this.relocationStatus(secret, projectId);
      if (current.move?.phase !== "moving" || current.move.move_id !== moveId || current.route?.object_name !== move.source_object || current.route.generation !== move.generation) throw new Error("Stale relocation");
      const sql = this.ctx.storage.sql;
      const row = sql.exec("SELECT * FROM mapi_move_reconciliation WHERE project_id = ?", projectId).toArray()[0];
      if (row && (row.move_id !== moveId || row.tables !== tables)) throw new Error("Reconciliation manifest mismatch");
      if (row && row.journal_version !== RELOCATION_RECONCILIATION_VERSION) throw new Error("Legacy reconciliation requires manual review");
      if (!row) {
        sql.exec("INSERT INTO mapi_move_reconciliation (project_id, move_id, tables, table_index, cursor, journal_version) VALUES (?, ?, ?, 0, NULL, ?)", projectId, moveId, tables, RELOCATION_RECONCILIATION_VERSION);
        sql.exec("INSERT INTO mapi_move_journals VALUES (?, ?, 0)", moveId, projectId);
      }
      return row ?? { table_index: 0, cursor: null, journal_version: RELOCATION_RECONCILIATION_VERSION };
    });
    if (checkpoint.table_index === manifest.tables.length) {
      if (!currentReconciliation(this.ctx.storage.sql, projectId, moveId)) throw new Error("Reconciliation is incomplete");
      return { done: true, tableIndex: checkpoint.table_index };
    }
    if (checkpoint.table_index > manifest.tables.length) throw new Error("Invalid reconciliation checkpoint");
    const table = manifest.tables[checkpoint.table_index], cursor = checkpoint.cursor === null ? null : JSON.parse(checkpoint.cursor);
    const [a, b] = await Promise.all([source.relocationReconcile(secret, projectId, moveId, table, cursor), destination.relocationReconcile(secret, projectId, moveId, table, cursor)]);
    if (a?.guardVersion !== RELOCATION_RECONCILIATION_VERSION || b?.guardVersion !== RELOCATION_RECONCILIATION_VERSION) throw new Error("Relocation owner guard version mismatch");
    validateReconciliationPage(a, cursor);
    validateReconciliationPage(b, cursor);
    if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`Reconciliation failed for ${table}`);
    return this.ctx.storage.transactionSync(() => {
      const current = this.relocationStatus(secret, projectId);
      if (current.move?.phase !== "moving" || current.move.move_id !== moveId || current.route?.object_name !== move.source_object || current.route.generation !== move.generation) throw new Error("Stale relocation");
      const sql = this.ctx.storage.sql;
      const row = sql.exec("SELECT * FROM mapi_move_reconciliation WHERE project_id = ?", projectId).one();
      if (row.move_id !== moveId || row.tables !== tables || row.table_index !== checkpoint.table_index || row.cursor !== checkpoint.cursor || row.journal_version !== RELOCATION_RECONCILIATION_VERSION) throw new Error("Reconciliation checkpoint changed; retry");
      const next = row.table_index + (a.done ? 1 : 0), nextCursor = a.done ? null : JSON.stringify(a.cursor);
      if (!a.done && nextCursor === row.cursor) throw new Error("Reconciliation did not advance");
      sql.exec("INSERT INTO mapi_move_evidence (move_id, project_id, table_index, table_name, cursor_in, cursor_out, row_count, digest, table_done) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", moveId, projectId, row.table_index, table, JSON.stringify(cursor), JSON.stringify(a.cursor), a.count, a.digest, a.done ? 1 : 0);
      sql.exec("UPDATE mapi_move_reconciliation SET table_index = ?, cursor = ? WHERE project_id = ?", next, nextCursor, projectId);
      if (next === manifest.tables.length) sql.exec("UPDATE mapi_move_journals SET complete = 1 WHERE move_id = ? AND project_id = ?", moveId, projectId);
      return { done: next === manifest.tables.length, tableIndex: next, evidence: { table, cursor, nextCursor: a.cursor, count: a.count, digest: a.digest, tableDone: a.done } };
    });
  }

  relocationEvidence(secret, projectId, moveId, after = 0) {
    authorizeRelocation(this.env, secret);
    if (!Number.isSafeInteger(after) || after < 0) throw new Error("Invalid evidence cursor");
    const sql = this.ctx.storage.sql;
    const journal = sql.exec("SELECT complete FROM mapi_move_journals WHERE move_id = ? AND project_id = ?", moveId, projectId).toArray()[0];
    if (!journal) throw new Error("Move evidence not available");
    const rows = sql.exec("SELECT rowid AS sequence, table_name, cursor_in, cursor_out, row_count, digest, table_done FROM mapi_move_evidence WHERE move_id = ? AND project_id = ? AND rowid > ? ORDER BY rowid LIMIT 33", moveId, projectId, after).toArray();
    const page = rows.slice(0, 32).map(row => ({ sequence: row.sequence, table: row.table_name, cursor: JSON.parse(row.cursor_in), nextCursor: JSON.parse(row.cursor_out), count: row.row_count, digest: row.digest, tableDone: !!row.table_done }));
    return { complete: !!journal.complete, done: rows.length <= 32, next: page.length ? page[page.length - 1].sequence : after, pages: page };
  }

  async commitRelocation(secret, projectId, moveId) {
    authorizeRelocation(this.env, secret);
    const existing = this.relocationStatus(secret, projectId);
    if (existing.move?.phase === "committed" && existing.move.move_id === moveId) {
      if (!existing.move.reconciliationReady && !existing.move.finalized) throw new Error("Legacy committed relocation requires manual review");
      return existing.route;
    }
    if (!currentReconciliation(this.ctx.storage.sql, projectId, moveId)) throw new Error("Reconciliation is incomplete");
    // No independently administered archive authority is integrated yet.
    // Deny every new cutover at the registry boundary, including direct RPCs;
    // owner attestations and the control secret do not establish recoverability.
    // Already-committed moves above must remain recoverable after a lost reply.
    throw new Error("Relocation cutover unavailable: independent archive proof is not configured");
  }

  async finalizeRelocation(secret, projectId, moveId) {
    authorizeRelocation(this.env, secret);
    const { route, move } = this.relocationStatus(secret, projectId);
    if (!route || move?.phase !== "committed" || move.move_id !== moveId || route.object_name !== move.destination_object || route.generation !== move.generation + 1) throw new Error("Relocation is not committed");
    if (!move.reconciliationReady) {
      if (move.finalized) return { done: true };
      throw new Error("Legacy committed relocation requires manual review");
    }
    const namespace = this.env.NEXTGEN_APPLICATION;
    const [source, destination] = await Promise.all([namespace.getByName(move.source_object).relocationAttestation(secret, projectId), namespace.getByName(move.destination_object).relocationAttestation(secret, projectId)]);
    if (source?.state !== "retired" || source.project_id !== projectId || source.object_name !== move.source_object || source.generation !== move.generation || source.move_id !== moveId || source.digest !== move.digest || destination?.state !== "active" || destination.project_id !== projectId || destination.object_name !== move.destination_object || destination.generation !== route.generation || destination.move_id !== moveId || destination.digest !== move.digest) throw new Error("Relocation is not finalized by owners");
    return this.ctx.storage.transactionSync(() => {
      const current = this.relocationStatus(secret, projectId);
      if (current.move?.phase !== "committed" || current.move.move_id !== moveId || !current.move.reconciliationReady || current.route?.object_name !== move.destination_object || current.route.generation !== route.generation) throw new Error("Stale relocation");
      this.ctx.storage.sql.exec("INSERT OR IGNORE INTO mapi_move_history VALUES (?, ?, ?, ?, ?, ?)", moveId, projectId, move.source_object, move.destination_object, move.generation, move.digest);
      this.ctx.storage.sql.exec("INSERT OR IGNORE INTO mapi_move_completion VALUES (?, ?)", projectId, moveId);
      this.ctx.storage.sql.exec("DELETE FROM mapi_move_intents WHERE project_id = ? AND move_id = ?", projectId, moveId);
      return { done: true };
    });
  }

  reserve(origin, objectName) {
    origin = canonicalOrigin(origin);
    if (typeof objectName !== "string" || !objectName) throw new Error("Invalid object name");
    return this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql;
      const existing = this.resolve(origin);
      if (existing) return existing;
      if (sql.exec("SELECT 1 FROM mapi_move_intents WHERE destination_object = ?", objectName).toArray().length || sql.exec("SELECT 1 FROM mapi_route_move_objects WHERE object_name = ?", objectName).toArray().length) throw new Error("Object name is reserved for relocation");
      sql.exec("INSERT INTO project_routes (origin, object_name, state) VALUES (?, ?, 'pending')", origin, objectName);
      return { origin, object_name: objectName, project_id: null, state: "pending", generation: 1 };
    });
  }

  async activate(origin, objectName, projectId) {
    origin = canonicalOrigin(origin);
    if (typeof projectId !== "string" || !/^proj_[a-zA-Z0-9_-]+$/.test(projectId)) throw new Error("Invalid project ID");
    const before = this.resolve(origin);
    if (!before || before.object_name !== objectName || (before.project_id && before.project_id !== projectId)) throw new Error("Project route conflict");
    if (before.state === "active") {
      await this.env.NEXTGEN_APPLICATION.getByName(objectName).activateProvisioning({ projectId, origin, objectName, generation: before.generation });
      return before;
    }
    if (before.state !== "pending") throw new Error("Project route is not pending");
    const namespace = this.env.NEXTGEN_APPLICATION;
    const proof = await namespace.getByName(objectName).provisioningAttestation(origin, objectName, before.generation);
    if (!proof || proof.projectId !== projectId || proof.origin !== origin || proof.objectName !== objectName || proof.generation !== before.generation || proof.objectId !== namespace.idFromName(objectName).toString()) throw new Error("Provisioning attestation mismatch");
    const activated = this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql;
      const existing = sql.exec("SELECT origin, object_name, project_id, state, generation FROM project_routes WHERE origin = ?", origin).toArray()[0];
      if (!existing || existing.object_name !== objectName || existing.generation !== before.generation || (existing.project_id && existing.project_id !== projectId)) throw new Error("Project route conflict");
      if (sql.exec("SELECT 1 FROM mapi_route_moves WHERE project_id = ? AND phase = 'moving'", projectId).toArray().length) throw new Error("Project route is moving");
      if (sql.exec("SELECT 1 FROM mapi_project_recoveries WHERE project_id = ?", projectId).toArray().length) throw new Error("Project route is recovering");
      sql.exec("UPDATE project_routes SET project_id = ?, state = 'active' WHERE origin = ?", projectId, origin);
      return { origin, object_name: objectName, project_id: projectId, state: "active", generation: existing.generation };
    });
    await namespace.getByName(objectName).activateProvisioning({ projectId, origin, objectName, generation: activated.generation });
    return activated;
  }
}
