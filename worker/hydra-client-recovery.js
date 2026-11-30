import { stagingClientMetadataDigest } from './hydra-client-writer.js';
const id=/^[A-Za-z0-9_-]{1,128}$/;
const hash=/^[a-f0-9]{64}$/;
const valid=v=>typeof v==='string'&&id.test(v);
function proofValid(proof,request){return proof&&Object.keys(request).every(k=>proof[k]===request[k])&&Number.isSafeInteger(proof.expiresAt)&&proof.expiresAt>Date.now()&&proof.expiresAt-Date.now()<=30000;}

// Reconciliation is idempotent only under the externally held recovery drain.
export async function reconcileStagingHydraClient(env,projectId,recoveryId,epoch,clientId,invoke){
 if(env.MAPI_LOCAL_TEST!=='1'||env.MAPI_HYDRA_RECOVERY_STAGING_ENABLED!=='1'||env.MAPI_HYDRA_CLIENT_RECOVERY_STAGING_ENABLED!=='1'||![projectId,recoveryId,epoch,clientId].every(valid)||!env.HYDRA_SESSION_AUTHORITY||!env.RECOVERY_CREDENTIAL_INVENTORY||!env.MAPI_INVENTORY_CONTROL_TOKEN||!env.RECOVERY_SECRET_POLICY_OBJECT)throw Error('Hydra client reconciliation unavailable');
 const authorized=()=>env.HYDRA_SESSION_AUTHORITY.recoveryJob(projectId,recoveryId,env.HYDRA_ISSUER,epoch);
 if(await authorized()!==true)throw Error('Hydra client recovery denied');
 const source=env.RECOVERY_CREDENTIAL_INVENTORY.getByName(projectId),token=env.MAPI_INVENTORY_CONTROL_TOKEN,record=await source.client(token,projectId,recoveryId,epoch,clientId),policy=env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global');
 if(!record||record.client_id!==clientId||!['active','revoked'].includes(record.state)||!valid(record.version)||typeof record.metadata_digest!=='string'||(record.metadata_digest!==''&&!hash.test(record.metadata_digest))||!hash.test(record.snapshotDigest))throw Error('Hydra client inventory unavailable');
 const request={version:1,nonce:crypto.randomUUID(),projectId,recoveryId,epoch,issuer:env.HYDRA_ISSUER,clientId,credentialVersion:record.version,inventoryDigest:record.snapshotDigest,metadataDigest:record.metadata_digest};
 let body,path,expiresAt;
 if(record.state==='active'){
  if(!hash.test(record.metadata_digest)||!env.RECOVERY_CLIENT_METADATA_AUTHORITY||typeof env.RECOVERY_CLIENT_METADATA_AUTHORITY.getRecovery!=='function'||!env.RECOVERY_CLIENT_SECRET_AUTHORITY)throw Error('Hydra client metadata unavailable');
  const metadata=await env.RECOVERY_CLIENT_METADATA_AUTHORITY.getRecovery(request);
  if(!proofValid(metadata,request)||metadata.exclusiveOwnership!==true||metadata.fixedProfileVerified!==true||metadata.writersDrained!==true||metadata.heldUntilRelease!==true||await stagingClientMetadataDigest(clientId,metadata.redirectUris)!==record.metadata_digest)throw Error('Hydra client metadata unverified');
  const secretRequest={...request};delete secretRequest.metadataDigest;
  const secret=await env.RECOVERY_CLIENT_SECRET_AUTHORITY.getByName(projectId).getSecret(secretRequest);
  if(!proofValid(secret,secretRequest)||secret.exclusiveOwnership!==true||secret.writersDrained!==true||secret.heldUntilRelease!==true||typeof secret.secret!=='string'||!/^[A-Za-z0-9_-]{43,256}$/.test(secret.secret)||Date.now()>=metadata.expiresAt)throw Error('Hydra client secret unverified');
  expiresAt=Math.min(metadata.expiresAt,secret.expiresAt);body=JSON.stringify({clientId,secret:secret.secret,redirectUris:metadata.redirectUris});path='/mapi/recovery-client-active';
 }else{
  if(typeof policy.authorizeRecoveryRevocation!=='function')throw Error('Hydra revoked client authority unavailable');
  const proof=await policy.authorizeRecoveryRevocation(request);
  if(!proofValid(proof,request)||proof.exclusiveOwnership!==true||proof.writersDrained!==true||proof.clientGrantsFenced!==true||proof.downstreamSessionsRevoked!==true||proof.inFlightDrained!==true||proof.heldUntilRelease!==true)throw Error('Hydra revoked client unverified');
  expiresAt=proof.expiresAt;body=JSON.stringify({clientId});path='/mapi/recovery-client-revoked';
 }
 const fresh=await source.client(token,projectId,recoveryId,epoch,clientId);
 if(!fresh||fresh.state!==record.state||fresh.version!==record.version||fresh.metadata_digest!==record.metadata_digest||fresh.snapshotDigest!==record.snapshotDigest||Date.now()>=expiresAt||await authorized()!==true)throw Error('Hydra client recovery changed');
 const result=await invoke({method:'POST',path,body});
 if(result.status!==200||result.body!==(record.state==='active'?'reconciled':'absent')||await authorized()!==true)throw Error('Hydra client reconciliation unconfirmed');
 return {reconciled:true,version:record.version,state:record.state,metadataDigest:record.metadata_digest,inventoryDigest:record.snapshotDigest};
}
