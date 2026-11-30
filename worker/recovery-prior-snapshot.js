import { RECOVERY_SCOPE_BYTES } from './recovery-scopes.js';

const id=/^[A-Za-z0-9_-]{1,128}$/,digest=/^[a-f0-9]{64}$/;
const text=(value,max)=>typeof value==='string'&&new TextEncoder().encode(value).length<=max;
const cursor=value=>value===null||text(value,RECOVERY_SCOPE_BYTES/2);
const count=value=>Number.isSafeInteger(value)&&value>=0;
const fenceDDL=`CREATE TABLE mapi_owner_fence (
      singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
      project_id TEXT NOT NULL,
      origin TEXT NOT NULL,
      object_name TEXT NOT NULL,
      generation INTEGER NOT NULL CHECK (generation > 0),
      state TEXT NOT NULL CHECK (state IN ('pending', 'active', 'frozen', 'retired')),
      move_id TEXT,
      digest TEXT
  )`;
const stageDDL='CREATE TABLE mapi_recovery_scope_stage (singleton INTEGER PRIMARY KEY, project_id TEXT NOT NULL, recovery_id TEXT NOT NULL, generation INTEGER NOT NULL, epoch TEXT NOT NULL, digest TEXT NOT NULL, cursor TEXT, row_count INTEGER NOT NULL, done INTEGER NOT NULL, running_digest TEXT NOT NULL, restored_cursor TEXT, restored_count INTEGER NOT NULL, restored_done INTEGER NOT NULL)';
const invalidationDDL="CREATE TABLE mapi_recovery_invalidation (singleton INTEGER PRIMARY KEY CHECK (singleton=1), project_id TEXT NOT NULL, recovery_id TEXT NOT NULL, phase TEXT NOT NULL, session_id TEXT, attempt_id TEXT, sessions INTEGER NOT NULL, attempts INTEGER NOT NULL, handoffs INTEGER NOT NULL, credentials INTEGER NOT NULL)";

