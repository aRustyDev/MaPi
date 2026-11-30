// Limit the amount of independently archived history a single transition can
// verify. Longer histories need a separately reviewed, paginated protocol.
export const MAX_PRIOR_RECOVERY_LINEAGE=16;
const id=/^[A-Za-z0-9_-]{1,128}$/,hex=/^[a-f0-9]{64}$/;

export function readPriorRecoveryLineage(sql,projectId,recovery,prior){
  if(!Number.isSafeInteger(prior.generation)||prior.generation<2||!Number.isSafeInteger(recovery.generation)||prior.generation>recovery.generation||recovery.generation-prior.generation+1>MAX_PRIOR_RECOVERY_LINEAGE)throw Error('Prior recovery lineage out of range');
  const rows=sql.exec(`SELECT
    CASE WHEN typeof(c.recovery_id)='text' AND length(CAST(c.recovery_id AS BLOB))<=128 THEN c.recovery_id END AS recovery_id,
    CASE WHEN typeof(c.epoch)='text' AND length(CAST(c.epoch AS BLOB))<=128 THEN c.epoch END AS epoch,
    CASE WHEN typeof(c.generation)='integer' AND c.generation BETWEEN 2 AND 9007199254740991 THEN c.generation END AS generation,
    CASE WHEN typeof(c.scope_digest)='text' AND length(CAST(c.scope_digest AS BLOB))<=64 THEN c.scope_digest END AS scope_digest,
    CASE WHEN typeof(c.backup_digest)='text' AND length(CAST(c.backup_digest AS BLOB))<=64 THEN c.backup_digest END AS backup_digest,
    CASE WHEN typeof(c.rp_digest)='text' AND length(CAST(c.rp_digest AS BLOB))<=64 THEN c.rp_digest END AS rp_digest,
    CASE WHEN typeof(c.credential_digest)='text' AND length(CAST(c.credential_digest AS BLOB))<=64 THEN c.credential_digest END AS credential_digest,
    CASE WHEN typeof(a.bookmark_digest)='text' AND length(CAST(a.bookmark_digest AS BLOB))<=64 THEN a.bookmark_digest END AS bookmark_digest,
    CASE WHEN typeof(a.undo_digest)='text' AND length(CAST(a.undo_digest AS BLOB))<=64 THEN a.undo_digest END AS undo_digest,
    CASE WHEN typeof(a.verification_digest)='text' AND length(CAST(a.verification_digest AS BLOB))<=64 THEN a.verification_digest END AS verification_digest
    FROM mapi_recovery_completion c JOIN mapi_recovery_checkpoint_archive a
    ON a.recovery_id=c.recovery_id AND a.project_id=c.project_id AND a.epoch=c.epoch AND a.object_id=c.object_id AND a.generation=c.generation-1 AND a.scope_digest=c.scope_digest AND a.backup_digest=c.backup_digest
    WHERE c.project_id=? AND c.origin=? AND c.object_name=? AND c.object_id=? AND c.generation>=? AND c.generation<=?
    ORDER BY c.generation LIMIT ?`,projectId,recovery.origin,recovery.object_name,recovery.object_id,prior.generation,recovery.generation,MAX_PRIOR_RECOVERY_LINEAGE+1).toArray();
  const length=recovery.generation-prior.generation+1;
  if(rows.length!==length||rows.some((row,index)=>row.generation!==prior.generation+index||!id.test(row.recovery_id??'')||!id.test(row.epoch??'')||['scope_digest','backup_digest','rp_digest','credential_digest','bookmark_digest','undo_digest','verification_digest'].some(key=>!hex.test(row[key]??'')))||new Set(rows.map(row=>row.recovery_id)).size!==rows.length||new Set(rows.map(row=>row.epoch)).size!==rows.length||rows[0].recovery_id!==prior.recoveryId||rows[0].epoch!==prior.epoch||rows[0].scope_digest!==prior.scopeDigest)throw Error('Prior recovery archive mismatch');
  return rows;
}

export async function priorRecoveryLineageDigest(rows){const bytes=new TextEncoder().encode(JSON.stringify(['mapi.recovery.prior-lineage',1,rows]));return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');}
