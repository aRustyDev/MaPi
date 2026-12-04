import { readJSON } from './recovery-bootstrap-http.js';
import { MAX_PRIOR_RECOVERY_LINEAGE } from './recovery-prior-lineage.js';

const common = ['version', 'nonce', 'projectId'];
const rp = [...common, 'snapshotDigest', 'clients', 'replayThrough', 'holdId', 'clientEvidence', 'custodyEvidence', 'replayEvidence', 'rpEvidence'];
const operations = {
  'inventory-seal': { method: 'verifySeal', binding: 'RECOVERY_INVENTORY_CONTROL_AUTHORITY', audience: 'MAPI_INVENTORY_SEAL_ACCESS_AUD', fields: [...common, 'recoveryId', 'epoch', 'sequence', 'snapshotDigest', 'bootstrapDigest', 'replayThrough'] },
  'inventory-release': { method: 'verifyRelease', binding: 'RECOVERY_INVENTORY_CONTROL_AUTHORITY', audience: 'MAPI_INVENTORY_RELEASE_ACCESS_AUD', fields: [...common, 'recoveryId', 'epoch', 'sequence', 'snapshotDigest'] },
  'client-outcome': { method: 'verifyClientOutcome', binding: 'RECOVERY_INVENTORY_CONTROL_AUTHORITY', audience: 'MAPI_CLIENT_OUTCOME_ACCESS_AUD', fields: [...common, 'eventId', 'clientId', 'credentialVersion', 'priorVersion', 'state', 'metadataDigest', 'sequence'] },
  'replay-outcome': { method: 'verifyReplayOutcome', binding: 'RECOVERY_INVENTORY_CONTROL_AUTHORITY', audience: 'MAPI_REPLAY_OUTCOME_ACCESS_AUD', fields: [...common, 'operationId', 'kind', 'actor', 'proofDigest', 'sequence'] },
  'inventory-migration': { method: 'verify', binding: 'RECOVERY_INVENTORY_MIGRATION_AUTHORITY', audience: 'MAPI_INVENTORY_MIGRATION_ACCESS_AUD', fields: [...common, 'oldFormat', 'sequence', 'state', 'oldDigest', 'newDigest', 'sealsDigest', 'historyDigest', 'metadataInputDigest', 'bootstrapDigest', 'replayThrough'] },
  'rp-controls': { method: 'verifyControls', binding: 'RECOVERY_BOOTSTRAP_RP_AUTHORITY', audience: 'MAPI_RP_CONTROLS_ACCESS_AUD', fields: rp },
  'rp-inventory': { method: 'verifyInventory', binding: 'RECOVERY_RP_INVENTORY_AUTHORITY', audience: 'MAPI_RP_INVENTORY_ACCESS_AUD', fields: [...rp, 'count'] },
  'rp-held': { method: 'verifyHeld', binding: 'RECOVERY_RP_HOLD_AUTHORITY', audience: 'MAPI_RP_HELD_ACCESS_AUD', fields: [...rp, 'count'] },
  'rp-coverage': { method: 'verify', binding: 'RECOVERY_RP_COVERAGE_AUTHORITY', audience: 'MAPI_RP_COVERAGE_ACCESS_AUD', fields: [...rp, 'rpId', 'epoch'] },
  'rp-release': { method: 'verifyRelease', binding: 'RECOVERY_RP_RELEASE_AUTHORITY', audience: 'MAPI_RP_RELEASE_ACCESS_AUD', fields: [...common, 'recoveryId', 'epoch'] },
  'rp-epoch': { method: 'verifyEpoch', binding: 'RECOVERY_RP_EPOCH_AUTHORITY', audience: 'MAPI_RP_EPOCH_ACCESS_AUD', fields: [...common, 'epoch'] },
  'rp-barrier': { method: 'verifyBarrier', binding: 'RECOVERY_RP_BARRIER_AUTHORITY', audience: 'MAPI_RP_BARRIER_ACCESS_AUD', fields: [...common, 'recoveryId', 'epoch'] },
  'rp-bootstrap-release': { method: 'verifyRelease', binding: 'RECOVERY_RP_BOOTSTRAP_RELEASE_AUTHORITY', audience: 'MAPI_RP_BOOTSTRAP_RELEASE_ACCESS_AUD', fields: [...common, 'holdId', 'epoch', 'rpId', 'contextDigest'] },
  'recovery-preparation': { method: 'verifyPreparation', binding: 'RECOVERY_PRECONDITION_AUTHORITY', audience: 'MAPI_PREPARATION_ACCESS_AUD', fields: [...common, 'recoveryId', 'epoch', 'origin', 'objectId', 'generation', 'backupDigest'] },
  'restore-schedule': { method: 'verifyRestore', binding: 'RECOVERY_RESTORE_AUTHORITY', audience: 'MAPI_RESTORE_SCHEDULE_ACCESS_AUD', fields: [...common, 'recoveryId', 'epoch', 'origin', 'objectId', 'generation', 'backupDigest', 'bookmarkDigest'] },
  'restore-applied': { method: 'verifyApplied', binding: 'RECOVERY_RESTORE_AUTHORITY', audience: 'MAPI_RESTORE_APPLIED_ACCESS_AUD', fields: [...common, 'recoveryId', 'epoch', 'objectId', 'generation', 'backupDigest', 'bookmarkDigest'] },
  'prior-recovery-snapshot': { method: 'verifyPriorSnapshot', binding: 'RECOVERY_PRIOR_SNAPSHOT_AUTHORITY', audience: 'MAPI_PRIOR_SNAPSHOT_ACCESS_AUD', fields: [...common, 'recoveryId', 'epoch', 'objectId', 'generation', 'backupDigest', 'bookmarkDigest', 'restoreDigest', 'priorRecoveryId', 'priorEpoch', 'priorGeneration', 'priorScopeDigest', 'stateDigest', 'lineageDigest', 'lineageLength'] },
  'credential-reconciliation': { method: 'verifyReconciliation', binding: 'RECOVERY_CREDENTIAL_AUTHORITY', audience: 'MAPI_CREDENTIAL_RECONCILIATION_ACCESS_AUD', fields: [...common, 'recoveryId', 'epoch', 'objectId', 'generation', 'backupDigest', 'restoreDigest', 'scopeDigest'] },
  'recovery-reopen': { method: 'verifyReopen', binding: 'RECOVERY_RELEASE_AUTHORITY', audience: 'MAPI_RECOVERY_REOPEN_ACCESS_AUD', fields: [...common, 'recoveryId', 'epoch', 'objectId', 'generation', 'backupDigest', 'scopeDigest', 'rpDigest', 'credentialDigest'] },
  'secret-ownership': { method: 'verifyOwnership', binding: 'RECOVERY_OWNER_AUTHORITY', audience: 'MAPI_SECRET_OWNERSHIP_ACCESS_AUD', fields: [...common, 'clientId'] },
  'recovery-drain': { method: 'verifyDrain', binding: 'RECOVERY_DRAIN_AUTHORITY', audience: 'MAPI_RECOVERY_DRAIN_ACCESS_AUD', fields: [...common, 'recoveryId', 'epoch', 'inventoryDigest'] },
  'recovery-drain-release': { method: 'verifyRelease', binding: 'RECOVERY_DRAIN_AUTHORITY', audience: 'MAPI_RECOVERY_DRAIN_RELEASE_ACCESS_AUD', fields: [...common, 'recoveryId', 'epoch', 'inventoryDigest'] },
  'custody-policy-store': { method: 'authorizeStore', binding: 'RECOVERY_SECRET_POLICY_OBJECT', audience: 'MAPI_POLICY_STORE_ACCESS_AUD', name: 'global', fields: [...common, 'clientId', 'credentialVersion'] },
  'custody-policy-writer': { method: 'authorizeWriter', binding: 'RECOVERY_SECRET_POLICY_OBJECT', audience: 'MAPI_POLICY_WRITER_ACCESS_AUD', name: 'global', fields: [...common, 'issuer', 'eventId', 'clientId', 'credentialVersion', 'sequence'] },
  'custody-policy-recovery': { method: 'authorizeRecovery', binding: 'RECOVERY_SECRET_POLICY_OBJECT', audience: 'MAPI_POLICY_RECOVERY_ACCESS_AUD', name: 'global', fields: [...common, 'recoveryId', 'epoch', 'issuer', 'clientId', 'credentialVersion', 'inventoryDigest'] },
  'client-metadata-create': { method: 'getCreate', binding: 'RECOVERY_CLIENT_METADATA_AUTHORITY', audience: 'MAPI_CLIENT_METADATA_CREATE_ACCESS_AUD', fields: [...common, 'issuer', 'eventId', 'clientId', 'credentialVersion', 'sequence', 'metadataDigest'] },
  'client-metadata-recovery': { method: 'getRecovery', binding: 'RECOVERY_CLIENT_METADATA_AUTHORITY', audience: 'MAPI_CLIENT_METADATA_RECOVERY_ACCESS_AUD', fields: [...common, 'recoveryId', 'epoch', 'issuer', 'clientId', 'credentialVersion', 'inventoryDigest', 'metadataDigest'] },
  'client-revocation': { method: 'verifyRevocation', binding: 'RECOVERY_CLIENT_REVOCATION_AUTHORITY', audience: 'MAPI_CLIENT_REVOCATION_ACCESS_AUD', fields: [...common, 'issuer', 'eventId', 'clientId', 'credentialVersion', 'sequence', 'priorVersion', 'metadataDigest'] },
  'client-recovery-revocation': { method: 'verifyRecoveryRevocation', binding: 'RECOVERY_CLIENT_REVOCATION_AUTHORITY', audience: 'MAPI_CLIENT_RECOVERY_REVOCATION_ACCESS_AUD', fields: [...common, 'recoveryId', 'epoch', 'issuer', 'clientId', 'credentialVersion', 'inventoryDigest', 'metadataDigest'] },
  'bootstrap-drain': { method: 'verifyHold', binding: 'RECOVERY_BOOTSTRAP_DRAIN_AUTHORITY', audience: 'MAPI_BOOTSTRAP_DRAIN_ACCESS_AUD', fields: rp },
  'source-drain': { method: 'verifyHold', binding: 'RECOVERY_BOOTSTRAP_SOURCE_DRAIN', audience: 'MAPI_SOURCE_DRAIN_ACCESS_AUD', fields: [...common, 'kind', 'snapshotDigest', 'sourceDigest', 'count', 'replayThrough', 'holdId'] },
  'custody-manifest': { method: 'getManifest', binding: 'RECOVERY_BOOTSTRAP_CUSTODY_SOURCE', audience: 'MAPI_CUSTODY_MANIFEST_ACCESS_AUD', fields: rp, maxBytes: 131072 },
  'fapi-resolution': { method: 'verify', binding: 'FAPI_OUTBOX_RESOLUTION_AUTHORITY', audience: 'MAPI_FAPI_RESOLUTION_ACCESS_AUD', fields: [...common, 'pageDigest', 'count'] },
};

