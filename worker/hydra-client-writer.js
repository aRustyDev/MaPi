// Staging-only lifecycle writer. Authorities are separate private services;
// neither a journal entry nor deletion of a Hydra client revokes RP sessions.
const id=/^[A-Za-z0-9_-]{1,128}$/;
const hash=/^[a-f0-9]{64}$/;
const valid=v=>typeof v==='string'&&id.test(v);
const fresh=(proof,request)=>proof&&Object.keys(request).every(k=>proof[k]===request[k])&&Number.isSafeInteger(proof.expiresAt)&&proof.expiresAt>Date.now()&&proof.expiresAt-Date.now()<=30000;

// The journal claim and the authorization RPC can both outlive a proof.
export async function assertFreshWriterAuthorization(expiresAt, authorized) {
  if (Date.now() >= expiresAt || await authorized() !== true || Date.now() >= expiresAt) throw Error('Client writer authorization expired');
}

export async function stagingClientMetadataDigest(clientId,redirectUris){
  if(!valid(clientId)||!Array.isArray(redirectUris)||redirectUris.length<1||redirectUris.length>8)throw Error('Invalid client metadata');
  let prior='';for(const uri of redirectUris){
    if(typeof uri!=='string'||uri.length>2048||uri<=prior||/[\u0000-\u0020\u007f]/.test(uri))throw Error('Invalid client redirect');
    let parsed;try{parsed=new URL(uri)}catch{throw Error('Invalid client redirect')}
    if(parsed.protocol!=='https:'||!parsed.hostname||parsed.username||parsed.password||parsed.hash||uri.includes('#')||!uri.startsWith('https://'))throw Error('Invalid client redirect');prior=uri;
  }
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([1,clientId,redirectUris]))));
  return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
}

