// Staging integration boundary for a consumer that has already verified each
// signature, token binding and nonce. It must keep every side effect inside
// `effect` and return only after all of them have reached a terminal outcome.
// This helper is not mounted on the unexposed FAPI prototype by itself.
export async function withStagingReplayClaims(env,projectId,claims,effect){
  if(env.MAPI_LOCAL_TEST!=='1'||env.MAPI_REPLAY_WRITER_STAGING_ENABLED!=='1'||typeof projectId!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(projectId)||!Array.isArray(claims)||claims.length<1||claims.length>2||typeof effect!=='function'||!env.RECOVERY_CREDENTIAL_INVENTORY||!env.MAPI_INVENTORY_CONTROL_TOKEN)throw Error('Replay writer unavailable');
  const entries=structuredClone(claims),ids=new Set();
  for(const row of entries){if(!row||!['assertion','dpop'].includes(row.kind)||typeof row.actor!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(row.actor)||typeof row.proofDigest!=='string'||!/^[a-f0-9]{64}$/.test(row.proofDigest)||!Number.isSafeInteger(row.expiresAt)||row.expiresAt<0||typeof row.operationId!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(row.operationId)||ids.has(row.operationId))throw Error('Invalid replay writer input');ids.add(row.operationId);}
  const source=env.RECOVERY_CREDENTIAL_INVENTORY.getByName(projectId),token=env.MAPI_INVENTORY_CONTROL_TOKEN;
  for(const row of entries){const result=await source.claimReplay(token,projectId,row.kind,row.actor,row.proofDigest,row.expiresAt,row.operationId);if(!result?.claimed)throw Error('Replay denied or operation outcome ambiguous');}
  // An exception or unknown side-effect outcome intentionally leaves claims
  // pending. A separate authority must drain the writer before resolving them.
  const outcome=await effect();if(!outcome||outcome.settled!==true)throw Error('Replay effect not settled');
  for(const row of entries)await source.settleReplay(token,projectId,row.operationId);
  return outcome.value;
}