function validChallenge(value, fields, operation) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== fields.length || fields.some(key => !Object.hasOwn(value, key))) return false;
  if (value.version !== 1 || typeof value.projectId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(value.projectId) || typeof value.nonce !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(value.nonce)) return false;
  if (!fields.every(key => value[key] === null || typeof value[key] === 'string' && value[key].length <= (key === 'issuer' || key === 'origin' ? 2048 : 256) || Number.isSafeInteger(value[key]))) return false;
  if (operation === 'prior-recovery-snapshot') {
    const ids = ['recoveryId', 'epoch', 'objectId', 'priorRecoveryId', 'priorEpoch'];
    const digests = ['backupDigest', 'bookmarkDigest', 'restoreDigest', 'priorScopeDigest', 'stateDigest', 'lineageDigest'];
    return ids.every(key => typeof value[key] === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value[key])) &&
      value.recoveryId !== value.priorRecoveryId && value.epoch !== value.priorEpoch &&
      digests.every(key => typeof value[key] === 'string' && /^[a-f0-9]{64}$/.test(value[key])) &&
      Number.isSafeInteger(value.priorGeneration) && value.priorGeneration >= 2 &&
      Number.isSafeInteger(value.generation) && value.generation >= value.priorGeneration &&
      Number.isSafeInteger(value.lineageLength) && value.lineageLength === value.generation - value.priorGeneration + 1 && value.lineageLength <= MAX_PRIOR_RECOVERY_LINEAGE;
  }
  return true;
}

