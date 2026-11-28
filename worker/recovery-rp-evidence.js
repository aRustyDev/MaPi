// A recovery route must remain closed until a separately administered inventory
// authority and every relying party have signed the same recovery barrier.
// Signatures authenticate statements; the configured inventory authority and
// relying parties are responsible for the truth and completeness of those
// statements. This module does not itself reopen a project.
const enc = new TextEncoder();
const idPattern = /^[A-Za-z0-9_-]{1,128}$/;
const objectPattern = /^[a-f0-9]{64}$/;
const coordinatePattern = /^[A-Za-z0-9_-]{43}$/;
const signaturePattern = /^[A-Za-z0-9_-]{86}$/;
const maxConsumers = 128;
const maxValidityMs = 15 * 60 * 1000;

function exact(value, keys) {
  return value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value,key));
}
function timestamp(value) { return Number.isSafeInteger(value) && value >= 0; }
function coordinate(value) {
  if (typeof value !== 'string' || !coordinatePattern.test(value)) return false;
  try {
    const raw=atob(value.replaceAll('-','+').replaceAll('_','/')+'=');
    return raw.length===32 && btoa(raw).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')===value;
  } catch { return false; }
}
function publicKey(key) {
  return exact(key,['kty','crv','x','y']) && key.kty === 'EC' && key.crv === 'P-256' &&
    coordinate(key.x) && coordinate(key.y);
}
function decodeSignature(value) {
  if (typeof value !== 'string' || !signaturePattern.test(value)) throw Error('Invalid recovery signature');
  const text = value.replaceAll('-','+').replaceAll('_','/') + '==';
  const raw = atob(text);
  if (raw.length !== 64) throw Error('Invalid recovery signature');
  const bytes = Uint8Array.from(raw, char => char.charCodeAt(0));
  // Reject alternate base64url encodings of the same signature.
  if (btoa(raw).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'') !== value) throw Error('Noncanonical recovery signature');
  return bytes;
}
async function verify(key, signature, payload) {
  if (!publicKey(key)) throw Error('Invalid recovery verification key');
  let imported;
  try { imported = await crypto.subtle.importKey('jwk', {...key, ext:true}, {name:'ECDSA',namedCurve:'P-256'}, false, ['verify']); }
  catch { throw Error('Invalid recovery verification key'); }
  return crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'}, imported, decodeSignature(signature), enc.encode(JSON.stringify(payload)));
}
function validContext(context) {
  if (!exact(context,['projectId','recoveryId','epoch','objectId','generation','issuer','closedAt','backupDigest']) ||
      typeof context.projectId !== 'string' || typeof context.recoveryId !== 'string' || typeof context.epoch !== 'string' ||
      !idPattern.test(context.projectId) || !idPattern.test(context.recoveryId) || !idPattern.test(context.epoch) || context.epoch === '0' ||
      typeof context.objectId !== 'string' || !objectPattern.test(context.objectId) || !Number.isSafeInteger(context.generation) || context.generation < 1 ||
      !timestamp(context.closedAt) || typeof context.backupDigest !== 'string' || !objectPattern.test(context.backupDigest) || typeof context.issuer !== 'string' || context.issuer.length > 2048) return false;
  try { const url = new URL(context.issuer); return url.protocol === 'https:' && !url.username && !url.password && !url.search && !url.hash && url.href === context.issuer; }
  catch { return false; }
}
const contextValues = c => [c.projectId,c.recoveryId,c.epoch,c.objectId,c.generation,c.issuer,c.closedAt,c.backupDigest];
function inventoryPayload(context, inventory) {
  return ['mapi.recovery.rp-inventory',1,...contextValues(context),inventory.lockedAt,inventory.issuedAt,inventory.expiresAt,
    inventory.consumers.map(c=>[c.id,c.key.kty,c.key.crv,c.key.x,c.key.y])];
}
function inventoryCommitment(context, inventory) {
  return ['mapi.recovery.rp-inventory-commitment',1,...contextValues(context),inventory.lockedAt,
    inventory.consumers.map(c=>[c.id,c.key.kty,c.key.crv,c.key.x,c.key.y])];
}
function receiptPayload(context, digest, receipt) {
  return ['mapi.recovery.rp-receipt',1,...contextValues(context),digest,receipt.id,receipt.issuedAt,receipt.expiresAt,
    receipt.oldCredentialsDenied,receipt.downstreamSessionsInvalidated,receipt.currentEpochEnforced];
}
function within(issued, expires, now, earliest) {
  return timestamp(issued) && timestamp(expires) && issued >= earliest && issued <= now && expires > now &&
    expires > issued && expires-issued <= maxValidityMs;
}
function hex(bytes) { return Array.from(new Uint8Array(bytes), byte=>byte.toString(16).padStart(2,'0')).join(''); }
export async function recoveryInventoryAuthorityDigest(key) {
  if (!publicKey(key)) throw Error('Invalid recovery verification key');
  return hex(await crypto.subtle.digest('SHA-256',enc.encode(JSON.stringify(['mapi.recovery.rp-authority',1,key.kty,key.crv,key.x,key.y]))));
}