export async function writeStagingHydraClient(env,projectId,eventId,clientId,priorVersion,version,action,metadataDigest,invoke){
  if(env.MAPI_LOCAL_TEST!=='1'||env.MAPI_HYDRA_WRITER_STAGING_ENABLED!=='1'||env.MAPI_HYDRA_CLIENT_LIFECYCLE_STAGING_ENABLED!=='1'||!valid(projectId)||!valid(eventId)||!valid(clientId)||!valid(version)||!['create','revoke'].includes(action)||
    (action==='create'?(priorVersion!==null||typeof metadataDigest!=='string'||!hash.test(metadataDigest)):(!valid(priorVersion)||metadataDigest!==''))||
    !env.HYDRA_SESSION_AUTHORITY||!env.RECOVERY_CREDENTIAL_INVENTORY||!env.MAPI_INVENTORY_CONTROL_TOKEN||!env.RECOVERY_SECRET_POLICY_OBJECT||!env.MAPI_SECRET_POLICY_CONTROL_TOKEN)throw Error('Client lifecycle unavailable');
  const authorized=()=>env.HYDRA_SESSION_AUTHORITY.clientWriterJob(projectId,env.HYDRA_ISSUER);
  if(await authorized()!==true)throw Error('Client lifecycle denied');
  const source=env.RECOVERY_CREDENTIAL_INVENTORY.getByName(projectId),token=env.MAPI_INVENTORY_CONTROL_TOKEN,policy=env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global'),policyToken=env.MAPI_SECRET_POLICY_CONTROL_TOKEN;
  // Check availability before creating an event that would block a seal.
  if(action==='create'&&(!env.RECOVERY_CLIENT_METADATA_AUTHORITY||typeof env.RECOVERY_CLIENT_METADATA_AUTHORITY.getCreate!=='function'||!env.RECOVERY_CLIENT_SECRET_AUTHORITY))throw Error('Client creation authority unavailable');
  if(action==='revoke'&&(!env.RECOVERY_CLIENT_REVOCATION_AUTHORITY||typeof env.RECOVERY_CLIENT_REVOCATION_AUTHORITY.verifyRevocation!=='function'))throw Error('Client revocation authority unavailable');
  const ownershipRequest={version:1,nonce:crypto.randomUUID(),projectId,clientId,credentialVersion:version},ownership=await policy.authorizeStore(ownershipRequest);
  if(!fresh(ownership,ownershipRequest)||ownership.exclusiveOwnership!==true||ownership.authorized!==true||await authorized()!==true)throw Error('Client ownership unverified');
  await source.recordClient(token,projectId,eventId,clientId,priorVersion,version,action==='create'?'active':'revoked',metadataDigest);
  const row=await source.pendingClient(token,projectId,eventId);
  if(row?.applied===1){await policy.finishWriter(policyToken,projectId,eventId);return {applied:true,alreadyApplied:true};}
  if(!row||row.claimed!==0||row.client_id!==clientId||row.prior_version!==priorVersion||row.version!==version||row.state!==(action==='create'?'active':'revoked')||(action==='create'&&row.metadata_digest!==metadataDigest))throw Error('Client lifecycle outcome ambiguous');
  await policy.beginWriter(policyToken,projectId,eventId,env.HYDRA_ISSUER);
  const request={version:1,nonce:crypto.randomUUID(),projectId,issuer:env.HYDRA_ISSUER,eventId,clientId,credentialVersion:version,sequence:row.sequence};
  let body,path,expiresAt;
  if(action==='create'){
    const metadataRequest={...request,metadataDigest};
    const metadata=await env.RECOVERY_CLIENT_METADATA_AUTHORITY.getCreate(metadataRequest);
    if(!fresh(metadata,metadataRequest)||metadata.exclusiveOwnership!==true||metadata.writerLockHeld!==true||metadata.heldUntilRelease!==true||await stagingClientMetadataDigest(clientId,metadata.redirectUris)!==metadataDigest)throw Error('Client metadata unverified');
    const secret=await env.RECOVERY_CLIENT_SECRET_AUTHORITY.getByName(projectId).getWriterSecret(request);
    if(!fresh(secret,request)||secret.exclusiveOwnership!==true||secret.writerLockHeld!==true||secret.currentVersionVerified!==true||typeof secret.secret!=='string'||!/^[A-Za-z0-9_-]{43,256}$/.test(secret.secret)||Date.now()>=metadata.expiresAt)throw Error('Client secret unverified');
    expiresAt=Math.min(metadata.expiresAt,secret.expiresAt);body=JSON.stringify({clientId,secret:secret.secret,redirectUris:metadata.redirectUris});path='/mapi/staging-client-create';
  }else{
    const revocationRequest={...request,priorVersion:row.prior_version,metadataDigest:row.metadata_digest};
    const proof=await policy.authorizeRevocation(revocationRequest);
    if(!fresh(proof,revocationRequest)||proof.exclusiveOwnership!==true||proof.writerLockHeld!==true||proof.clientGrantsFenced!==true||proof.downstreamSessionsRevoked!==true||proof.inFlightDrained!==true||proof.heldUntilRelease!==true)throw Error('Client revocation unverified');
    expiresAt=proof.expiresAt;body=JSON.stringify({clientId});path='/mapi/staging-client-revoke';
  }
  const current=await source.pendingClient(token,projectId,eventId);
  if(!current||current.claimed!==0||current.applied!==0||current.sequence!==row.sequence||current.metadata_digest!==row.metadata_digest||await authorized()!==true||Date.now()>=expiresAt)throw Error('Client lifecycle changed');
  if(await source.claimClient(token,projectId,eventId)!==true)throw Error('Client lifecycle outcome ambiguous');
  await assertFreshWriterAuthorization(expiresAt,authorized);
  const result=await invoke({method:'POST',path,body});
  if(result.status!==200||result.body!==(action==='create'?'created':'deleted')||await authorized()!==true)throw Error('Client lifecycle outcome unconfirmed');
  await source.confirmClient(token,projectId,eventId,version,row.state);await policy.finishWriter(policyToken,projectId,eventId);return {applied:true,alreadyApplied:false};
}
