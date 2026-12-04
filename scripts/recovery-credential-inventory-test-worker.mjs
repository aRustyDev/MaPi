import { DurableObject } from 'cloudflare:workers';
import { RecoveryCredentialInventory, snapshotDigest } from '../worker/recovery-credential-inventory.js';
import { mergeRecoveryReplayPage } from '../worker/recovery-replay.js';
import { withStagingReplayClaims } from '../worker/recovery-replay-writer.js';
import { RecoverySecretAuthority, bootstrapCustodyDigest } from '../worker/recovery-secret-authority.js';
import { RecoveryRPSessionGate } from '../worker/recovery-rp-session-gate.js';
import { RecoveryBootstrapRPAuthority, bootstrapRPPayload, bootstrapRPDigest } from '../worker/recovery-bootstrap-rp-authority.js';
import { RecoveryBootstrapSourceAuthority, bootstrapSourcePayload } from '../worker/recovery-bootstrap-source-authority.js';
import { RecoveryBootstrapAuthority, bootstrapEvidencePayload } from '../worker/recovery-bootstrap-authority.js';
import { bootstrapHTTPAuthority, bootstrapSourceHTTPAuthority, handleBootstrapVerification, handleBootstrapSourceVerification } from '../worker/recovery-bootstrap-http.js';
import { bootstrapAdminHTTPNamespace, handleBootstrapAdmin } from '../worker/recovery-bootstrap-admin-http.js';
import { recoveryControlHTTPAuthority, handleRecoveryControl } from '../worker/recovery-control-http.js';
import { inventoryHTTPNamespace, handleInventoryRequest } from '../worker/recovery-inventory-http.js';
import { custodyHTTPNamespace, handleCustodyRequest } from '../worker/recovery-custody-http.js';
import { policyHTTPNamespace, handlePolicyRequest } from '../worker/recovery-policy-http.js';
import { RecoverySecretPolicy } from '../worker/recovery-secret-policy.js';
import { reconcileStagingHydraClient } from '../worker/hydra-client-recovery.js';
import { writeStagingHydraClient, stagingClientMetadataDigest } from '../worker/hydra-client-writer.js';

function bootstrapAdminForFixture(env,role,action='register',loseAcknowledgment=false){
 const tokens={bootstrap:'bootstrap_secret',client:'source_secret',replay:'source_secret',rp:'rp_authority_secret'},audiences={bootstrap:'bootstrap-register',client:'client-register',replay:'replay-register',rp:'rp-register'},aud=action==='advance'?'rp-advance':action==='status'?'rp-status':audiences[role];
 const remote={MAPI_LOCAL_TEST:'1',MAPI_RECOVERY_AUTHORITY_HTTP_STAGING_ENABLED:'1',MAPI_BOOTSTRAP_REGISTER_ACCESS_AUD:audiences.bootstrap,MAPI_CLIENT_SOURCE_REGISTER_ACCESS_AUD:audiences.client,MAPI_REPLAY_SOURCE_REGISTER_ACCESS_AUD:audiences.replay,MAPI_RP_REGISTER_ACCESS_AUD:audiences.rp,MAPI_RP_ADVANCE_ACCESS_AUD:'rp-advance',MAPI_RP_STATUS_ACCESS_AUD:'rp-status',RECOVERY_BOOTSTRAP_AUTHORITY:env.SIGNED_BOOTSTRAP,RECOVERY_BOOTSTRAP_SOURCE_AUTHORITY:env.SIGNED_SOURCE,RECOVERY_BOOTSTRAP_RP_AUTHORITY:env.SIGNED_RP_AUTHORITY,MAPI_BOOTSTRAP_AUTHORITY_CONTROL_TOKEN:tokens.bootstrap,MAPI_BOOTSTRAP_SOURCE_CONTROL_TOKEN:tokens.client,MAPI_BOOTSTRAP_RP_CONTROL_TOKEN:tokens.rp};
 return bootstrapAdminHTTPNamespace({origin:'https://authority.example',clientId:aud,clientSecret:'access-secret',controlToken:tokens[role],role,action,fetcher:async(url,options)=>{
  const request=new Request(url,options);if(request.headers.get('cf-access-client-id')!==aud||request.headers.get('cf-access-client-secret')!=='access-secret')return new Response(null,{status:403});
  const body=await request.clone().text();if(Object.values(tokens).some(token=>body.includes(token)))throw Error('bootstrap control token crossed HTTP');
  const response=await handleBootstrapAdmin(request,remote,{access:{aud}});if(loseAcknowledgment&&response.ok){loseAcknowledgment=false;throw Error('synthetic lost acknowledgement');}return response;
 }});
}

function custodyForFixture(env){return custodyHTTPNamespace({origin:'https://custody.example',clientId:'custody-client',clientSecret:'access-secret',controlToken:'vault_secret',fetcher:async(url,options)=>{
 const request=new Request(url,options),method=new URL(url).pathname.split('/').at(-1);
 if(request.headers.get('cf-access-client-id')!=='custody-client'||request.headers.get('cf-access-client-secret')!=='access-secret')return new Response(null,{status:403});
 if((await request.clone().text()).includes('vault_secret'))throw Error('vault control token crossed HTTP');
 return handleCustodyRequest(request,{[`MAPI_CUSTODY_${method.toUpperCase()}_ACCESS_AUD`]:'custody-audience',RECOVERY_CLIENT_SECRET_AUTHORITY:env.SECRET_AUTHORITY,MAPI_SECRET_CONTROL_TOKEN:'vault_secret'},{access:{aud:'custody-audience'}});
}});}

function fixtureControl(operation,audience,binding,namespace){return recoveryControlHTTPAuthority({origin:'https://authority.example',clientId:operation,clientSecret:'secret',operation,fetcher:async(url,options)=>{
 const request=new Request(url,options);if(request.headers.get('cf-access-client-id')!==operation||request.headers.get('cf-access-client-secret')!=='secret')return new Response(null,{status:403});
 return handleRecoveryControl(request,{[audience]:operation,[binding]:namespace},{access:{aud:operation}});
}});}
function policyForFixture(env){return policyHTTPNamespace({origin:'https://policy.example',clientId:'policy',clientSecret:'access-secret',controlToken:'policy_secret',fetcher:async(url,options)=>{
 const request=new Request(url,options),method=new URL(url).pathname.split('/').at(-1);
 if(request.headers.get('cf-access-client-id')!=='policy'||request.headers.get('cf-access-client-secret')!=='access-secret')return new Response(null,{status:403});
 if((await request.clone().text()).includes('policy_secret'))throw Error('policy control token crossed HTTP');
 return handlePolicyRequest(request,{[`MAPI_POLICY_${method.toUpperCase()}_ACCESS_AUD`]:'policy-audience',RECOVERY_SECRET_POLICY_OBJECT:env.SECRET_POLICY,MAPI_SECRET_POLICY_CONTROL_TOKEN:'policy_secret'},{access:{aud:'policy-audience'}});
}});}