// The exact inventory and receipt payloads are exported so an independent
// signer can implement the same wire contract without serializing object keys.
export { inventoryPayload as recoveryInventoryPayload, inventoryCommitment as recoveryInventoryCommitment, receiptPayload as recoveryReceiptPayload };
export async function verifyRecoveryRelyingParties({context,inventory,signature,receipts,inventoryKey,now=Date.now()}) {
  if (!validContext(context) || !timestamp(now) || context.closedAt > now || !publicKey(inventoryKey) ||
      !exact(inventory,['version','lockedAt','issuedAt','expiresAt','consumers']) || inventory.version !== 1 ||
      !timestamp(inventory.lockedAt) || inventory.lockedAt > context.closedAt ||
      !within(inventory.issuedAt,inventory.expiresAt,now,context.closedAt) || !Array.isArray(inventory.consumers) ||
      inventory.consumers.length < 1 || inventory.consumers.length > maxConsumers || !Array.isArray(receipts) || receipts.length !== inventory.consumers.length) throw Error('Invalid recovery relying-party evidence');
  let previous='';
  const keys=new Set([`${inventoryKey.x}.${inventoryKey.y}`]);
  for (const consumer of inventory.consumers) {
    if (!exact(consumer,['id','key']) || typeof consumer.id !== 'string' || !idPattern.test(consumer.id) || consumer.id <= previous || !publicKey(consumer.key)) throw Error('Invalid recovery consumer inventory');
    const keyId=`${consumer.key.x}.${consumer.key.y}`;
    if (keys.has(keyId)) throw Error('Recovery consumer keys are not independent');
    keys.add(keyId);
    previous=consumer.id;
  }
  const payload=inventoryPayload(context,inventory);
  if (!await verify(inventoryKey,signature,payload)) throw Error('Recovery inventory signature rejected');
  // The commitment is stable when the authority refreshes an expired proof.
  const commitment=inventoryCommitment(context,inventory);
  const digest=hex(await crypto.subtle.digest('SHA-256',enc.encode(JSON.stringify(commitment))));
  let validUntil=inventory.expiresAt;
  for (let i=0;i<inventory.consumers.length;i++) {
    const consumer=inventory.consumers[i], receipt=receipts[i];
    if (!exact(receipt,['id','issuedAt','expiresAt','oldCredentialsDenied','downstreamSessionsInvalidated','currentEpochEnforced','signature']) ||
        receipt.id !== consumer.id || !within(receipt.issuedAt,receipt.expiresAt,now,context.closedAt) ||
        receipt.oldCredentialsDenied !== true || receipt.downstreamSessionsInvalidated !== true || receipt.currentEpochEnforced !== true ||
        !await verify(consumer.key,receipt.signature,receiptPayload(context,digest,receipt))) throw Error('Recovery relying-party receipt rejected');
    validUntil=Math.min(validUntil,receipt.expiresAt);
  }
  return {inventoryDigest:digest,authorityDigest:await recoveryInventoryAuthorityDigest(inventoryKey),consumerCount:inventory.consumers.length,validUntil};
}
