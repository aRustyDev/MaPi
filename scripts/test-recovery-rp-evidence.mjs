import assert from 'node:assert/strict';
import { webcrypto,createHash } from 'node:crypto';
import { recoveryInventoryAuthorityDigest,recoveryInventoryPayload,recoveryInventoryCommitment,recoveryReceiptPayload,verifyRecoveryRelyingParties } from '../worker/recovery-rp-evidence.js';
const subtle=webcrypto.subtle, enc=new TextEncoder();
const generate=()=>subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
const bare=async key=>{const {kty,crv,x,y}=await subtle.exportKey('jwk',key);return {kty,crv,x,y}};
const sign=async(key,payload)=>Buffer.from(await subtle.sign({name:'ECDSA',hash:'SHA-256'},key,enc.encode(JSON.stringify(payload)))).toString('base64url');
const now=1_800_000_000_000;
const context={projectId:'proj_one',recoveryId:'recovery_one',epoch:'era_one',objectId:'a'.repeat(64),generation:7,issuer:'https://example.test/oauth/proj_one',closedAt:now-5000,backupDigest:'b'.repeat(64)};
const root=await generate(), first=await generate(), second=await generate();
const inventory={version:1,lockedAt:now-6000,issuedAt:now-4000,expiresAt:now+10000,consumers:[{id:'rp_a',key:await bare(first.publicKey)},{id:'rp_b',key:await bare(second.publicKey)}]};
const digest=createHash('sha256').update(JSON.stringify(recoveryInventoryCommitment(context,inventory))).digest('hex');
const receipt=async(id,key)=>{const item={id,issuedAt:now-3000,expiresAt:now+9000,oldCredentialsDenied:true,downstreamSessionsInvalidated:true,currentEpochEnforced:true};return {...item,signature:await sign(key,recoveryReceiptPayload(context,digest,item))}};
const firstReceipt=await receipt('rp_a',first.privateKey),secondReceipt=await receipt('rp_b',second.privateKey);
const candidate={context,inventory,signature:await sign(root.privateKey,recoveryInventoryPayload(context,inventory)),receipts:[firstReceipt,secondReceipt],inventoryKey:await bare(root.publicKey),now};
assert.deepEqual(await verifyRecoveryRelyingParties(candidate),{inventoryDigest:digest,authorityDigest:await recoveryInventoryAuthorityDigest(candidate.inventoryKey),consumerCount:2,validUntil:now+9000});
for(const input of [
  {...candidate,context:{...context,recoveryId:'other_recovery'}},
  {...candidate,context:{...context,objectId:'b'.repeat(64)}},
  {...candidate,context:{...context,epoch:'era_other'}},
  {...candidate,context:{...context,generation:8}},
  {...candidate,context:{...context,issuer:'https://other.test/oauth/proj_one'}},
  {...candidate,context:{...context,backupDigest:'c'.repeat(64)}},
  {...candidate,receipts:[firstReceipt]},
  {...candidate,receipts:[secondReceipt,firstReceipt]},
  {...candidate,receipts:[firstReceipt,firstReceipt]},
  {...candidate,receipts:[{...firstReceipt,downstreamSessionsInvalidated:false},secondReceipt]},
  {...candidate,receipts:[{...firstReceipt,currentEpochEnforced:false},secondReceipt]},
  {...candidate,receipts:[{...firstReceipt,oldCredentialsDenied:false},secondReceipt]},
  {...candidate,receipts:[{...firstReceipt,signature:secondReceipt.signature},secondReceipt]},
  {...candidate,inventory:{...inventory,consumers:[inventory.consumers[1],inventory.consumers[0]]}},
  {...candidate,inventory:{...inventory,consumers:[inventory.consumers[0],{id:'rp_b',key:inventory.consumers[0].key}]}},
  {...candidate,inventory:{...inventory,consumers:[{id:'rp_a',key:candidate.inventoryKey},inventory.consumers[1]]}},
  {...candidate,inventory:{...inventory,lockedAt:now}},
  {...candidate,inventory:{...inventory,consumers:[]},receipts:[]},
  {...candidate,inventoryKey:await bare(first.publicKey)},
  {...candidate,now:now+10001},
  {...candidate,context:{...context,closedAt:now+1}},
  {...candidate,context:{...context,projectId:undefined}},
]) await assert.rejects(()=>verifyRecoveryRelyingParties(input));
const refreshed={...inventory,issuedAt:now-1000,expiresAt:now+11000};
const renewed={...candidate,inventory:refreshed,signature:await sign(root.privateKey,recoveryInventoryPayload(context,refreshed))};
assert.equal((await verifyRecoveryRelyingParties(renewed)).inventoryDigest,digest,'inventory commitment changed on proof refresh');
console.log('Recovery RP evidence rejects missing, stale, replayed, altered and incorrectly signed receipts.');
const manyKeys=await Promise.all(Array.from({length:128},()=>generate()));
const manyInventory={...inventory,consumers:await Promise.all(manyKeys.map(async(pair,i)=>({id:`rp_${String(i).padStart(3,'0')}`,key:await bare(pair.publicKey)})))};
const manyDigest=createHash('sha256').update(JSON.stringify(recoveryInventoryCommitment(context,manyInventory))).digest('hex');
const manyReceipts=await Promise.all(manyKeys.map(async(pair,i)=>{const item={id:`rp_${String(i).padStart(3,'0')}`,issuedAt:now-3000,expiresAt:now+9000,oldCredentialsDenied:true,downstreamSessionsInvalidated:true,currentEpochEnforced:true};return {...item,signature:await sign(pair.privateKey,recoveryReceiptPayload(context,manyDigest,item))};}));
const many={...candidate,inventory:manyInventory,signature:await sign(root.privateKey,recoveryInventoryPayload(context,manyInventory)),receipts:manyReceipts};
assert.equal((await verifyRecoveryRelyingParties(many)).consumerCount,128);
await assert.rejects(()=>verifyRecoveryRelyingParties({...many,inventory:{...manyInventory,consumers:[...manyInventory.consumers,manyInventory.consumers[0]]},receipts:[...manyReceipts,manyReceipts[0]]}));
console.log('Recovery RP evidence accepts 128 independently keyed consumers and rejects an over-limit inventory.');