export class InventoryAuthority extends DurableObject {
  setEnabled(value){this.enabled=value;}
  pauseNext(){this.pause=true;}
  waiting(){return this.paused===true;}
  resume(){if(!this.continue)throw Error('no seal paused');this.continue();this.continue=null;}
  async verifySeal(request){if(this.pause){this.pause=false;this.paused=true;await new Promise(resolve=>{this.continue=resolve});this.paused=false;}return {...request,bootstrapComplete:!!this.enabled,allWritersIntegrated:!!this.enabled,writersDrained:!!this.enabled,heldUntilRelease:!!this.enabled,expiresAt:Date.now()+10000};}
  async verifyBootstrap(request){return {...request,clientsComplete:!!this.enabled,replayHistoryComplete:!!this.enabled,writersDrained:!!this.enabled,heldUntilRelease:!!this.enabled,expiresAt:Date.now()+10000};}
  async verifyRelease(request){return {...request,reopened:!!this.enabled,expiresAt:Date.now()+10000};}
  async verifyClientOutcome(request){return {...request,applied:false,writerDrained:!!this.enabled,outcomeVerified:!!this.enabled,heldUntilRelease:!!this.enabled,expiresAt:Date.now()+10000};}
  setRevocationTTL(value){this.revocationTTL=value;}
  async verifyRecoveryRevocation(request){return this.verifyRevocation(request);}
  async verifyRevocation(request){return {...request,clientGrantsFenced:!!this.enabled,downstreamSessionsRevoked:!!this.enabled,inFlightDrained:!!this.enabled,heldUntilRelease:!!this.enabled,expiresAt:Date.now()+(this.revocationTTL??30000)};}
  async verifyReplayOutcome(request){return {...request,writerDrained:!!this.enabled,responsesDrained:!!this.enabled,outcomeSettled:!!this.enabled,heldUntilRelease:!!this.enabled,expiresAt:Date.now()+10000};}
}
export class InventoryFixture extends RecoveryCredentialInventory {
  constructor(ctx,env){const audiences={'inventory-seal':'MAPI_INVENTORY_SEAL_ACCESS_AUD','inventory-release':'MAPI_INVENTORY_RELEASE_ACCESS_AUD','client-outcome':'MAPI_CLIENT_OUTCOME_ACCESS_AUD','replay-outcome':'MAPI_REPLAY_OUTCOME_ACCESS_AUD'};
    const authorities=Object.keys(audiences).map(operation=>recoveryControlHTTPAuthority({origin:'https://authority.example',clientId:operation,clientSecret:'secret',operation,fetcher:async(url,options)=>{
      const request=new Request(url,options);if(request.headers.get('cf-access-client-id')!==operation||request.headers.get('cf-access-client-secret')!=='secret')return new Response(null,{status:403});
      return handleRecoveryControl(request,{[audiences[operation]]:operation,RECOVERY_INVENTORY_CONTROL_AUTHORITY:env.INVENTORY_AUTHORITY},{access:{aud:operation}});
    }}));
    super(ctx,{...env,RECOVERY_INVENTORY_AUTHORITY:{verifyBootstrap:request=>env.INVENTORY_AUTHORITY.getByName(request.projectId).verifyBootstrap(request),...Object.assign({},...authorities)}});}
  evict(){this.ctx.abort('synthetic inventory restart');}
  productionDisabled(secret,projectId){const old=this.env.MAPI_LOCAL_TEST;try{this.env.MAPI_LOCAL_TEST='0';try{this.status(secret,projectId);return false}catch{return true}}finally{this.env.MAPI_LOCAL_TEST=old}}
}
export class SignedBootstrapFixture extends RecoveryBootstrapAuthority {
 constructor(ctx,env){ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS test_hold (singleton INTEGER PRIMARY KEY, drain INTEGER NOT NULL, custody INTEGER NOT NULL, rp INTEGER NOT NULL)');ctx.storage.sql.exec('INSERT OR IGNORE INTO test_hold VALUES (1,0,0,0)');const allowed=k=>ctx.storage.sql.exec('SELECT * FROM test_hold WHERE singleton=1').one()[k]===1;
  const source=kind=>bootstrapSourceHTTPAuthority({origin:'https://authority.example',clientId:kind,clientSecret:'secret',kind,fetcher:async(url,options)=>{
    const request=new Request(url,options),aud=kind+'-audience';
    if(request.headers.get('cf-access-client-id')!==kind||request.headers.get('cf-access-client-secret')!=='secret')return new Response(null,{status:403});
    return handleBootstrapSourceVerification(request,{MAPI_CLIENT_SOURCE_ACCESS_AUD:'client-audience',MAPI_REPLAY_SOURCE_ACCESS_AUD:'replay-audience',RECOVERY_BOOTSTRAP_SOURCE_AUTHORITY:env.SIGNED_SOURCE},{access:{aud}});
  }});
  const rpAuthority=recoveryControlHTTPAuthority({origin:'https://authority.example',clientId:'rp',clientSecret:'secret',operation:'rp-controls',fetcher:async(url,options)=>{if(!allowed('rp'))throw Error('synthetic RP coverage denied');return handleRecoveryControl(new Request(url,options),{MAPI_RP_CONTROLS_ACCESS_AUD:'rp-audience',RECOVERY_BOOTSTRAP_RP_AUTHORITY:env.SIGNED_RP_AUTHORITY},{access:{aud:'rp-audience'}})}});
  super(ctx,{...env,RECOVERY_BOOTSTRAP_CLIENT_AUTHORITY:source('client'),RECOVERY_BOOTSTRAP_REPLAY_AUTHORITY:source('replay'),RECOVERY_BOOTSTRAP_DRAIN_AUTHORITY:{async verifyHold(r){return {...r,writersDrained:allowed('drain'),heldUntilRelease:allowed('drain'),expiresAt:Date.now()+10000}}},RECOVERY_BOOTSTRAP_CUSTODY_AUTHORITY:{async verifyCustody(r){if(!allowed('custody'))throw Error('synthetic custody denied');return custodyForFixture(env).getByName(r.projectId).verifyCustody(r)}},RECOVERY_BOOTSTRAP_RP_AUTHORITY:rpAuthority});
 }
 setHold(value){this.ctx.storage.sql.exec('UPDATE test_hold SET drain=?,custody=?,rp=? WHERE singleton=1',value?1:0,value?1:0,value?1:0);}
 setDependency(name,value){if(!['drain','custody','rp'].includes(name))throw Error('invalid synthetic dependency');this.ctx.storage.sql.exec(`UPDATE test_hold SET ${name}=? WHERE singleton=1`,value?1:0);}
 async productionDisabled(request){const old=this.env.MAPI_LOCAL_TEST;try{this.env.MAPI_LOCAL_TEST='0';try{await this.verifyBootstrap(request);return false}catch{return true}}finally{this.env.MAPI_LOCAL_TEST=old}}
 evict(){this.ctx.abort('synthetic bootstrap authority restart');}
}
export class SignedSourceFixture extends RecoveryBootstrapSourceAuthority {
 constructor(ctx,env){ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS test_source_hold (singleton INTEGER PRIMARY KEY,enabled INTEGER NOT NULL)');ctx.storage.sql.exec('INSERT OR IGNORE INTO test_source_hold VALUES (1,0)');const held=()=>ctx.storage.sql.exec('SELECT enabled FROM test_source_hold WHERE singleton=1').one().enabled===1;super(ctx,{...env,RECOVERY_BOOTSTRAP_SOURCE_DRAIN:{async verifyHold(r){return {...r,writersIntegrated:held(),writersDrained:held(),sourceComplete:held(),heldUntilRelease:held(),expiresAt:Date.now()+10000}}}});}
 setHold(value){this.ctx.storage.sql.exec('UPDATE test_source_hold SET enabled=?',value?1:0);}
 async productionDisabled(e,s){const old=this.env.MAPI_LOCAL_TEST;try{this.env.MAPI_LOCAL_TEST='0';try{await this.register('source_secret',e,s);return false}catch{return true}}finally{this.env.MAPI_LOCAL_TEST=old}}
 async duplicateKeysDenied(e,s){const old=this.env.MAPI_BOOTSTRAP_REPLAY_PUBLIC_JWK;try{this.env.MAPI_BOOTSTRAP_REPLAY_PUBLIC_JWK=this.env.MAPI_BOOTSTRAP_CLIENT_PUBLIC_JWK;try{await this.register('source_secret',e,s);return false}catch{return true}}finally{this.env.MAPI_BOOTSTRAP_REPLAY_PUBLIC_JWK=old}}
}
export class SignedRPAuthorityFixture extends RecoveryBootstrapRPAuthority {
 constructor(ctx,env){ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS test_rp_inventory (singleton INTEGER PRIMARY KEY,enabled INTEGER NOT NULL,barriers INTEGER NOT NULL)');ctx.storage.sql.exec('INSERT OR IGNORE INTO test_rp_inventory VALUES (1,0,0)');const held=()=>ctx.storage.sql.exec('SELECT enabled FROM test_rp_inventory WHERE singleton=1').one().enabled===1;
  const control=(operation,audience,binding,method)=>recoveryControlHTTPAuthority({origin:'https://authority.example',clientId:operation,clientSecret:'secret',operation,fetcher:async(url,options)=>{
   const request=new Request(url,options);if(request.headers.get('cf-access-client-id')!==operation||request.headers.get('cf-access-client-secret')!=='secret')return new Response(null,{status:403});
   const namespace={getByName:()=>({[method]:async r=>{const good=operation==='rp-inventory'?held():ctx.storage.sql.exec('SELECT barriers FROM test_rp_inventory WHERE singleton=1').one().barriers===1;return operation==='rp-inventory'?{...r,inventoryComplete:good,writersDrained:good,heldUntilRelease:good,expiresAt:Date.now()+10000}:{...r,allBarriersVerified:good,noRollback:good,heldUntilRelease:good,expiresAt:Date.now()+10000};}})};
   return handleRecoveryControl(request,{[audience]:operation,[binding]:namespace},{access:{aud:operation}});
  }});
  super(ctx,{...env,RECOVERY_BOOTSTRAP_RP_GATES:env.SIGNED_RP_GATE,RECOVERY_BOOTSTRAP_RP_INVENTORY_AUTHORITY:control('rp-inventory','MAPI_RP_INVENTORY_ACCESS_AUD','RECOVERY_RP_INVENTORY_AUTHORITY','verifyInventory'),RECOVERY_BOOTSTRAP_RP_HOLD_AUTHORITY:control('rp-held','MAPI_RP_HELD_ACCESS_AUD','RECOVERY_RP_HOLD_AUTHORITY','verifyHeld')});}
 setHold(value){this.ctx.storage.sql.exec('UPDATE test_rp_inventory SET enabled=?,barriers=?',value?1:0,value?1:0);}
 setBarriers(value){this.ctx.storage.sql.exec('UPDATE test_rp_inventory SET barriers=?',value?1:0);}
 pauseNextEvidence(){this.pauseEvidence=true;}
 evidencePaused(){return this.evidenceWaiting===true;}
 resumeEvidence(){if(!this.evidenceContinue)throw Error('no RP evidence paused');this.evidenceContinue();this.evidenceContinue=null;}
 async evidence(request){const result=await super.evidence(request);if(this.pauseEvidence){this.pauseEvidence=false;this.evidenceWaiting=true;await new Promise(resolve=>{this.evidenceContinue=resolve});this.evidenceWaiting=false;}return result;}
 async productionDisabled(e,s){const old=this.env.MAPI_LOCAL_TEST;try{this.env.MAPI_LOCAL_TEST='0';try{await this.register('rp_authority_secret',e,s);return false}catch{return true}}finally{this.env.MAPI_LOCAL_TEST=old}}
 async duplicateKeysDenied(e,s){const old=this.env.MAPI_BOOTSTRAP_RP_PUBLIC_JWK;try{this.env.MAPI_BOOTSTRAP_RP_PUBLIC_JWK=this.env.MAPI_BOOTSTRAP_CLIENT_PUBLIC_JWK;try{await this.register('rp_authority_secret',e,s);return false}catch{return true}}finally{this.env.MAPI_BOOTSTRAP_RP_PUBLIC_JWK=old}}
 evict(){this.ctx.abort('synthetic RP authority restart');}
}
export class SignedInventoryFixture extends RecoveryCredentialInventory {
 constructor(ctx,env){const authority=bootstrapHTTPAuthority({origin:'https://authority.example',clientId:'client',clientSecret:'secret',fetcher:async(url,options)=>{
   const request=new Request(url,options);
   if(request.headers.get('cf-access-client-id')!=='client'||request.headers.get('cf-access-client-secret')!=='secret')return new Response(null,{status:403});
   return handleBootstrapVerification(request,{MAPI_BOOTSTRAP_ACCESS_AUD:'test-audience',RECOVERY_BOOTSTRAP_AUTHORITY:env.SIGNED_BOOTSTRAP},{access:{aud:'test-audience'}});
 }});super(ctx,{...env,RECOVERY_INVENTORY_AUTHORITY:authority});}
}
export class LegacyInventoryFixture extends DurableObject {
 async testUpgrade(format,sealed,captureBookmark=false){
  const sql=this.ctx.storage.sql,token=this.env.MAPI_INVENTORY_CONTROL_TOKEN,project='legacy_project',metadata='a'.repeat(64),proofDigest='e'.repeat(64),bootDigest='b'.repeat(64);
  sql.exec("CREATE TABLE inventory_state (singleton INTEGER PRIMARY KEY,project_id TEXT NOT NULL,sequence INTEGER NOT NULL,state TEXT NOT NULL,recovery_id TEXT,epoch TEXT,snapshot_digest TEXT);CREATE TABLE inventory_client (client_id TEXT PRIMARY KEY,version TEXT NOT NULL,state TEXT NOT NULL);CREATE TABLE inventory_client_history (event_id TEXT PRIMARY KEY,sequence INTEGER NOT NULL UNIQUE,client_id TEXT NOT NULL,prior_version TEXT,version TEXT NOT NULL,state TEXT NOT NULL,applied INTEGER NOT NULL,claimed INTEGER NOT NULL,UNIQUE(client_id,version));CREATE TABLE inventory_replay (kind TEXT NOT NULL,actor TEXT NOT NULL,proof_digest TEXT NOT NULL,expires_at INTEGER NOT NULL,operation_id TEXT NOT NULL UNIQUE,sequence INTEGER NOT NULL UNIQUE,settled INTEGER NOT NULL,PRIMARY KEY(kind,actor,proof_digest));CREATE TABLE inventory_seals (recovery_id TEXT PRIMARY KEY,epoch TEXT NOT NULL UNIQUE,sequence INTEGER NOT NULL,snapshot_digest TEXT NOT NULL);CREATE TABLE inventory_bootstrap (singleton INTEGER PRIMARY KEY,snapshot_digest TEXT NOT NULL,replay_through INTEGER NOT NULL)");
  if(format===2)sql.exec("ALTER TABLE inventory_client ADD COLUMN metadata_digest TEXT NOT NULL DEFAULT '';ALTER TABLE inventory_client_history ADD COLUMN metadata_digest TEXT NOT NULL DEFAULT ''");
  sql.exec("INSERT INTO inventory_client (client_id,version,state) VALUES ('legacy_client','v1','active')");if(format===2)sql.exec("UPDATE inventory_client SET metadata_digest=?",metadata);
  sql.exec("INSERT INTO inventory_client_history (event_id,sequence,client_id,prior_version,version,state,applied,claimed) VALUES ('legacy_event',1,'legacy_client',NULL,'v1','active',1,1)");sql.exec("INSERT INTO inventory_replay VALUES ('assertion','legacy_client',?,123456,'legacy_operation',2,1)",proofDigest);sql.exec('INSERT INTO inventory_bootstrap VALUES (1,?,100)',bootDigest);
  const clients=format===1?[['legacy_client','v1','active']]:[['legacy_client','v1','active',metadata]],payload=[format,project,2,clients,[['assertion','legacy_client',proofDigest,123456,2]]],hashBytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload)))),oldDigest=Array.from(hashBytes,b=>b.toString(16).padStart(2,'0')).join('');
  sql.exec('INSERT INTO inventory_state VALUES (1,?,2,?,?,?,?)',project,sealed?'sealed':'open',sealed?'legacy_recovery':null,sealed?'legacy_epoch':null,sealed?oldDigest:null);sql.exec('INSERT INTO inventory_seals VALUES (?,?,?,?)','historical','historical_epoch',1,'f'.repeat(64));if(sealed)sql.exec('INSERT INTO inventory_seals VALUES (?,?,?,?)','legacy_recovery','legacy_epoch',2,oldDigest);
  let oldBookmark=null;if(captureBookmark){await this.ctx.storage.sync();oldBookmark=await this.ctx.storage.getCurrentBookmark();}
  let allowed=false,mutate=false;const migration=recoveryControlHTTPAuthority({origin:'https://authority.example',clientId:'migration',clientSecret:'secret',operation:'inventory-migration',fetcher:async(url,options)=>{
   const namespace={getByName:()=>({async verify(r){if(mutate)sql.exec('UPDATE inventory_state SET sequence=sequence+1 WHERE singleton=1');return {...r,sourceVerified:allowed,operationIdentitiesVerified:allowed,metadataVerified:allowed,historicalSealsPreserved:allowed,backupRetained:allowed,writersDrained:allowed,heldUntilRelease:allowed,evidenceDigest:'c'.repeat(64),expiresAt:Date.now()+10000}}})};
   return handleRecoveryControl(new Request(url,options),{MAPI_INVENTORY_MIGRATION_ACCESS_AUD:'migration',RECOVERY_INVENTORY_MIGRATION_AUTHORITY:namespace},{access:{aud:'migration'}});
  }});const env={...this.env,MAPI_RECOVERY_INVENTORY_MIGRATION_ENABLED:'1',RECOVERY_INVENTORY_MIGRATION_AUTHORITY:migration,RECOVERY_INVENTORY_AUTHORITY:{async verifyRelease(r){return {...r,reopened:true,expiresAt:Date.now()+10000}},async verifySeal(r){return {...r,bootstrapComplete:true,allWritersIntegrated:true,writersDrained:true,heldUntilRelease:true,expiresAt:Date.now()+10000}}}};
  const obj=new RecoveryCredentialInventory(this.ctx,env),input=format===1?[{clientId:'legacy_client',metadataDigest:metadata}]:[];
  let blocked=false;try{obj.status(token,project)}catch{blocked=true}if(!blocked)throw Error('legacy state exposed before migration');
  if(sealed&&format===1){await rejects(()=>obj.migrateLegacy(token,project,input));if(sql.exec('SELECT snapshot_digest FROM inventory_state WHERE singleton=1').one().snapshot_digest!==oldDigest)throw Error('legacy seal changed');return captureBookmark?{ok:true,oldBookmark,oldDigest}:true;}
  await rejects(()=>obj.migrateLegacy(token,project,input));if(sql.exec('SELECT COUNT(*) n FROM inventory_format').one().n!==0)throw Error('unverified migration changed format');allowed=true;mutate=true;await rejects(()=>obj.migrateLegacy(token,project,input));mutate=false;sql.exec('UPDATE inventory_state SET sequence=2 WHERE singleton=1');if(sql.exec('SELECT COUNT(*) n FROM inventory_format').one().n!==0)throw Error('changed migration committed');
  await rejects(()=>obj.migrateLegacy('wrong',project,input));const result=await obj.migrateLegacy(token,project,input);if(!result.migrated||result.oldDigest!==oldDigest||result.newDigest===oldDigest)throw Error('legacy migration failed');
  if(!(await obj.migrateLegacy(token,project,input)).alreadyMigrated)throw Error('migration retry failed');const restarted=new RecoveryCredentialInventory(this.ctx,env);if(restarted.status(token,project).project_id!==project||!(await restarted.migrateLegacy(token,project,input)).alreadyMigrated)throw Error('migration did not survive restart');await rejects(()=>obj.migrateLegacy(token,'other_project',input));if(format===1)await rejects(()=>obj.migrateLegacy(token,project,[{clientId:'legacy_client',metadataDigest:'d'.repeat(64)}]));
  const kept=sql.exec('SELECT snapshot_digest FROM inventory_seals WHERE recovery_id=?','historical').one().snapshot_digest;if(kept!=='f'.repeat(64)||sql.exec('SELECT snapshot_digest FROM inventory_bootstrap WHERE singleton=1').one().snapshot_digest!==bootDigest)throw Error('historical commitment changed');
  if(sealed){if(obj.status(token,project).snapshot_digest!==oldDigest)throw Error('legacy active seal changed');await rejects(()=>obj.page(token,project,'legacy_recovery','legacy_epoch','clients'));await obj.release(token,project,'legacy_recovery','legacy_epoch');await obj.seal(token,project,'new_recovery','new_epoch');if(obj.status(token,project).snapshot_digest!==result.newDigest)throw Error('new seal not upgraded');}
  else {const e=obj.recordClient(token,project,'new_event','legacy_client','v1','v2','active');if(!e.recorded||!obj.claimClient(token,project,'new_event')||!obj.confirmClient(token,project,'new_event','v2','active'))throw Error('legacy history schema not migrated');}
  return captureBookmark?{ok:true,oldBookmark,oldDigest,newDigest:result.newDigest}:true;
 }
 async verifyRetained(format,sealed){const sql=this.ctx.storage.sql,s=sql.exec('SELECT * FROM inventory_state WHERE singleton=1').toArray()[0],legacySeal=sql.exec("SELECT snapshot_digest FROM inventory_seals WHERE recovery_id='historical'").toArray()[0];if(!s||s.project_id!=='legacy_project'||legacySeal?.snapshot_digest!=='f'.repeat(64))return false;
  const migration=sql.exec("SELECT * FROM sqlite_schema WHERE name='inventory_migration'").toArray().length?sql.exec('SELECT * FROM inventory_migration WHERE singleton=1').toArray()[0]:null;
  if(format===1&&sealed)return s.state==='sealed'&&!migration;return !!migration&&migration.old_format===format&&migration.bootstrap_digest==='b'.repeat(64)&&sql.exec('SELECT version FROM inventory_format WHERE singleton=1').one().version===3;}
 async restoreProof(bookmark){await this.ctx.storage.onNextSessionRestoreBookmark(bookmark);this.ctx.abort('synthetic legacy PITR');}
 async verifyRolledBack(format,sealed,oldDigest){const sql=this.ctx.storage.sql,state=sql.exec('SELECT * FROM inventory_state WHERE singleton=1').toArray()[0],legacy=sql.exec("SELECT snapshot_digest FROM inventory_seals WHERE recovery_id='historical'").toArray()[0];if(!state||state.project_id!=='legacy_project'||state.sequence!==2||state.state!==(sealed?'sealed':'open')||legacy?.snapshot_digest!=='f'.repeat(64)||(sealed&&state.snapshot_digest!==oldDigest))return false;
  const client=sql.exec("SELECT client_id,version,state FROM inventory_client WHERE client_id='legacy_client'").toArray()[0],replay=sql.exec("SELECT operation_id,proof_digest FROM inventory_replay WHERE sequence=2").toArray()[0];if(!client||client.version!=='v1'||client.state!=='active'||replay?.operation_id!=='legacy_operation'||replay.proof_digest!=='e'.repeat(64)||sql.exec('SELECT snapshot_digest FROM inventory_bootstrap WHERE singleton=1').one().snapshot_digest!=='b'.repeat(64))return false;
  const inventory=new RecoveryCredentialInventory(this.ctx,this.env);try{inventory.status(this.env.MAPI_INVENTORY_CONTROL_TOKEN,'legacy_project');return false}catch{return inventory.migrationRequired===true;}}
 evict(){this.ctx.abort('synthetic legacy inventory restart');}
 async cleanupProof(){await this.ctx.storage.deleteAll();}

}
export class SignedRPGateFixture extends RecoveryRPSessionGate {
 constructor(ctx,env){super(ctx,{...env,RP_TOKEN_AUTHORITY:{async verifyBarrier(r){return {...r,oldCredentialsDenied:true,currentEpochEnforced:true,expiresAt:Date.now()+10000}}},RP_BOOTSTRAP_COVERAGE_AUTHORITY:{async verify(r){return {...r,inventoryMember:true,allPathsIntegrated:true,heldUntilRelease:true,expiresAt:Date.now()+10000}}},RP_RELEASE_AUTHORITY:{async verifyRelease(r){return {...r,reopened:true,expiresAt:Date.now()+10000}}}});}
}
export class CustodySourceFixture extends DurableObject {
 async configure(rows){await this.ctx.storage.put('rows',rows);}
 flipAfterFirst(value){this.flip=value;this.calls=0;}
 async getManifest(r){this.calls=(this.calls??0)+1;let rows=await this.ctx.storage.get('rows');if(this.flip&&this.calls>1)rows=rows.map(x=>({...x,version:'changed_version'}));return {...r,rows,clientsComplete:true,versionsVerified:true,writersDrained:true,heldUntilRelease:true,expiresAt:Date.now()+10000};}
}
export class ReplayWriterFixture extends DurableObject {
  async execute(projectId,claims,fail=false){return withStagingReplayClaims({...this.env,RECOVERY_CREDENTIAL_INVENTORY:this.env.INVENTORY},projectId,claims,async()=>{if(fail)throw Error('ambiguous effect');this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS effect (id INTEGER PRIMARY KEY)');this.ctx.storage.sql.exec('INSERT INTO effect DEFAULT VALUES');return {settled:true,value:'accepted'};});}
  count(){return this.ctx.storage.sql.exec("SELECT COUNT(*) n FROM sqlite_schema WHERE name='effect'").one().n?this.ctx.storage.sql.exec('SELECT COUNT(*) n FROM effect').one().n:0;}
}
export class SecretFixture extends RecoverySecretAuthority {
 constructor(ctx,env){const policy=Object.assign({},fixtureControl('custody-policy-store','MAPI_POLICY_STORE_ACCESS_AUD','RECOVERY_SECRET_POLICY_OBJECT',env.SECRET_POLICY),fixtureControl('custody-policy-writer','MAPI_POLICY_WRITER_ACCESS_AUD','RECOVERY_SECRET_POLICY_OBJECT',env.SECRET_POLICY),fixtureControl('custody-policy-recovery','MAPI_POLICY_RECOVERY_ACCESS_AUD','RECOVERY_SECRET_POLICY_OBJECT',env.SECRET_POLICY));
  super(ctx,{...env,RECOVERY_CREDENTIAL_INVENTORY:env.INVENTORY,RECOVERY_SECRET_POLICY:policy,RECOVERY_BOOTSTRAP_CUSTODY_SOURCE:fixtureControl('custody-manifest','MAPI_CUSTODY_MANIFEST_ACCESS_AUD','RECOVERY_BOOTSTRAP_CUSTODY_SOURCE',env.CUSTODY_SOURCE),HYDRA_SESSION_AUTHORITY:{async recoveryJob(){return true},async clientWriterJob(){return true}}});}
 noPlaintext(){const rows=this.ctx.storage.sql.exec('SELECT ciphertext FROM vault_secret').toArray();return rows.every(row=>!new TextDecoder().decode(row.ciphertext).includes('s'.repeat(43)));}
 corrupt(project,client,version){this.ctx.storage.sql.exec("UPDATE vault_secret SET ciphertext=X'00' WHERE project_id=? AND client_id=? AND version=?",project,client,version);}
 async productionDisabled(request){const old=this.env.MAPI_LOCAL_TEST;try{this.env.MAPI_LOCAL_TEST='0';try{await this.getSecret(request);return false}catch{return true}}finally{this.env.MAPI_LOCAL_TEST=old}}
 async productionCustodyDisabled(request){const old=this.env.MAPI_LOCAL_TEST;try{this.env.MAPI_LOCAL_TEST='0';try{await this.verifyCustody(request);return false}catch{return true}}finally{this.env.MAPI_LOCAL_TEST=old}}
}
export class PolicyFixture extends RecoverySecretPolicy {
 constructor(ctx,env){super(ctx,{...env,RECOVERY_CREDENTIAL_INVENTORY:env.INVENTORY,RECOVERY_OWNER_AUTHORITY:{async verifyOwnership(r){return {...r,exclusiveOwnership:true,verified:true,expiresAt:Date.now()+10000}}},RECOVERY_CLIENT_REVOCATION_AUTHORITY:{verifyRevocation:r=>env.INVENTORY_AUTHORITY.getByName(r.projectId).verifyRevocation(r),verifyRecoveryRevocation:r=>env.INVENTORY_AUTHORITY.getByName(r.projectId).verifyRecoveryRevocation(r)},RECOVERY_DRAIN_AUTHORITY:{async verifyDrain(r){return {...r,writersDrained:true,heldUntilRelease:true,currentSecretsVerified:true,expiresAt:Date.now()+10000}},async verifyRelease(r){return {...r,reopened:true,expiresAt:Date.now()+10000}}},HYDRA_SESSION_AUTHORITY:{async clientWriterJob(){return true}}});}
 enable(value){this.denied=!value;}
 authorizeRecovery(r){if(this.denied)throw Error('synthetic policy denied');return super.authorizeRecovery(r);}
 productionDisabled(){const old=this.env.MAPI_LOCAL_TEST;try{this.env.MAPI_LOCAL_TEST='0';try{this.authorizeStore({version:1,nonce:'test_nonce',projectId:'proj_boot',clientId:'bootstrap_client',credentialVersion:'version_initial'});return false}catch{return true}}finally{this.env.MAPI_LOCAL_TEST=old}}
}
export class LifecycleFixture extends DurableObject {
 constructor(ctx,env){super(ctx,env);ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS clients (id TEXT PRIMARY KEY, secret TEXT NOT NULL, redirects TEXT NOT NULL)');}
 async write(project,event,client,prior,version,action,digest,options={}){
  const base=this.env, authority=base.INVENTORY_AUTHORITY.getByName(project);
  const env={...base,MAPI_HYDRA_WRITER_STAGING_ENABLED:'1',MAPI_HYDRA_CLIENT_LIFECYCLE_STAGING_ENABLED:options.disabled?'0':'1',HYDRA_ISSUER:`https://example.invalid/oauth/${project}`,HYDRA_SESSION_AUTHORITY:{async clientWriterJob(){return true}},RECOVERY_CREDENTIAL_INVENTORY:base.INVENTORY,RECOVERY_SECRET_POLICY_OBJECT:policyForFixture(base),RECOVERY_CLIENT_SECRET_AUTHORITY:custodyForFixture(base),RECOVERY_CLIENT_REVOCATION_AUTHORITY:{verifyRevocation:r=>authority.verifyRevocation(r)},RECOVERY_CLIENT_METADATA_AUTHORITY:{async getCreate(r){return {...r,redirectUris:options.badMetadata?['https://evil.invalid/callback']:['https://rp.invalid/callback'],exclusiveOwnership:true,writerLockHeld:true,heldUntilRelease:true,expiresAt:Date.now()+30000}}}};
  return writeStagingHydraClient(env,project,event,client,prior,version,action,digest,async input=>{
   const value=JSON.parse(input.body),sql=this.ctx.storage.sql;
   if(input.path==='/mapi/staging-client-create')sql.exec('INSERT INTO clients VALUES (?, ?, ?)',value.clientId,value.secret,JSON.stringify(value.redirectUris));
   else if(input.path==='/mapi/staging-client-revoke'){sql.exec('DELETE FROM clients WHERE id=?',value.clientId);if(sql.exec('SELECT changes() n').one().n!==1)throw Error('missing client');}
   else throw Error('unexpected lifecycle operation');
   if(options.lostAck)throw Error('synthetic lost acknowledgment');
   return {status:200,body:action==='create'?'created':'deleted'};
  });
 }
 count(){return this.ctx.storage.sql.exec('SELECT count(*) n FROM clients').one().n;}
}
export class ClientRecoveryFixture extends DurableObject {
 constructor(ctx,env){super(ctx,env);ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS recovered_clients (id TEXT PRIMARY KEY,secret TEXT NOT NULL,redirects TEXT NOT NULL)');}
 seed(id){this.ctx.storage.sql.exec("INSERT OR REPLACE INTO recovered_clients VALUES (?, 'old', 'old')",id);}
 read(id){return this.ctx.storage.sql.exec('SELECT * FROM recovered_clients WHERE id=?',id).toArray()[0]??null;}
 async reconcile(project,recovery,epoch,client,options={}){
  const base=this.env,env={...base,MAPI_LOCAL_TEST:options.production?'0':'1',MAPI_HYDRA_RECOVERY_STAGING_ENABLED:'1',MAPI_HYDRA_CLIENT_RECOVERY_STAGING_ENABLED:'1',HYDRA_ISSUER:`https://example.invalid/oauth/${project}`,HYDRA_SESSION_AUTHORITY:{async recoveryJob(){return !options.denied}},RECOVERY_CREDENTIAL_INVENTORY:base.INVENTORY,RECOVERY_SECRET_POLICY_OBJECT:policyForFixture(base),RECOVERY_CLIENT_SECRET_AUTHORITY:custodyForFixture(base),RECOVERY_CLIENT_METADATA_AUTHORITY:{async getRecovery(r){return {...r,redirectUris:options.badMetadata?['https://evil.invalid/callback']:['https://rp.invalid/callback'],exclusiveOwnership:true,fixedProfileVerified:!options.badProfile,writersDrained:true,heldUntilRelease:true,expiresAt:Date.now()+30000}}}};
  return reconcileStagingHydraClient(env,project,recovery,epoch,client,async input=>{const v=JSON.parse(input.body),sql=this.ctx.storage.sql;if(input.path==='/mapi/recovery-client-active')sql.exec('INSERT OR REPLACE INTO recovered_clients VALUES (?,?,?)',v.clientId,v.secret,JSON.stringify(v.redirectUris));else if(input.path==='/mapi/recovery-client-revoked')sql.exec('DELETE FROM recovered_clients WHERE id=?',v.clientId);else throw Error('unknown recovery operation');return {status:200,body:input.path.endsWith('-active')?'reconciled':'absent'};});
 }
}
export class ReplayOwnerFixture extends DurableObject {
  init(){this.ctx.storage.sql.exec(`CREATE TABLE mapi_oauth_client_assertion_jtis (project_id TEXT NOT NULL,client_id TEXT NOT NULL,jti_hash BLOB NOT NULL,expires_at INTEGER NOT NULL,PRIMARY KEY(project_id,client_id,jti_hash));CREATE TABLE mapi_dpop_replay (project_id TEXT NOT NULL,jkt TEXT NOT NULL,jti_hash BLOB NOT NULL,expires_at INTEGER NOT NULL,PRIMARY KEY(project_id,jkt,jti_hash));`);this.allowed=true;}
  fence(value){this.allowed=value;}
  seed(){this.ctx.storage.sql.exec("INSERT INTO mapi_dpop_replay VALUES ('proj_one','key_1',?,999999)",new Uint8Array(32));this.ctx.storage.sql.exec("INSERT INTO mapi_dpop_replay VALUES ('proj_other','key_1',?,777777)",new Uint8Array(32));}
  trigger(enabled){if(enabled)this.ctx.storage.sql.exec('CREATE TRIGGER replay_test_trigger AFTER INSERT ON mapi_dpop_replay BEGIN SELECT 1; END');else this.ctx.storage.sql.exec('DROP TRIGGER replay_test_trigger');}
  async advance(kind){const sql=this.ctx.storage.sql,exists=sql.exec("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='mapi_recovery_replay_stage'").toArray().length;
    const prior=exists?sql.exec("SELECT * FROM mapi_recovery_replay_stage WHERE project_id='proj_one' AND recovery_id='recovery_1' AND kind=?",kind).toArray()[0]:null;if(prior?.done)return {done:true};
    const cursor=prior?.cursor??'',inventory=this.env.INVENTORY.getByName('proj_one'),page=await inventory.page('secret','proj_one','recovery_1','epoch_1',kind,cursor);
    return mergeRecoveryReplayPage(this.ctx.storage,'proj_one','recovery_1','epoch_1',kind,cursor,page,()=>{if(!this.allowed)throw Error('owner not fenced')});}
  results(){const sql=this.ctx.storage.sql;return {assertions:sql.exec("SELECT count(*) n FROM mapi_oauth_client_assertion_jtis WHERE project_id='proj_one'").one().n,dpop:sql.exec("SELECT count(*) n FROM mapi_dpop_replay WHERE project_id='proj_one'").one().n,expiry:sql.exec("SELECT expires_at n FROM mapi_dpop_replay WHERE project_id='proj_one' AND jkt='key_1' AND jti_hash=?",new Uint8Array(32)).one().n,other:sql.exec("SELECT expires_at n FROM mapi_dpop_replay WHERE project_id='proj_other' AND jkt='key_1'").one().n};}
  replayDenied(){const sql=this.ctx.storage.sql,assertion=Uint8Array.from('aa'.repeat(32).match(/../g),v=>parseInt(v,16)),dpop=new Uint8Array(32);return sql.exec("INSERT INTO mapi_oauth_client_assertion_jtis VALUES ('proj_one','client_1',?,123456) ON CONFLICT DO NOTHING RETURNING client_id",assertion).toArray().length===0&&sql.exec("INSERT INTO mapi_dpop_replay VALUES ('proj_one','key_1',?,123456) ON CONFLICT DO NOTHING RETURNING jkt",dpop).toArray().length===0;}
}
const rejects=async f=>{try{await f()}catch{return}throw Error('expected rejection')};
export default {async fetch(_request,env){let fixturePhase='setup';try{
  for(const [format,sealed] of [[1,false],[1,true],[2,false],[2,true]])if(!await env.LEGACY_INVENTORY.getByName(`legacy_${format}_${sealed}`).testUpgrade(format,sealed))throw Error('legacy inventory migration failed');
  const httpProject='proj_http',httpAudience='inventory-audience';await env.INVENTORY_AUTHORITY.getByName(httpProject).setEnabled(true);
  let loseResponse=false;
  const deniedInventory=new Request('https://inventory.example/v1/recovery/inventory/status',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({projectId:httpProject,args:[]})});
  if((await handleInventoryRequest(deniedInventory,{MAPI_INVENTORY_STATUS_ACCESS_AUD:httpAudience,RECOVERY_CREDENTIAL_INVENTORY:env.INVENTORY,MAPI_INVENTORY_CONTROL_TOKEN:'secret'},{access:{aud:'wrong'}})).status!==403)throw Error('inventory HTTP audience isolation failed');
  const httpInventory=inventoryHTTPNamespace({origin:'https://inventory.example',clientId:'client',clientSecret:'secret',controlToken:'secret',fetcher:async(url,options)=>{
    const request=new Request(url,options),method=new URL(url).pathname.split('/').at(-1);
    if(request.headers.get('cf-access-client-id')!=='client'||request.headers.get('cf-access-client-secret')!=='secret')return new Response(null,{status:403});
    if((await request.clone().text()).includes('"secret"'))throw Error('inventory control token sent across HTTP');
    const response=await handleInventoryRequest(request,{[`MAPI_INVENTORY_${method.toUpperCase()}_ACCESS_AUD`]:httpAudience,RECOVERY_CREDENTIAL_INVENTORY:env.INVENTORY,MAPI_INVENTORY_CONTROL_TOKEN:'secret'},{access:{aud:httpAudience}});
    if(loseResponse){loseResponse=false;throw Error('synthetic lost response');}return response;
  }}).getByName(httpProject);
  fixturePhase='http inventory initialize';await httpInventory.initialize('secret',httpProject);fixturePhase='http inventory bootstrap';await httpInventory.bootstrap('secret',httpProject,[],[],100);
  await rejects(()=>httpInventory.status('wrong',httpProject));await rejects(()=>httpInventory.status('secret','proj_other'));
  fixturePhase='http inventory client';loseResponse=true;await rejects(()=>httpInventory.recordClient('secret',httpProject,'http_event','http_client',null,'v1','active','b'.repeat(64)));
  await httpInventory.recordClient('secret',httpProject,'http_event','http_client',null,'v1','active','b'.repeat(64));
  if(!await httpInventory.claimClient('secret',httpProject,'http_event'))throw Error('HTTP client claim failed');
  await httpInventory.confirmClient('secret',httpProject,'http_event','v1','active');
  fixturePhase='http inventory replay';if(!(await httpInventory.claimReplay('secret',httpProject,'dpop','http_client','e'.repeat(64),123456,'http_replay')).claimed)throw Error('HTTP replay claim failed');
  fixturePhase='http replay settlement';await httpInventory.settleReplay('secret',httpProject,'http_replay');fixturePhase='http inventory seal';await httpInventory.seal('secret',httpProject,'http_recovery','http_epoch');
  fixturePhase='http inventory page';if((await httpInventory.page('secret',httpProject,'http_recovery','http_epoch','clients')).rows.length!==1)throw Error('HTTP inventory page failed');
  fixturePhase='http inventory release';await httpInventory.release('secret',httpProject,'http_recovery','http_epoch');
  fixturePhase='inventory tests';let a=env.INVENTORY.getByName('proj_one');const b=env.INVENTORY.getByName('proj_other'),authority=env.INVENTORY_AUTHORITY.getByName('proj_one');
  await a.initialize('secret','proj_one');await b.initialize('secret','proj_other');await rejects(()=>a.initialize('secret','proj_other'));await rejects(()=>a.status('wrong','proj_one'));
  if(!await a.productionDisabled('secret','proj_one'))throw Error('production inventory enabled');
  await rejects(()=>a.recordClient('secret','proj_one','event_1','client_1',null,'version_1','active','a'.repeat(64)));await rejects(()=>a.bootstrap('secret','proj_one',[],[],100));
  await authority.setEnabled(true);await env.INVENTORY_AUTHORITY.getByName('proj_other').setEnabled(true);
  if(!(await a.bootstrap('secret','proj_one',[],[],100)).bootstrapped||!(await a.bootstrap('secret','proj_one',[],[],100)).alreadyBootstrapped)throw Error('bootstrap retry failed');
  await b.bootstrap('secret','proj_other',[],[],100);await rejects(()=>a.bootstrap('secret','proj_one',[],[],101));
  const boot=env.INVENTORY.getByName('proj_boot');await env.INVENTORY_AUTHORITY.getByName('proj_boot').setEnabled(true);await boot.initialize('secret','proj_boot');
  const initialClients=[{clientId:'bootstrap_client',version:'version_initial',state:'active'}],initialReplay=[{kind:'assertion',actor:'bootstrap_client',proofDigest:'f'.repeat(64),expiresAt:123456,operationId:'historic_op'}];
  await boot.bootstrap('secret','proj_boot',initialClients,initialReplay,100);if((await boot.claimReplay('secret','proj_boot','assertion','bootstrap_client','f'.repeat(64),123456,'new_attempt')).claimed)throw Error('bootstrap replay re-admitted');
  await boot.seal('secret','proj_boot','boot_recovery','boot_epoch');if((await boot.page('secret','proj_boot','boot_recovery','boot_epoch','assertions')).rows.length!==1)throw Error('bootstrap history missing');
  // Separate signed authority fixture: its dependencies are synthetic, but
  // the journal consumes the signed, durable authority rather than a mock.
  const vault=env.SECRET_AUTHORITY.getByName('vault'),policy=env.SECRET_POLICY.getByName('global'),syntheticSecret='s'.repeat(43),custodyCanary=env.MAPI_CUSTODY_CANARY||'z'.repeat(43);
  const signedProject='proj_signed',signed=env.SIGNED_BOOTSTRAP.getByName(signedProject),signedInventory=env.SIGNED_INVENTORY.getByName(signedProject);
  const signedClients=[{clientId:'signed_client',version:'signed_v1',state:'active',metadataDigest:'d'.repeat(64)}],signedReplays=[{kind:'assertion',actor:'signed_client',proofDigest:'e'.repeat(64),expiresAt:123456,operationId:'signed_replay'}],signedThrough=100;
  const commitment=await snapshotDigest(signedProject,2,[{client_id:'signed_client',version:'signed_v1',state:'active',metadata_digest:'d'.repeat(64)}],[{kind:'assertion',actor:'signed_client',proof_digest:'e'.repeat(64),expires_at:123456,operation_id:'signed_replay',sequence:2}]);
  const custodyRows=[{clientId:'signed_client',version:'signed_v1',state:'active'}],custodyEvidence=await bootstrapCustodyDigest(signedProject,commitment,custodyRows);await env.CUSTODY_SOURCE.getByName(signedProject).configure(custodyRows);
  await rejects(()=>bootstrapCustodyDigest(signedProject,commitment,Array.from({length:257},(_,i)=>({clientId:`client_${String(i).padStart(2,'0')}`,version:'v1',state:'active'}))));
  const evidence={version:1,projectId:signedProject,snapshotDigest:commitment,replayThrough:signedThrough,clients:1,replays:1,clientEvidence:'1'.repeat(64),custodyEvidence,replayEvidence:'3'.repeat(64),rpEvidence:await bootstrapRPDigest(signedProject,commitment,'signed_hold',['rp_one']),holdId:'signed_hold',issuedAt:Date.now(),expiresAt:Date.now()+600000};
  const custodyRequest={version:1,nonce:'custody_nonce',projectId:signedProject,snapshotDigest:commitment,clients:1,replayThrough:signedThrough,holdId:evidence.holdId,clientEvidence:evidence.clientEvidence,custodyEvidence:evidence.custodyEvidence,replayEvidence:evidence.replayEvidence,rpEvidence:evidence.rpEvidence};
  const signingKey=await crypto.subtle.importKey('jwk',JSON.parse(env.MAPI_BOOTSTRAP_TEST_PRIVATE_JWK),{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const signatureBytes=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},signingKey,new TextEncoder().encode(JSON.stringify(bootstrapEvidencePayload(evidence))))),signature=btoa(String.fromCharCode(...signatureBytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  await signedInventory.initialize('secret',signedProject);await rejects(()=>signedInventory.bootstrap('secret',signedProject,signedClients,signedReplays,signedThrough));
  await rejects(()=>signed.register('wrong',evidence,signature));await rejects(()=>signed.register('bootstrap_secret',{...evidence,rpEvidence:'5'.repeat(64)},signature));await rejects(()=>signed.register('bootstrap_secret',evidence,signature));
  await signed.setHold(true);await rejects(()=>signed.register('bootstrap_secret',evidence,signature));
  const sourceClient=env.SIGNED_SOURCE.getByName(JSON.stringify([signedProject,'client'])),sourceReplay=env.SIGNED_SOURCE.getByName(JSON.stringify([signedProject,'replay'])),sourceSign=async(e,jwk)=>{const k=await crypto.subtle.importKey('jwk',JSON.parse(jwk),{name:'ECDSA',namedCurve:'P-256'},false,['sign']),v=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},k,new TextEncoder().encode(JSON.stringify(bootstrapSourcePayload(e)))));return btoa(String.fromCharCode(...v)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');};
  const sourceBase={version:1,projectId:signedProject,snapshotDigest:commitment,replayThrough:signedThrough,holdId:evidence.holdId,issuedAt:evidence.issuedAt,expiresAt:evidence.expiresAt},clientEvidence={...sourceBase,kind:'client',sourceDigest:evidence.clientEvidence,count:1},replayEvidence={...sourceBase,kind:'replay',sourceDigest:evidence.replayEvidence,count:1},clientSignature=await sourceSign(clientEvidence,env.MAPI_BOOTSTRAP_CLIENT_TEST_PRIVATE_JWK),replaySignature=await sourceSign(replayEvidence,env.MAPI_BOOTSTRAP_REPLAY_TEST_PRIVATE_JWK);
  const httpSourceClient=bootstrapAdminForFixture(env,'client').getByName(signedProject),httpSourceReplay=bootstrapAdminForFixture(env,'replay','register',true).getByName(signedProject);
  if(!await sourceClient.productionDisabled(clientEvidence,clientSignature)||!await sourceClient.duplicateKeysDenied(clientEvidence,clientSignature))throw Error('source authority gate or key separation failed');await rejects(()=>httpSourceClient.register('source_secret',clientEvidence,clientSignature));await sourceClient.setHold(true);await sourceReplay.setHold(true);const wrongSourceSignature=await sourceSign(clientEvidence,env.MAPI_BOOTSTRAP_REPLAY_TEST_PRIVATE_JWK);await rejects(()=>httpSourceClient.register('source_secret',clientEvidence,wrongSourceSignature));await rejects(()=>httpSourceClient.register('wrong',clientEvidence,clientSignature));await rejects(()=>httpSourceClient.register('source_secret',replayEvidence,replaySignature));if(!(await httpSourceClient.register('source_secret',clientEvidence,clientSignature)).registered||!(await httpSourceClient.register('source_secret',clientEvidence,clientSignature)).alreadyRegistered)throw Error('HTTP client source registration failed');await rejects(()=>httpSourceReplay.register('source_secret',replayEvidence,replaySignature));if(!(await httpSourceReplay.register('source_secret',replayEvidence,replaySignature)).alreadyRegistered)throw Error('lost HTTP source acknowledgement did not converge');
  const sourceRenewLow={...clientEvidence,expiresAt:clientEvidence.expiresAt+1000},sourceRenewHigh={...clientEvidence,expiresAt:clientEvidence.expiresAt+2000},sourceSigLow=await sourceSign(sourceRenewLow,env.MAPI_BOOTSTRAP_CLIENT_TEST_PRIVATE_JWK),sourceSigHigh=await sourceSign(sourceRenewHigh,env.MAPI_BOOTSTRAP_CLIENT_TEST_PRIVATE_JWK);
  const sourceRenewRace=await Promise.allSettled([httpSourceClient.register('source_secret',sourceRenewLow,sourceSigLow),httpSourceClient.register('source_secret',sourceRenewHigh,sourceSigHigh)]);if(sourceRenewRace[1].status!=='fulfilled'||!sourceRenewRace[1].value.renewed)throw Error('newest source renewal did not commit');if(!(await httpSourceClient.register('source_secret',sourceRenewHigh,sourceSigHigh)).alreadyRegistered)throw Error('newest source renewal was not retained');await rejects(()=>httpSourceClient.register('source_secret',sourceRenewLow,sourceSigLow));
  const httpVault=custodyForFixture(env).getByName(signedProject);
  const deniedVault=new Request('https://custody.example/v1/recovery/custody/verifyCustody',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({projectId:signedProject,args:[custodyRequest]})});
  const deniedVaultResponse=await handleCustodyRequest(deniedVault,{MAPI_CUSTODY_VERIFYCUSTODY_ACCESS_AUD:'custody-audience',RECOVERY_CLIENT_SECRET_AUTHORITY:env.SECRET_AUTHORITY,MAPI_SECRET_CONTROL_TOKEN:'vault_secret'},{access:{aud:'wrong'}});
  if(deniedVaultResponse.status!==403||deniedVaultResponse.headers.get('cache-control')!=='no-store')throw Error('custody HTTP access control failed');
  await rejects(()=>httpVault.verifyCustody({...custodyRequest,projectId:'proj_other'}));
  const httpSecretRequest={version:1,nonce:'secret_nonce',projectId:signedProject,recoveryId:'recovery_1',epoch:'epoch_1',issuer:'https://example.invalid',clientId:'signed_client',credentialVersion:'signed_v1',inventoryDigest:'a'.repeat(64)};
  const invalidVault=custodyHTTPNamespace({origin:'https://custody.example',clientId:'id',clientSecret:'secret',controlToken:'vault_secret',fetcher:async()=>Response.json({value:{...httpSecretRequest,projectId:'proj_other',secret:'z'.repeat(43)}},{headers:{'cache-control':'no-store'}})}).getByName(signedProject);
  await rejects(()=>invalidVault.getSecret(httpSecretRequest));
  const cacheableVault=custodyHTTPNamespace({origin:'https://custody.example',clientId:'id',clientSecret:'secret',controlToken:'vault_secret',fetcher:async()=>Response.json({value:{...httpSecretRequest,secret:'z'.repeat(43)}})}).getByName(signedProject);
  await rejects(()=>cacheableVault.getSecret(httpSecretRequest));
  await policy.registerOwner('policy_secret',signedProject,'signed_client');await rejects(()=>httpVault.putSecret('wrong',signedProject,'signed_client','signed_v1',custodyCanary));await httpVault.putSecret('vault_secret',signedProject,'signed_client','signed_v1',custodyCanary);
  await rejects(()=>signed.register('bootstrap_secret',evidence,signature));if(!(await httpVault.advanceCustodyAudit('vault_secret',custodyRequest)).done)throw Error('custody audit incomplete');const signedRP=env.SIGNED_RP_GATE.getByName(JSON.stringify([signedProject,'rp_one']));await signedRP.initialize('rp_secret',signedProject,'0');await signedRP.begin('rp_secret',signedProject,evidence.holdId,'signed_epoch');if(!(await signedRP.advance('rp_secret',signedProject,evidence.holdId,'signed_epoch')).done)throw Error('signed RP barrier did not freeze');
  const rpAuthority=env.SIGNED_RP_AUTHORITY.getByName(signedProject),rpEvidence={version:1,projectId:signedProject,snapshotDigest:commitment,holdId:evidence.holdId,rpIds:['rp_one'],issuedAt:evidence.issuedAt,expiresAt:evidence.expiresAt},rpKey=await crypto.subtle.importKey('jwk',JSON.parse(env.MAPI_BOOTSTRAP_RP_TEST_PRIVATE_JWK),{name:'ECDSA',namedCurve:'P-256'},false,['sign']),rpBytes=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},rpKey,new TextEncoder().encode(JSON.stringify(bootstrapRPPayload(rpEvidence))))),rpSignature=btoa(String.fromCharCode(...rpBytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  const httpRP=bootstrapAdminForFixture(env,'rp').getByName(signedProject),httpRPAdvance=bootstrapAdminForFixture(env,'rp','advance',true).getByName(signedProject),httpRPStatus=bootstrapAdminForFixture(env,'rp','status').getByName(signedProject),httpBootstrap=bootstrapAdminForFixture(env,'bootstrap').getByName(signedProject);
  if(!await rpAuthority.productionDisabled(rpEvidence,rpSignature)||!await rpAuthority.duplicateKeysDenied(rpEvidence,rpSignature))throw Error('RP authority gate or key separation failed');if(!(await httpRP.register('rp_authority_secret',rpEvidence,rpSignature)).registered)throw Error('HTTP RP registration failed');await rejects(()=>httpRPStatus.auditStatus('rp_authority_secret',custodyRequest));await rejects(()=>httpRPStatus.auditStatus('wrong',custodyRequest));await rejects(()=>httpRPAdvance.advance('rp_authority_secret',custodyRequest));await rpAuthority.setHold(true);await rejects(()=>httpRPStatus.auditStatus('rp_authority_secret',{...custodyRequest,rpEvidence:'f'.repeat(64)}));const beforeAudit=await httpRPStatus.auditStatus('rp_authority_secret',custodyRequest);if(beforeAudit.cursor!==0||beforeAudit.done)throw Error('RP initial audit status invalid');await rejects(()=>httpRPAdvance.advance('rp_authority_secret',custodyRequest));const afterLost=await httpRPStatus.auditStatus('rp_authority_secret',custodyRequest);if(afterLost.cursor!==1||!afterLost.done)throw Error('lost RP audit acknowledgment not reconciled');if(!(await httpRPAdvance.advance('rp_authority_secret',custodyRequest)).done)throw Error('RP audit incomplete');
  const renewedRP={...rpEvidence,expiresAt:rpEvidence.expiresAt+1000},renewRPBytes=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},rpKey,new TextEncoder().encode(JSON.stringify(bootstrapRPPayload(renewedRP))))),renewRPSignature=btoa(String.fromCharCode(...renewRPBytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  await rpAuthority.pauseNextEvidence();const racingStatus=httpRPStatus.auditStatus('rp_authority_secret',custodyRequest).then(()=>false,()=>true);let rpStatusPaused=false;for(let i=0;i<100;i++){if(await rpAuthority.evidencePaused()){rpStatusPaused=true;break}}if(!rpStatusPaused)throw Error('RP status did not pause');try{if(!(await httpRP.register('rp_authority_secret',renewedRP,renewRPSignature)).renewed)throw Error('RP evidence renewal failed');}finally{await rpAuthority.resumeEvidence()}if(!await racingStatus)throw Error('RP status accepted changed evidence');const stableStatus=await httpRPStatus.auditStatus('rp_authority_secret',custodyRequest);if(stableStatus.cursor!==1||!stableStatus.done)throw Error('RP status did not recover after renewal');
  if(!(await httpBootstrap.register('bootstrap_secret',evidence,signature)).registered||!(await httpBootstrap.register('bootstrap_secret',evidence,signature)).alreadyRegistered)throw Error('signed bootstrap HTTP registration failed');
  const renewed={...evidence,expiresAt:evidence.expiresAt+1000},renewBytes=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},signingKey,new TextEncoder().encode(JSON.stringify(bootstrapEvidencePayload(renewed))))),renewSignature=btoa(String.fromCharCode(...renewBytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  if(!(await httpBootstrap.register('bootstrap_secret',renewed,renewSignature)).renewed)throw Error('signed evidence renewal failed');await rejects(()=>httpBootstrap.register('bootstrap_secret',evidence,signature));
  const signedRequest={version:1,nonce:'test_nonce',projectId:signedProject,snapshotDigest:commitment,replayThrough:signedThrough,clients:1,replays:1};if(!await signed.productionDisabled(signedRequest))throw Error('bootstrap authority enabled in production');
  const controlEnv={MAPI_RP_CONTROLS_ACCESS_AUD:'rp-audience',RECOVERY_BOOTSTRAP_RP_AUTHORITY:env.SIGNED_RP_AUTHORITY};
  const controlRequest=()=>new Request('https://authority.example/v1/recovery/control/rp-controls',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(custodyRequest)});
  if((await handleRecoveryControl(controlRequest(),controlEnv,{})).status!==403||(await handleRecoveryControl(controlRequest(),controlEnv,{access:{aud:'wrong'}})).status!==403)throw Error('control HTTP access isolation failed');
  if((await handleRecoveryControl(controlRequest(),controlEnv,{access:{aud:'rp-audience'}})).status!==200)throw Error('control HTTP verification failed');
  const changedControl=recoveryControlHTTPAuthority({origin:'https://authority.example',clientId:'id',clientSecret:'secret',operation:'rp-controls',fetcher:async()=>Response.json({...custodyRequest,holdId:'wrong'})});
  await rejects(()=>changedControl.verifyControls(custodyRequest));
  const sourceRequest={...signedRequest,holdId:evidence.holdId,clientEvidence:evidence.clientEvidence,custodyEvidence:evidence.custodyEvidence,replayEvidence:evidence.replayEvidence,rpEvidence:evidence.rpEvidence};
  const sourceHttpEnv={MAPI_CLIENT_SOURCE_ACCESS_AUD:'client-audience',MAPI_REPLAY_SOURCE_ACCESS_AUD:'replay-audience',RECOVERY_BOOTSTRAP_SOURCE_AUTHORITY:env.SIGNED_SOURCE};
  const sourceHttpRequest=kind=>new Request(`https://authority.example/v1/inventory/source/${kind}/verify`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(sourceRequest)});
  if((await handleBootstrapSourceVerification(sourceHttpRequest('client'),sourceHttpEnv,{access:{aud:'replay-audience'}})).status!==403)throw Error('source HTTP role isolation failed');
  if((await handleBootstrapSourceVerification(sourceHttpRequest('replay'),sourceHttpEnv,{access:{aud:'replay-audience'}})).status!==200)throw Error('replay source HTTP challenge failed');
  const httpEnv={MAPI_BOOTSTRAP_ACCESS_AUD:'test-audience',RECOVERY_BOOTSTRAP_AUTHORITY:env.SIGNED_BOOTSTRAP};
  const httpRequest=()=>new Request('https://authority.example/v1/inventory/bootstrap/verify',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(signedRequest)});
  if((await handleBootstrapVerification(httpRequest(),httpEnv,{})).status!==403||(await handleBootstrapVerification(httpRequest(),httpEnv,{access:{aud:'wrong'}})).status!==403)throw Error('bootstrap HTTP access control failed');
  const httpProof=await handleBootstrapVerification(httpRequest(),httpEnv,{access:{aud:'test-audience'}});
  if(httpProof.status!==200||(await httpProof.json()).projectId!==signedProject)throw Error('bootstrap HTTP challenge failed');
  const wrongProof=bootstrapHTTPAuthority({origin:'https://authority.example',clientId:'id',clientSecret:'secret',fetcher:async()=>Response.json({...signedRequest,projectId:'other'})});
  await rejects(()=>wrongProof.verifyBootstrap(signedRequest));
  const redirected=bootstrapHTTPAuthority({origin:'https://authority.example',clientId:'id',clientSecret:'secret',fetcher:async()=>new Response(null,{status:302,headers:{location:'https://other.example'}})});
  await rejects(()=>redirected.verifyBootstrap(signedRequest));
  const oversized=bootstrapHTTPAuthority({origin:'https://authority.example',clientId:'id',clientSecret:'secret',fetcher:async()=>new Response('x'.repeat(16385),{headers:{'content-type':'application/json'}})});
  await rejects(()=>oversized.verifyBootstrap(signedRequest));
  const malformed=bootstrapHTTPAuthority({origin:'https://authority.example',clientId:'id',clientSecret:'secret',fetcher:async()=>new Response('{',{headers:{'content-type':'application/json'}})});
  await rejects(()=>malformed.verifyBootstrap(signedRequest));
  await rejects(()=>bootstrapHTTPAuthority({origin:'http://authority.example',clientId:'id',clientSecret:'secret'}));
  for(const dependency of ['drain','custody','rp']){await signed.setDependency(dependency,false);await rejects(()=>signed.verifyBootstrap(signedRequest));await signed.setDependency(dependency,true);}
  for(const source of [sourceClient,sourceReplay]){await source.setHold(false);await rejects(()=>signed.verifyBootstrap(signedRequest));await source.setHold(true);}
  await rpAuthority.setHold(false);await rejects(()=>signed.verifyBootstrap(signedRequest));await rpAuthority.setHold(true);await rpAuthority.setBarriers(false);await rejects(()=>signed.verifyBootstrap(signedRequest));await rpAuthority.setBarriers(true);
  await rejects(()=>signedInventory.bootstrap('secret',signedProject,signedClients,signedReplays,signedThrough+1));await signed.setHold(false);await rejects(()=>signedInventory.bootstrap('secret',signedProject,signedClients,signedReplays,signedThrough));
  await signed.setHold(true);try{await signed.evict()}catch{};if(!(await signedInventory.bootstrap('secret',signedProject,signedClients,signedReplays,signedThrough)).bootstrapped)throw Error('signed bootstrap did not survive restart');
  if((await signedInventory.claimReplay('secret',signedProject,'assertion','signed_client','e'.repeat(64),123456,'signed_retry')).claimed)throw Error('bootstrapped replay accepted');
  await rejects(()=>signedInventory.bootstrap('secret',signedProject,signedClients,[{...signedReplays[0],operationId:'changed_operation'}],signedThrough));
  await rejects(()=>signedRP.release('rp_secret',signedProject,evidence.holdId,'signed_epoch'));
  const manyProject='proj_manyrp',manySnapshot='9'.repeat(64),manyHold='many_hold',rpIds=Array.from({length:9},(_,i)=>`rp_${String(i).padStart(2,'0')}`),manyDigest=await bootstrapRPDigest(manyProject,manySnapshot,manyHold,rpIds),manyEvidence={version:1,projectId:manyProject,snapshotDigest:manySnapshot,holdId:manyHold,rpIds,issuedAt:Date.now(),expiresAt:Date.now()+600000};
  const manyBytes=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},rpKey,new TextEncoder().encode(JSON.stringify(bootstrapRPPayload(manyEvidence))))),manySignature=btoa(String.fromCharCode(...manyBytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  let manyAuthority=env.SIGNED_RP_AUTHORITY.getByName(manyProject);const manyRequest={...custodyRequest,nonce:'many_nonce',projectId:manyProject,snapshotDigest:manySnapshot,holdId:manyHold,rpEvidence:manyDigest};await manyAuthority.setHold(true);await rejects(()=>manyAuthority.register('rp_authority_secret',{...manyEvidence,rpIds:rpIds.slice(1)},manySignature));await manyAuthority.register('rp_authority_secret',manyEvidence,manySignature);
  for(const rpId of rpIds){const g=env.SIGNED_RP_GATE.getByName(JSON.stringify([manyProject,rpId]));await g.initialize('rp_secret',manyProject,'0');await g.begin('rp_secret',manyProject,manyHold,'many_epoch');if(!(await g.advance('rp_secret',manyProject,manyHold,'many_epoch')).done)throw Error('RP gate did not freeze');}
  await rejects(()=>manyAuthority.verifyControls(manyRequest));let rpPage=await manyAuthority.advance('rp_authority_secret',manyRequest);if(rpPage.done||rpPage.cursor!==4)throw Error('RP page not bounded');await rejects(()=>manyAuthority.evict());manyAuthority=env.SIGNED_RP_AUTHORITY.getByName(manyProject);
  rpPage=await manyAuthority.advance('rp_authority_secret',manyRequest);if(rpPage.done||rpPage.cursor!==8)throw Error('RP audit did not resume');rpPage=await manyAuthority.advance('rp_authority_secret',manyRequest);if(!rpPage.done||rpPage.cursor!==9||!(await manyAuthority.verifyControls(manyRequest)).inventoryComplete)throw Error('multi-page RP audit failed');
  if(!await vault.productionCustodyDisabled(custodyRequest))throw Error('production custody audit enabled');const custodyProof=await vault.verifyCustody(custodyRequest);if(!custodyProof.custodyComplete||JSON.stringify(custodyProof).includes(custodyCanary))throw Error('bootstrap custody leaked a secret');
  await vault.putSecret('vault_secret',signedProject,'signed_client','signed_v2','y'.repeat(43));await rejects(()=>vault.verifyCustody(custodyRequest));await env.CUSTODY_SOURCE.getByName(signedProject).flipAfterFirst(true);await rejects(()=>vault.advanceCustodyAudit('vault_secret',custodyRequest));await env.CUSTODY_SOURCE.getByName(signedProject).flipAfterFirst(false);await vault.advanceCustodyAudit('vault_secret',custodyRequest);
  await env.CUSTODY_SOURCE.getByName(signedProject).configure([{...custodyRows[0],version:'wrong_version'}]);await rejects(()=>vault.verifyCustody(custodyRequest));await env.CUSTODY_SOURCE.getByName(signedProject).configure(custodyRows);
  await vault.corrupt(signedProject,'signed_client','signed_v1');await rejects(()=>vault.verifyCustody(custodyRequest));
  const bulkProject='proj_bulk',bulkRows=Array.from({length:256},(_,i)=>({clientId:`bulk_${String(i).padStart(3,'0')}`,version:'v1',state:'active'}));
  for(let i=0;i<bulkRows.length;i++){const row=bulkRows[i];await policy.registerOwner('policy_secret',bulkProject,row.clientId);await vault.putSecret('vault_secret',bulkProject,row.clientId,row.version,'P'.repeat(40)+String(i).padStart(3,'0'));}
  const bulkSnapshot='a'.repeat(64),bulkDigest=await bootstrapCustodyDigest(bulkProject,bulkSnapshot,bulkRows),bulkRequest={...custodyRequest,nonce:'bulk_nonce',projectId:bulkProject,snapshotDigest:bulkSnapshot,clients:bulkRows.length,custodyEvidence:bulkDigest};await env.CUSTODY_SOURCE.getByName(bulkProject).configure(bulkRows);
  await rejects(()=>vault.verifyCustody(bulkRequest));let page=await vault.advanceCustodyAudit('vault_secret',bulkRequest);if(page.done||page.cursor!==16)throw Error('custody audit page not bounded');await rejects(()=>vault.evict());
  const auditRace=await Promise.allSettled([vault.advanceCustodyAudit('vault_secret',bulkRequest),vault.advanceCustodyAudit('vault_secret',bulkRequest)]),advanced=auditRace.filter(x=>x.status==='fulfilled').map(x=>x.value.cursor);if(!advanced.length||advanced.some(x=>x<32||x>48||x%16!==0))throw Error('concurrent custody audit failed');
  page={done:false,cursor:Math.max(...advanced)};while(!page.done){const previous=page.cursor;page=await vault.advanceCustodyAudit('vault_secret',bulkRequest);if(page.cursor<=previous||page.cursor-previous>16)throw Error('custody audit page changed');}
  if(page.cursor!==256||!(await vault.verifyCustody(bulkRequest)).custodyComplete)throw Error('multi-page custody audit failed');
  await vault.putSecret('vault_secret',bulkProject,bulkRows[0].clientId,'v2','Q'.repeat(43));await rejects(()=>vault.verifyCustody(bulkRequest));page=await vault.advanceCustodyAudit('vault_secret',bulkRequest);if(page.done||page.cursor!==16)throw Error('vault revision did not reset custody audit');
  await policy.registerOwner('policy_secret','proj_boot','bootstrap_client');await rejects(()=>policy.registerOwner('policy_secret','proj_other','bootstrap_client'));await rejects(()=>vault.putSecret('wrong','proj_boot','bootstrap_client','version_initial',syntheticSecret));
  if(!(await vault.putSecret('vault_secret','proj_boot','bootstrap_client','version_initial',syntheticSecret)).stored||!(await vault.putSecret('vault_secret','proj_boot','bootstrap_client','version_initial',syntheticSecret)).alreadyStored||!await vault.noPlaintext())throw Error('vault storage failed');
  await rejects(()=>vault.putSecret('vault_secret','proj_boot','bootstrap_client','version_initial','t'.repeat(43)));
  await rejects(()=>vault.putSecret('vault_secret','proj_boot','bootstrap_client','version_reuse',syntheticSecret));
  const concurrent=await Promise.allSettled([vault.putSecret('vault_secret','proj_boot','bootstrap_client','version_race_a','u'.repeat(43)),vault.putSecret('vault_secret','proj_boot','bootstrap_client','version_race_b','u'.repeat(43))]);if(concurrent.filter(x=>x.status==='fulfilled').length!==1)throw Error('secret reuse race was not fenced');
  const secretRequest={version:1,nonce:'nonce_1',projectId:'proj_boot',recoveryId:'boot_recovery',epoch:'boot_epoch',issuer:'https://boot.invalid/oauth/proj_boot',clientId:'bootstrap_client',credentialVersion:'version_initial',inventoryDigest:(await boot.status('secret','proj_boot')).snapshot_digest};
  if(!await vault.productionDisabled(secretRequest)||!await policy.productionDisabled())throw Error('secret authority production gate was bypassed');
  await policy.freezeRecovery('policy_secret','proj_boot','boot_recovery','boot_epoch',secretRequest.inventoryDigest);await policy.enable(false);await rejects(()=>vault.getSecret(secretRequest));await policy.enable(true);if((await vault.getSecret(secretRequest)).secret!==syntheticSecret)throw Error('vault recovery lookup failed');
  await rejects(()=>vault.getSecret({...secretRequest,recoveryId:'wrong'}));await vault.corrupt('proj_boot','bootstrap_client','version_initial');await rejects(()=>vault.getSecret(secretRequest));
  const writerSource=env.INVENTORY.getByName('proj_writer'),writerAuthority=env.INVENTORY_AUTHORITY.getByName('proj_writer'),writer=env.REPLAY_WRITER.getByName('writer');
  await writerAuthority.setEnabled(true);await writerSource.initialize('secret','proj_writer');await writerSource.bootstrap('secret','proj_writer',[],[],100);
  const writerClaim=[{kind:'dpop',actor:'key_1',proofDigest:'d'.repeat(64),expiresAt:123456,operationId:'writer_1'}];
  if(await writer.execute('proj_writer',writerClaim)!=='accepted'||await writer.count()!==1)throw Error('journaled replay effect failed');
  await rejects(()=>writer.execute('proj_writer',writerClaim));if(await writer.count()!==1)throw Error('replayed effect executed');
  const uncertain=[{...writerClaim[0],proofDigest:'e'.repeat(64),operationId:'writer_2'}];await rejects(()=>writer.execute('proj_writer',uncertain,true));await rejects(()=>writerSource.seal('secret','proj_writer','rec_writer','epoch_writer'));
  await writerSource.resolveReplay('secret','proj_writer','writer_2');await writerSource.seal('secret','proj_writer','rec_writer','epoch_writer');await rejects(()=>writer.execute('proj_writer',uncertain));
  // Synthetic authorities exercise journal, ownership, secret vault, metadata,
  // revocation drains and ambiguous effects, not real production coverage.
  const lifecycle=env.LIFECYCLE.getByName('writer'),lifeProject='proj_lifecycle',lifeInv=env.INVENTORY.getByName(lifeProject),lifeAuthority=env.INVENTORY_AUTHORITY.getByName(lifeProject);
  await lifeAuthority.setEnabled(true);await lifeInv.initialize('secret',lifeProject);await lifeInv.bootstrap('secret',lifeProject,[],[],100);await policy.registerOwner('policy_secret',lifeProject,'life_client');await vault.putSecret('vault_secret',lifeProject,'life_client','life_v1','q'.repeat(43));
  const metadata=await stagingClientMetadataDigest('life_client',['https://rp.invalid/callback']);
  await rejects(()=>lifecycle.write(lifeProject,'disabled_create','life_client',null,'life_v1','create',metadata,{disabled:true}));if(await lifeInv.pendingClient('secret',lifeProject,'disabled_create'))throw Error('disabled lifecycle wrote journal');
  const foreignDigest=await stagingClientMetadataDigest('foreign_client',['https://rp.invalid/callback']);await rejects(()=>lifecycle.write(lifeProject,'foreign_create','foreign_client',null,'v1','create',foreignDigest));if(await lifeInv.pendingClient('secret',lifeProject,'foreign_create'))throw Error('unowned client entered journal');
  await rejects(()=>stagingClientMetadataDigest('life_client',['http://rp.invalid/callback']));await rejects(()=>stagingClientMetadataDigest('life_client',['https://rp.invalid/callback','https://rp.invalid/callback']));
  await rejects(()=>lifecycle.write(lifeProject,'life_create','life_client',null,'life_v1','create',metadata,{badMetadata:true}));
  if(await lifecycle.count()!==0)throw Error('mismatched metadata created client');
  await rejects(()=>lifeInv.recordClient('secret',lifeProject,'life_create','life_client',null,'life_v1','active','f'.repeat(64)));
  if(!(await lifecycle.write(lifeProject,'life_create','life_client',null,'life_v1','create',metadata)).applied||await lifecycle.count()!==1)throw Error('client creation failed');
  if(!(await lifecycle.write(lifeProject,'life_create','life_client',null,'life_v1','create',metadata)).alreadyApplied)throw Error('creation retry not idempotent');
  await lifeAuthority.setEnabled(false);await rejects(()=>lifecycle.write(lifeProject,'life_revoke','life_client','life_v1','life_v2','revoke',''));if(await lifecycle.count()!==1)throw Error('unverified revoke deleted client');
  await lifeAuthority.setEnabled(true);if(!(await lifecycle.write(lifeProject,'life_revoke','life_client','life_v1','life_v2','revoke','')).applied||await lifecycle.count()!==0)throw Error('journaled revoke failed');
  await rejects(()=>lifeInv.recordClient('secret',lifeProject,'reuse','life_client','life_v2','life_v3','active'));await lifeInv.seal('secret',lifeProject,'life_recovery','life_epoch');
  const sealedLife=await lifeInv.client('secret',lifeProject,'life_recovery','life_epoch','life_client');if(sealedLife.state!=='revoked'||sealedLife.metadata_digest!==metadata)throw Error('client commitment not retained');
  const clientRecovery=env.CLIENT_RECOVERY.getByName('recovery');await clientRecovery.seed('life_client');await policy.freezeRecovery('policy_secret',lifeProject,'life_recovery','life_epoch',sealedLife.snapshotDigest);
  await lifeAuthority.setEnabled(false);await rejects(()=>clientRecovery.reconcile(lifeProject,'life_recovery','life_epoch','life_client'));if(!await clientRecovery.read('life_client'))throw Error('unverified recovery revoked client');
  await lifeAuthority.setEnabled(true);const revokeRequest={version:1,nonce:'life_nonce',projectId:lifeProject,recoveryId:'life_recovery',epoch:'life_epoch',issuer:`https://example.invalid/oauth/${lifeProject}`,clientId:'life_client',credentialVersion:'life_v2',inventoryDigest:sealedLife.snapshotDigest,metadataDigest:metadata};
  let bounded=await policy.authorizeRecoveryRevocation(revokeRequest);if(bounded.expiresAt-Date.now()>10000)throw Error('forwarded revocation proof exceeded freshness margin');
  await lifeAuthority.setRevocationTTL(1000);bounded=await policy.authorizeRecoveryRevocation(revokeRequest);if(bounded.expiresAt-Date.now()>1000)throw Error('forwarded revocation proof extended upstream expiry');await lifeAuthority.setRevocationTTL(30000);
  await rejects(()=>clientRecovery.reconcile(lifeProject,'life_recovery','life_epoch','life_client',{production:true}));await clientRecovery.reconcile(lifeProject,'life_recovery','life_epoch','life_client');await clientRecovery.reconcile(lifeProject,'life_recovery','life_epoch','life_client');if(await clientRecovery.read('life_client'))throw Error('revoked client survived recovery');
  const raceProject='proj_life_race',raceInv=env.INVENTORY.getByName(raceProject);await env.INVENTORY_AUTHORITY.getByName(raceProject).setEnabled(true);await raceInv.initialize('secret',raceProject);await raceInv.bootstrap('secret',raceProject,[],[],100);await policy.registerOwner('policy_secret',raceProject,'race_client');await vault.putSecret('vault_secret',raceProject,'race_client','race_v1','w'.repeat(43));
  const raceDigest=await stagingClientMetadataDigest('race_client',['https://rp.invalid/callback']),beforeRace=await lifecycle.count();
  const race=await Promise.allSettled([lifecycle.write(raceProject,'race_create','race_client',null,'race_v1','create',raceDigest),lifecycle.write(raceProject,'race_create','race_client',null,'race_v1','create',raceDigest)]);
  if(!race.some(r=>r.status==='fulfilled'&&r.value.applied)||await lifecycle.count()!==beforeRace+1)throw Error('concurrent client creation not fenced');
  await raceInv.seal('secret',raceProject,'race_recovery','race_epoch');const raceRecord=await raceInv.client('secret',raceProject,'race_recovery','race_epoch','race_client');await policy.freezeRecovery('policy_secret',raceProject,'race_recovery','race_epoch',raceRecord.snapshotDigest);await clientRecovery.seed('race_client');
  await rejects(()=>clientRecovery.reconcile(raceProject,'race_recovery','race_epoch','race_client',{badProfile:true}));await rejects(()=>clientRecovery.reconcile(raceProject,'race_recovery','race_epoch','race_client',{badMetadata:true}));if((await clientRecovery.read('race_client')).secret!=='old')throw Error('mismatched recovery changed client');
  await clientRecovery.reconcile(raceProject,'race_recovery','race_epoch','race_client');const restored=await clientRecovery.read('race_client');if(restored.secret!=='w'.repeat(43)||restored.redirects!==JSON.stringify(['https://rp.invalid/callback']))throw Error('client metadata recovery failed');
  await clientRecovery.reconcile(raceProject,'race_recovery','race_epoch','race_client');await rejects(()=>clientRecovery.reconcile(raceProject,'race_recovery','wrong_epoch','race_client'));await rejects(()=>clientRecovery.reconcile(raceProject,'race_recovery','race_epoch','race_client',{denied:true}));
  const ambProject='proj_ambiguous',ambInv=env.INVENTORY.getByName(ambProject);await env.INVENTORY_AUTHORITY.getByName(ambProject).setEnabled(true);await ambInv.initialize('secret',ambProject);await ambInv.bootstrap('secret',ambProject,[],[],100);await policy.registerOwner('policy_secret',ambProject,'amb_client');await vault.putSecret('vault_secret',ambProject,'amb_client','amb_v1','v'.repeat(43));
  const ambDigest=await stagingClientMetadataDigest('amb_client',['https://rp.invalid/callback']);await rejects(()=>lifecycle.write(ambProject,'amb_create','amb_client',null,'amb_v1','create',ambDigest,{lostAck:true}));
  await rejects(()=>lifecycle.write(ambProject,'amb_create','amb_client',null,'amb_v1','create',ambDigest));await rejects(()=>ambInv.seal('secret',ambProject,'amb_recovery','amb_epoch'));
  await authority.setEnabled(false);
  let event=await a.recordClient('secret','proj_one','event_1','client_1',null,'version_1','active','a'.repeat(64));if(!event.recorded)throw Error('client event not recorded');
  await policy.registerOwner('policy_secret','proj_one','client_1');await vault.putSecret('vault_secret','proj_one','client_1','version_1',syntheticSecret);const pending=await a.pendingClient('secret','proj_one','event_1');const writerSecret={version:1,nonce:'nonce_2',projectId:'proj_one',issuer:'https://one.invalid/oauth/proj_one',eventId:'event_1',clientId:'client_1',credentialVersion:'version_1',sequence:pending.sequence};await rejects(()=>vault.getWriterSecret(writerSecret));await policy.beginWriter('policy_secret','proj_one','event_1',writerSecret.issuer);await rejects(()=>policy.freezeRecovery('policy_secret','proj_one','recovery_test','epoch_test','a'.repeat(64)));if((await vault.getWriterSecret(writerSecret)).secret!==syntheticSecret)throw Error('vault writer lookup failed');
  event=await a.recordClient('secret','proj_one','event_1','client_1',null,'version_1','active','a'.repeat(64));if(event.recorded||!event.alreadyRecorded)throw Error('ambiguous event retry permitted execution');
  await rejects(()=>a.recordClient('secret','proj_one','event_2','client_1','version_1','version_2','revoked'));
  await rejects(()=>a.seal('secret','proj_one','recovery_1','epoch_1'));await rejects(()=>a.confirmClient('secret','proj_one','event_1','wrong','active'));
  await rejects(()=>a.confirmClient('secret','proj_one','event_1','version_1','active'));if(!await a.claimClient('secret','proj_one','event_1')||await a.claimClient('secret','proj_one','event_1'))throw Error('client apply claim not exclusive');
  await rejects(()=>vault.getWriterSecret(writerSecret));
  await rejects(()=>a.resolveClient('secret','proj_one','event_1'));await authority.setEnabled(true);if((await a.resolveClient('secret','proj_one','event_1')).applied)throw Error('client outcome mismatch');if(!await a.claimClient('secret','proj_one','event_1'))throw Error('verified unused client claim not retriable');await authority.setEnabled(false);
  await a.confirmClient('secret','proj_one','event_1','version_1','active');await policy.finishWriter('policy_secret','proj_one','event_1');await policy.finishWriter('policy_secret','proj_one','event_1');await a.recordClient('secret','proj_one','event_2','client_1','version_1','version_2','revoked');await a.claimClient('secret','proj_one','event_2');await a.confirmClient('secret','proj_one','event_2','version_2','revoked');
  await rejects(()=>a.recordClient('secret','proj_one','event_3','client_1','version_2','version_1','active'));
  const marker='a'.repeat(64),first=await a.claimReplay('secret','proj_one','assertion','client_1',marker,123456,'op_1');if(!first.claimed)throw Error('replay claim failed');
  const retry=await a.claimReplay('secret','proj_one','assertion','client_1',marker,123456,'op_1');if(retry.claimed||!retry.alreadyClaimed)throw Error('ambiguous replay re-admitted');
  if((await a.claimReplay('secret','proj_one','assertion','client_1',marker,123456,'op_2')).claimed)throw Error('replay re-admitted');
  await rejects(()=>a.seal('secret','proj_one','recovery_1','epoch_1'));await a.settleReplay('secret','proj_one','op_1');
  if(!(await b.claimReplay('secret','proj_other','assertion','client_1',marker,123456,'other_op')).claimed)throw Error('other project blocked');
  await b.settleReplay('secret','proj_other','other_op');
  for(let i=0;i<65;i++){if(!(await a.claimReplay('secret','proj_one','dpop','key_1',i.toString(16).padStart(64,'0'),123456,`dpop_${i}`)).claimed)throw Error('dpop claim failed');await a.settleReplay('secret','proj_one',`dpop_${i}`);}
  await rejects(()=>a.seal('secret','proj_one','recovery_1','epoch_1'));await authority.setEnabled(true);await authority.pauseNext();
  const raced=a.seal('secret','proj_one','recovery_1','epoch_1').then(()=>false,()=>true);let waiting=false;for(let i=0;i<100;i++){if(await authority.waiting()){waiting=true;break}}if(!waiting)throw Error('seal did not pause');
  await a.claimReplay('secret','proj_one','dpop','key_2','b'.repeat(64),123456,'raced_op');await a.settleReplay('secret','proj_one','raced_op');await authority.resume();if(!await raced)throw Error('changed inventory sealed');
  const sealed=await a.seal('secret','proj_one','recovery_1','epoch_1');if(sealed.state!=='sealed'||!/^[a-f0-9]{64}$/.test(sealed.snapshot_digest))throw Error('seal failed');
  await rejects(()=>a.claimReplay('secret','proj_one','dpop','key_2','c'.repeat(64),123456,'new_op'));await rejects(()=>a.recordClient('secret','proj_one','event_4','client_2',null,'version_1','active','b'.repeat(64)));
  const clients=await a.page('secret','proj_one','recovery_1','epoch_1','clients');if(clients.rows.length!==1||clients.rows[0].version!=='version_2'||clients.rows[0].state!=='revoked')throw Error('client inventory incorrect');
  const p1=await a.page('secret','proj_one','recovery_1','epoch_1','dpop'),p2=await a.page('secret','proj_one','recovery_1','epoch_1','dpop',p1.next);if(p1.rows.length!==64||p2.rows.length!==2||p2.next!==null||p1.snapshotDigest!==sealed.snapshot_digest||p2.snapshotDigest!==sealed.snapshot_digest)throw Error('replay pagination incorrect');
  const owner=env.REPLAY_OWNER.getByName('one');await owner.init();await owner.seed();await owner.fence(false);await rejects(()=>owner.advance('assertions'));await owner.fence(true);
  if(!(await owner.advance('assertions')).done)throw Error('assertion restore did not complete');await owner.trigger(true);await rejects(()=>owner.advance('dpop'));if((await owner.results()).dpop!==1)throw Error('failed replay page mutated state');await owner.trigger(false);
  if((await owner.advance('dpop')).done||!(await owner.advance('dpop')).done)throw Error('replay restore did not complete in pages');
  const result=await owner.results();if(result.assertions!==1||result.dpop!==66||result.expiry!==999999||result.other!==777777||!await owner.replayDenied())throw Error('replay restoration or project isolation failed');
  await rejects(()=>a.page('secret','proj_one','wrong','epoch_1','dpop'));await rejects(()=>a.evict());a=env.INVENTORY.getByName('proj_one');if((await a.status('secret','proj_one')).snapshot_digest!==sealed.snapshot_digest)throw Error('sealed history lost on restart');
  await authority.setEnabled(false);await rejects(()=>a.release('secret','proj_one','recovery_1','epoch_1'));await authority.setEnabled(true);await a.release('secret','proj_one','recovery_1','epoch_1');
  await rejects(()=>a.seal('secret','proj_one','recovery_1','epoch_1'));const second=await a.seal('secret','proj_one','recovery_2','epoch_2');if(second.sequence!==sealed.sequence||second.snapshot_digest!==sealed.snapshot_digest)throw Error('next recovery lost independent history');
  return Response.json({ok:true});
}catch(error){return Response.json({error:String(error),stack:error?.stack,phase:fixturePhase},{status:500})}}};