export function recoveryControlHTTPAuthority({ origin, clientId, clientSecret, operation, fetcher = fetch }) {
  const spec = Object.hasOwn(operations, operation) ? operations[operation] : undefined;
  let url;
  try { url = new URL(origin); } catch { throw Error('Invalid control authority origin'); }
  if (!spec || url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash || typeof clientId !== 'string' || !clientId || typeof clientSecret !== 'string' || !clientSecret) throw Error('Invalid control authority configuration');
  return { [spec.method]: async challenge => {
    if (!validChallenge(challenge, spec.fields, operation)) throw Error('Invalid control authority challenge');
    try {
      const response = await fetcher(new URL(`/v1/recovery/control/${operation}`, url), {
        method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000),
        headers: { 'content-type': 'application/json', 'cf-access-client-id': clientId, 'cf-access-client-secret': clientSecret },
        body: JSON.stringify(challenge),
      });
      if (response.status !== 200 || !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') || '')) throw Error('Invalid control authority response');
      const proof = await readJSON(response.body, spec.maxBytes);
      if (!proof || typeof proof !== 'object' || Array.isArray(proof) || spec.fields.some(key => proof[key] !== challenge[key])) throw Error('Control authority response mismatch');
      return proof;
    } catch {
      throw Error('Control authority unavailable or invalid');
    }
  } };
}

export async function handleRecoveryControl(request, env, ctx) {
  const url = new URL(request.url);
  const match = /^\/v1\/recovery\/control\/([a-z-]+)$/.exec(url.pathname);
  const spec = match && Object.hasOwn(operations, match[1]) ? operations[match[1]] : undefined;
  if (!spec || request.method !== 'POST' || url.search) return new Response(null, { status: 404 });
  if (!env[spec.audience] || ctx.access?.aud !== env[spec.audience]) return new Response(null, { status: 403 });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) return new Response(null, { status: 415 });
  try {
    const challenge = await readJSON(request.body);
    if (!validChallenge(challenge, spec.fields, match[1])) return new Response(null, { status: 400 });
    const namespace = env[spec.binding];
    if (!namespace || typeof namespace.getByName !== 'function') return new Response(null, { status: 503 });
    const authority = namespace.getByName(spec.name ?? challenge.projectId);
    const proof = await authority[spec.method](challenge);
    return Response.json(proof, { headers: { 'cache-control': 'no-store' } });
  } catch {
    return new Response(null, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}

export default { fetch: handleRecoveryControl };