// A restored owner is untrusted input. Bound values before materializing them
// and reject schema triggers before hashing or modifying any checkpoint.
export function readPriorRecoverySnapshot(sql,projectId,recovery){
  if(sql.exec("SELECT 1 FROM sqlite_schema WHERE type='trigger' AND tbl_name COLLATE NOCASE IN ('mapi_owner_fence','mapi_recovery_scope_stage','mapi_recovery_invalidation') LIMIT 1").toArray().length)throw Error('Prior recovery snapshot trigger denied');
  const definitions=sql.exec("SELECT name,CASE WHEN typeof(sql)='text' AND length(CAST(sql AS BLOB))<=8192 THEN sql END AS sql FROM sqlite_schema WHERE type='table' AND name IN ('mapi_owner_fence','mapi_recovery_scope_stage','mapi_recovery_invalidation')").toArray();
  if(!definitions.some(row=>row.name==='mapi_owner_fence'&&row.sql===fenceDDL)||!definitions.some(row=>row.name==='mapi_recovery_scope_stage'&&row.sql===stageDDL)||definitions.some(row=>row.name==='mapi_recovery_invalidation'&&row.sql!==invalidationDDL))throw Error('Prior recovery snapshot schema mismatch');
  if(sql.exec("SELECT 1 FROM sqlite_schema WHERE type IN ('table','view','trigger') AND name NOT IN ('mapi_owner_fence','mapi_recovery_scope_stage','mapi_recovery_invalidation') AND (instr(lower(sql),'mapi_owner_fence')>0 OR instr(lower(sql),'mapi_recovery_scope_stage')>0 OR instr(lower(sql),'mapi_recovery_invalidation')>0) LIMIT 1").toArray().length)throw Error('Prior recovery snapshot dependency denied');
  const rows=sql.exec(`SELECT
    CASE WHEN typeof(project_id)='text' AND length(CAST(project_id AS BLOB))<=128 THEN project_id END AS project_id,
    CASE WHEN typeof(recovery_id)='text' AND length(CAST(recovery_id AS BLOB))<=128 THEN recovery_id END AS recovery_id,
    CASE WHEN typeof(generation)='integer' THEN generation END AS generation,
    CASE WHEN typeof(epoch)='text' AND length(CAST(epoch AS BLOB))<=128 THEN epoch END AS epoch,
    CASE WHEN typeof(digest)='text' AND length(CAST(digest AS BLOB))<=64 THEN digest END AS digest,
    CASE WHEN cursor IS NULL OR (typeof(cursor)='text' AND length(CAST(cursor AS BLOB))<=?) THEN cursor ELSE 0 END AS cursor,
    CASE WHEN typeof(row_count)='integer' THEN row_count END AS row_count,
    CASE WHEN typeof(done)='integer' THEN done END AS done,
    CASE WHEN typeof(running_digest)='text' AND length(CAST(running_digest AS BLOB))<=64 THEN running_digest END AS running_digest,
    CASE WHEN restored_cursor IS NULL OR (typeof(restored_cursor)='text' AND length(CAST(restored_cursor AS BLOB))<=?) THEN restored_cursor ELSE 0 END AS restored_cursor,
    CASE WHEN typeof(restored_count)='integer' THEN restored_count END AS restored_count,
    CASE WHEN typeof(restored_done)='integer' THEN restored_done END AS restored_done
    FROM mapi_recovery_scope_stage WHERE singleton=1`,RECOVERY_SCOPE_BYTES/2,RECOVERY_SCOPE_BYTES/2).toArray();
  const stage=rows[0],fences=sql.exec(`SELECT
    CASE WHEN typeof(project_id)='text' AND length(CAST(project_id AS BLOB))<=128 THEN project_id END AS project_id,
    CASE WHEN typeof(origin)='text' AND length(CAST(origin AS BLOB))<=2048 THEN origin END AS origin,
    CASE WHEN typeof(object_name)='text' AND length(CAST(object_name AS BLOB))<=256 THEN object_name END AS object_name,
    CASE WHEN typeof(generation)='integer' THEN generation END AS generation,
    CASE WHEN typeof(state)='text' AND length(CAST(state AS BLOB))<=16 THEN state END AS state,
    CASE WHEN typeof(move_id)='text' AND length(CAST(move_id AS BLOB))<=160 THEN move_id END AS move_id,
    CASE WHEN digest IS NULL THEN NULL ELSE 0 END AS digest
    FROM mapi_owner_fence WHERE singleton=1`).toArray();
  const fence=fences[0];
  if(rows.length!==1||fences.length!==1||sql.exec('SELECT COUNT(*) AS n FROM mapi_recovery_scope_stage').one().n!==1||sql.exec('SELECT COUNT(*) AS n FROM mapi_owner_fence').one().n!==1||stage.project_id!==projectId||!id.test(stage.recovery_id??'')||!id.test(stage.epoch??'')||stage.recovery_id===recovery.recovery_id||stage.epoch===recovery.epoch||!Number.isSafeInteger(stage.generation)||stage.generation<2||stage.generation>recovery.generation||!digest.test(stage.digest??'')||!cursor(stage.cursor)||!cursor(stage.restored_cursor)||!count(stage.row_count)||!count(stage.restored_count)||![0,1].includes(stage.done)||![0,1].includes(stage.restored_done)||!(stage.running_digest===''||digest.test(stage.running_digest??''))||(stage.done===1&&stage.running_digest!==stage.digest)||!fence||fence.project_id!==projectId||fence.origin!==recovery.origin||fence.object_name!==recovery.object_name||fence.generation!==stage.generation||fence.state!=='frozen'||fence.move_id!==`recovery:${stage.recovery_id}`||fence.digest!==null)throw Error('Prior recovery snapshot mismatch');
  const exists=sql.exec("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='mapi_recovery_invalidation'").toArray().length;let invalidation=null;
  if(exists){const list=sql.exec(`SELECT
    CASE WHEN typeof(project_id)='text' AND length(CAST(project_id AS BLOB))<=128 THEN project_id END AS project_id,
    CASE WHEN typeof(recovery_id)='text' AND length(CAST(recovery_id AS BLOB))<=128 THEN recovery_id END AS recovery_id,
    CASE WHEN typeof(phase)='text' AND length(CAST(phase AS BLOB))<=32 THEN phase END AS phase,
    CASE WHEN session_id IS NULL OR (typeof(session_id)='text' AND length(CAST(session_id AS BLOB))<=8192) THEN session_id ELSE 0 END AS session_id,
    CASE WHEN attempt_id IS NULL OR (typeof(attempt_id)='text' AND length(CAST(attempt_id AS BLOB))<=8192) THEN attempt_id ELSE 0 END AS attempt_id,
    CASE WHEN typeof(sessions)='integer' THEN sessions ELSE -1 END AS sessions,
    CASE WHEN typeof(attempts)='integer' THEN attempts ELSE -1 END AS attempts,
    CASE WHEN typeof(handoffs)='integer' THEN handoffs ELSE -1 END AS handoffs,
    CASE WHEN typeof(credentials)='integer' THEN credentials ELSE -1 END AS credentials
    FROM mapi_recovery_invalidation WHERE singleton=1`).toArray();invalidation=list[0];
    if(list.length!==1||sql.exec('SELECT COUNT(*) AS n FROM mapi_recovery_invalidation').one().n!==1||invalidation.project_id!==projectId||invalidation.recovery_id!==stage.recovery_id||!['sessions','orphan-tokens','credentials','attempts','done'].includes(invalidation.phase)||![invalidation.session_id,invalidation.attempt_id].every(v=>v===null||(text(v,8192)&&v.length>0))||!['sessions','attempts','handoffs','credentials'].every(k=>count(invalidation[k]))||invalidation.handoffs>invalidation.attempts||(invalidation.phase==='sessions'&&(invalidation.attempt_id!==null||invalidation.attempts!==0||invalidation.handoffs!==0||invalidation.credentials!==0))||(['orphan-tokens','credentials'].includes(invalidation.phase)&&(invalidation.session_id!==null||invalidation.attempt_id!==null||invalidation.attempts!==0||invalidation.handoffs!==0||(invalidation.phase==='orphan-tokens'&&invalidation.credentials!==0)))||(invalidation.phase==='attempts'&&invalidation.session_id!==null)||(invalidation.phase==='done'&&(invalidation.session_id!==null||invalidation.attempt_id!==null)))throw Error('Prior invalidation checkpoint mismatch');
  }
  return {stage,fence,invalidation};
}

export async function priorRecoverySnapshotDigest(value){const bytes=new TextEncoder().encode(JSON.stringify(['mapi.recovery.prior-snapshot',1,value]));return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');}
