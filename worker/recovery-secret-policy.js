import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';
const id=/^[A-Za-z0-9_-]{1,128}$/;
function valid(v){return typeof v==='string'&&id.test(v)}
function enabled(env){if(env.MAPI_LOCAL_TEST!=='1'||env.MAPI_SECRET_POLICY_STAGING_ENABLED!=='1')throw Error('Secret policy disabled');}
function control(env,secret){enabled(env);const key=env.MAPI_SECRET_POLICY_CONTROL_TOKEN;if(typeof key!=='string'||!key||typeof secret!=='string'||secret.length!==key.length)throw Error('Secret policy denied');let diff=0;for(let i=0;i<key.length;i++)diff|=key.charCodeAt(i)^secret.charCodeAt(i);if(diff)throw Error('Secret policy denied');}
function fresh(proof,request){return proof&&Object.keys(request).every(k=>proof[k]===request[k])&&Number.isSafeInteger(proof.expiresAt)&&proof.expiresAt>Date.now()&&proof.expiresAt-Date.now()<=30000;}
function response(request,extra){return {...request,...extra,expiresAt:Date.now()+10000};}

// Global within one Hydra client namespace: identical client IDs cannot be
// independently assigned to different projects. All locks are durable and do
// not expire automatically. This is a staging reference, not deployment proof.
export class RecoverySecretPolicy extends DurableObject {
 constructor(ctx,env){super(ctx,env);ctx.storage.sql.exec(`
   CREATE TABLE IF NOT EXISTS policy_owner (client_id TEXT PRIMARY KEY,project_id TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS policy_writer (client_id TEXT PRIMARY KEY,project_id TEXT NOT NULL,event_id TEXT NOT NULL,version TEXT NOT NULL,sequence INTEGER NOT NULL);
   CREATE TABLE IF NOT EXISTS policy_recovery (project_id TEXT PRIMARY KEY,recovery_id TEXT NOT NULL UNIQUE,epoch TEXT NOT NULL,inventory_digest TEXT NOT NULL);
 `);}
 owner(project,client){return this.ctx.storage.sql.exec('SELECT 1 FROM policy_owner WHERE client_id=? AND project_id=?',client,project).toArray().length===1;}
 async registerOwner(secret,projectId,clientId){
  control(this.env,secret);if(!valid(projectId)||!valid(clientId))throw Error('Invalid client ownership');const authority=this.env.RECOVERY_OWNER_AUTHORITY;if(!authority||typeof authority.verifyOwnership!=='function')throw Error('Ownership authority unavailable');
  const request={version:1,nonce:crypto.randomUUID(),projectId,clientId},proof=await authority.verifyOwnership(request);if(!fresh(proof,request)||proof.exclusiveOwnership!==true||proof.verified!==true)throw Error('Client ownership unverified');
  return this.ctx.storage.transactionSync(()=>{if(Date.now()>=proof.expiresAt)throw Error('Ownership proof expired');const sql=this.ctx.storage.sql;sql.exec('INSERT OR IGNORE INTO policy_owner VALUES (?,?)',clientId,projectId);if(!this.owner(projectId,clientId))throw Error('Client owned by another project');return true;});
 }
 async beginWriter(secret,projectId,eventId,issuer){
  control(this.env,secret);if(!valid(projectId)||!valid(eventId)||typeof issuer!=='string')throw Error('Invalid writer request');const source=this.env.RECOVERY_CREDENTIAL_INVENTORY?.getByName(projectId),token=this.env.MAPI_INVENTORY_CONTROL_TOKEN,authority=this.env.HYDRA_SESSION_AUTHORITY;
  if(!source||!token||!authority||typeof authority.clientWriterJob!=='function')throw Error('Writer authority unavailable');
  const row=await source.pendingClient(token,projectId,eventId);if(!row||row.applied!==0||row.claimed!==0||!['active','revoked'].includes(row.state)||!this.owner(projectId,row.client_id)||await authority.clientWriterJob(projectId,issuer)!==true)throw Error('Writer not ready');
  return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql;if(sql.exec('SELECT 1 FROM policy_recovery WHERE project_id=?',projectId).toArray().length)throw Error('Recovery barrier held');
    const previous=sql.exec('SELECT * FROM policy_writer WHERE client_id=?',row.client_id).toArray()[0];if(previous){if(previous.project_id!==projectId||previous.event_id!==eventId||previous.version!==row.version||previous.sequence!==row.sequence)throw Error('Client writer locked');return true;}
    sql.exec('INSERT INTO policy_writer VALUES (?, ?, ?, ?, ?)',row.client_id,projectId,eventId,row.version,row.sequence);return true;});
 }
 async finishWriter(secret,projectId,eventId){
  control(this.env,secret);if(!valid(projectId)||!valid(eventId))throw Error('Invalid writer request');const source=this.env.RECOVERY_CREDENTIAL_INVENTORY?.getByName(projectId),token=this.env.MAPI_INVENTORY_CONTROL_TOKEN;if(!source||!token)throw Error('Writer inventory unavailable');
  const row=await source.pendingClient(token,projectId,eventId);if(!row||row.applied!==1)throw Error('Writer outcome unresolved');
  return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql,lock=sql.exec('SELECT * FROM policy_writer WHERE client_id=?',row.client_id).toArray()[0];if(!lock||lock.event_id!==eventId)return true;
    if(lock.project_id!==projectId||lock.version!==row.version||lock.sequence!==row.sequence)throw Error('Writer lock mismatch');sql.exec('DELETE FROM policy_writer WHERE project_id=? AND event_id=? AND client_id=? AND version=? AND sequence=?',projectId,eventId,row.client_id,row.version,row.sequence);if(sql.exec('SELECT changes() n').one().n!==1)throw Error('Writer lock mismatch');return true;});
 }
 async freezeRecovery(secret,projectId,recoveryId,epoch,inventoryDigest){
  control(this.env,secret);if(!valid(projectId)||!valid(recoveryId)||!valid(epoch)||typeof inventoryDigest!=='string'||!/^[a-f0-9]{64}$/.test(inventoryDigest))throw Error('Invalid recovery lock');
  const authority=this.env.RECOVERY_DRAIN_AUTHORITY;if(!authority||typeof authority.verifyDrain!=='function')throw Error('Recovery drain authority unavailable');
  const request={version:1,nonce:crypto.randomUUID(),projectId,recoveryId,epoch,inventoryDigest},proof=await authority.verifyDrain(request);
  if(!fresh(proof,request)||proof.writersDrained!==true||proof.heldUntilRelease!==true||proof.currentSecretsVerified!==true)throw Error('Recovery drain not verified');
  return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql;if(Date.now()>=proof.expiresAt||sql.exec('SELECT 1 FROM policy_writer WHERE project_id=? LIMIT 1',projectId).toArray().length)throw Error('Recovery writers remain active');
    const existing=sql.exec('SELECT * FROM policy_recovery WHERE project_id=?',projectId).toArray()[0];if(existing){if(existing.recovery_id!==recoveryId||existing.epoch!==epoch||existing.inventory_digest!==inventoryDigest)throw Error('Recovery lock conflict');return true;}
    sql.exec('INSERT INTO policy_recovery VALUES (?, ?, ?, ?)',projectId,recoveryId,epoch,inventoryDigest);return true;});
 }
 async releaseRecovery(secret,projectId,recoveryId,epoch){
  control(this.env,secret);const sql=this.ctx.storage.sql,row=sql.exec('SELECT * FROM policy_recovery WHERE project_id=?',projectId).toArray()[0];if(!row||row.recovery_id!==recoveryId||row.epoch!==epoch)throw Error('Recovery lock mismatch');
  const authority=this.env.RECOVERY_DRAIN_AUTHORITY;if(!authority||typeof authority.verifyRelease!=='function')throw Error('Recovery release authority unavailable');
  const request={version:1,nonce:crypto.randomUUID(),projectId,recoveryId,epoch,inventoryDigest:row.inventory_digest},proof=await authority.verifyRelease(request);if(!fresh(proof,request)||proof.reopened!==true)throw Error('Recovery release unverified');
  return this.ctx.storage.transactionSync(()=>{if(Date.now()>=proof.expiresAt)throw Error('Recovery release expired');sql.exec('DELETE FROM policy_recovery WHERE project_id=? AND recovery_id=? AND epoch=? AND inventory_digest=?',projectId,recoveryId,epoch,row.inventory_digest);if(sql.exec('SELECT changes() n').one().n!==1)throw Error('Recovery lock changed');return true;});
 }
 authorizeStore(request){enabled(this.env);if(!request||!valid(request.projectId)||!valid(request.clientId)||!valid(request.credentialVersion)||!valid(request.nonce)||!this.owner(request.projectId,request.clientId))throw Error('Secret storage ownership denied');return response(request,{exclusiveOwnership:true,authorized:true});}
 async authorizeWriter(request){
  enabled(this.env);if(!request||!valid(request.projectId)||!valid(request.clientId)||!valid(request.eventId)||!valid(request.credentialVersion)||!valid(request.nonce)||!Number.isSafeInteger(request.sequence)||!this.owner(request.projectId,request.clientId))throw Error('Writer ownership denied');
  const check=()=>!!this.ctx.storage.sql.exec('SELECT 1 FROM policy_writer WHERE project_id=? AND client_id=? AND event_id=? AND version=? AND sequence=?',request.projectId,request.clientId,request.eventId,request.credentialVersion,request.sequence).toArray().length&&!this.ctx.storage.sql.exec('SELECT 1 FROM policy_recovery WHERE project_id=?',request.projectId).toArray().length;
  if(!check())throw Error('Writer lock unavailable');const source=this.env.RECOVERY_CREDENTIAL_INVENTORY?.getByName(request.projectId),token=this.env.MAPI_INVENTORY_CONTROL_TOKEN;if(!source||!token)throw Error('Writer inventory unavailable');
  const row=await source.pendingClient(token,request.projectId,request.eventId);if(!row||row.applied!==0||row.claimed!==0||row.client_id!==request.clientId||row.version!==request.credentialVersion||row.sequence!==request.sequence||row.state!=='active'||!check())throw Error('Writer lock changed');return response(request,{exclusiveOwnership:true,writerLockHeld:true,currentVersionVerified:true});
 }
 async authorizeRevocation(request){
  enabled(this.env);if(this.env.MAPI_HYDRA_CLIENT_LIFECYCLE_STAGING_ENABLED!=='1'||!request||!valid(request.projectId)||!valid(request.clientId)||!valid(request.eventId)||!valid(request.credentialVersion)||!valid(request.nonce)||!Number.isSafeInteger(request.sequence)||!this.owner(request.projectId,request.clientId))throw Error('Revocation ownership denied');
  const check=()=>!!this.ctx.storage.sql.exec('SELECT 1 FROM policy_writer WHERE project_id=? AND client_id=? AND event_id=? AND version=? AND sequence=?',request.projectId,request.clientId,request.eventId,request.credentialVersion,request.sequence).toArray().length&&!this.ctx.storage.sql.exec('SELECT 1 FROM policy_recovery WHERE project_id=?',request.projectId).toArray().length;
  const source=this.env.RECOVERY_CREDENTIAL_INVENTORY?.getByName(request.projectId),token=this.env.MAPI_INVENTORY_CONTROL_TOKEN,authority=this.env.RECOVERY_CLIENT_REVOCATION_AUTHORITY;
  if(!check()||!source||!token||!authority||typeof authority.verifyRevocation!=='function')throw Error('Revocation authority unavailable');
  const row=await source.pendingClient(token,request.projectId,request.eventId);if(!row||row.state!=='revoked'||row.prior_version===null||row.claimed!==0||row.applied!==0||row.client_id!==request.clientId||row.version!==request.credentialVersion||row.prior_version!==request.priorVersion||row.metadata_digest!==request.metadataDigest||row.sequence!==request.sequence||!check())throw Error('Revocation lock changed');
  const proof=await authority.verifyRevocation(request);if(!fresh(proof,request)||proof.clientGrantsFenced!==true||proof.downstreamSessionsRevoked!==true||proof.inFlightDrained!==true||proof.heldUntilRelease!==true||!check())throw Error('Revocation drain unverified');
  const current=await source.pendingClient(token,request.projectId,request.eventId);if(!current||current.claimed!==0||current.applied!==0||current.sequence!==row.sequence||current.state!=='revoked'||!check()||Date.now()>=proof.expiresAt)throw Error('Revocation changed');
  return {...request,exclusiveOwnership:true,writerLockHeld:true,clientGrantsFenced:true,downstreamSessionsRevoked:true,inFlightDrained:true,heldUntilRelease:true,expiresAt:Math.min(proof.expiresAt,Date.now()+10000)};
 }
 async authorizeRecoveryRevocation(request){
  enabled(this.env);if(this.env.MAPI_HYDRA_CLIENT_RECOVERY_STAGING_ENABLED!=='1'||!request||!valid(request.projectId)||!valid(request.clientId)||!valid(request.recoveryId)||!valid(request.epoch)||!valid(request.credentialVersion)||!valid(request.nonce)||typeof request.inventoryDigest!=='string'||!/^[a-f0-9]{64}$/.test(request.inventoryDigest)||typeof request.metadataDigest!=='string'||!this.owner(request.projectId,request.clientId))throw Error('Recovery revocation ownership denied');
  const check=()=>!!this.ctx.storage.sql.exec('SELECT 1 FROM policy_recovery WHERE project_id=? AND recovery_id=? AND epoch=? AND inventory_digest=?',request.projectId,request.recoveryId,request.epoch,request.inventoryDigest).toArray().length;
  const source=this.env.RECOVERY_CREDENTIAL_INVENTORY?.getByName(request.projectId),token=this.env.MAPI_INVENTORY_CONTROL_TOKEN,authority=this.env.RECOVERY_CLIENT_REVOCATION_AUTHORITY;
  if(!check()||!source||!token||!authority||typeof authority.verifyRecoveryRevocation!=='function')throw Error('Recovery revocation authority unavailable');
  const row=await source.client(token,request.projectId,request.recoveryId,request.epoch,request.clientId);
  if(!row||row.state!=='revoked'||row.version!==request.credentialVersion||row.metadata_digest!==request.metadataDigest||row.snapshotDigest!==request.inventoryDigest||!check())throw Error('Recovery revocation inventory changed');
  const proof=await authority.verifyRecoveryRevocation(request);
  if(!fresh(proof,request)||proof.clientGrantsFenced!==true||proof.downstreamSessionsRevoked!==true||proof.inFlightDrained!==true||proof.heldUntilRelease!==true||!check())throw Error('Recovery revocation drain unverified');
  const current=await source.client(token,request.projectId,request.recoveryId,request.epoch,request.clientId);
  if(!current||current.state!=='revoked'||current.version!==row.version||current.metadata_digest!==row.metadata_digest||current.snapshotDigest!==row.snapshotDigest||!check()||Date.now()>=proof.expiresAt)throw Error('Recovery revocation changed');
  return {...request,exclusiveOwnership:true,writersDrained:true,clientGrantsFenced:true,downstreamSessionsRevoked:true,inFlightDrained:true,heldUntilRelease:true,expiresAt:Math.min(proof.expiresAt,Date.now()+10000)};
 }
 async authorizeRecovery(request){
  enabled(this.env);if(!request||!valid(request.projectId)||!valid(request.clientId)||!valid(request.recoveryId)||!valid(request.epoch)||!valid(request.credentialVersion)||!valid(request.nonce)||typeof request.inventoryDigest!=='string'||!/^[a-f0-9]{64}$/.test(request.inventoryDigest)||!this.owner(request.projectId,request.clientId))throw Error('Recovery ownership denied');
  const check=()=>!!this.ctx.storage.sql.exec('SELECT 1 FROM policy_recovery WHERE project_id=? AND recovery_id=? AND epoch=? AND inventory_digest=?',request.projectId,request.recoveryId,request.epoch,request.inventoryDigest).toArray().length;
  if(!check())throw Error('Recovery lock unavailable');const source=this.env.RECOVERY_CREDENTIAL_INVENTORY?.getByName(request.projectId),token=this.env.MAPI_INVENTORY_CONTROL_TOKEN;if(!source||!token)throw Error('Recovery inventory unavailable');
  const row=await source.client(token,request.projectId,request.recoveryId,request.epoch,request.clientId);if(!row||row.state!=='active'||row.version!==request.credentialVersion||row.snapshotDigest!==request.inventoryDigest||!check())throw Error('Recovery lock changed');return response(request,{exclusiveOwnership:true,writersDrained:true,heldUntilRelease:true,secretVersionCurrent:true});
 }
}
export class RecoverySecretPolicyService extends WorkerEntrypoint {
 authorizeStore(request){return this.env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global').authorizeStore(request)}
 authorizeWriter(request){return this.env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global').authorizeWriter(request)}
 authorizeRecovery(request){return this.env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global').authorizeRecovery(request)}
}
export default {fetch(){return new Response(null,{status:404});}};
