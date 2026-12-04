import { DurableObject } from 'cloudflare:workers';

const identity=/^[A-Za-z0-9_-]{1,128}$/;
const digest=/^[a-f0-9]{64}$/;
function valid(value){return typeof value==='string'&&identity.test(value)}
export async function snapshotDigest(projectId,sequence,clients,replays){
  if(!Array.isArray(replays)||replays.some(r=>!r||!valid(r.operation_id)))throw Error('Invalid snapshot replay operation');
  const canonical=JSON.stringify([3,projectId,sequence,clients.map(r=>[r.client_id,r.version,r.state,r.metadata_digest]),replays.map(r=>[r.kind,r.actor,r.proof_digest,r.expires_at,r.operation_id,r.sequence])]);
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical)));return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
}
async function sha(value){const b=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value))));return Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');}
async function legacyDigest(format,projectId,sequence,clients,replays){return sha([format,projectId,sequence,clients.map(r=>format===1?[r.client_id,r.version,r.state]:[r.client_id,r.version,r.state,r.metadata_digest]),replays.map(r=>[r.kind,r.actor,r.proof_digest,r.expires_at,r.sequence])]);}
function authorize(env,secret){
  const key=env.MAPI_INVENTORY_CONTROL_TOKEN;
  if(env.MAPI_LOCAL_TEST!=='1'||env.MAPI_RECOVERY_INVENTORY_STAGING_ENABLED!=='1'||typeof key!=='string'||!key||typeof secret!=='string'||secret.length!==key.length)throw Error('Recovery inventory disabled');
  let difference=0;for(let i=0;i<key.length;i++)difference|=key.charCodeAt(i)^secret.charCodeAt(i);if(difference)throw Error('Recovery inventory denied');
}

// Staging-only reference. This object must be in a separate restore domain.
// Writers must journal before an effect; a journal alone cannot establish that
// all existing clients were inventoried or that every writer is integrated.
export class RecoveryCredentialInventory extends DurableObject {
  constructor(ctx,env){super(ctx,env);ctx.storage.sql.exec(`
    CREATE TABLE IF NOT EXISTS inventory_format (singleton INTEGER PRIMARY KEY CHECK(singleton=1), version INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS inventory_state (singleton INTEGER PRIMARY KEY CHECK(singleton=1), project_id TEXT NOT NULL, sequence INTEGER NOT NULL, state TEXT NOT NULL CHECK(state IN ('open','sealed')), recovery_id TEXT, epoch TEXT, snapshot_digest TEXT);
    CREATE TABLE IF NOT EXISTS inventory_client (client_id TEXT PRIMARY KEY, version TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('active','revoked')), metadata_digest TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS inventory_client_history (event_id TEXT PRIMARY KEY, sequence INTEGER NOT NULL UNIQUE, client_id TEXT NOT NULL, prior_version TEXT, version TEXT NOT NULL, state TEXT NOT NULL, metadata_digest TEXT NOT NULL, applied INTEGER NOT NULL CHECK(applied IN (0,1)), claimed INTEGER NOT NULL CHECK(claimed IN (0,1)), UNIQUE(client_id,version));
    CREATE TABLE IF NOT EXISTS inventory_replay (kind TEXT NOT NULL CHECK(kind IN ('assertion','dpop')), actor TEXT NOT NULL, proof_digest TEXT NOT NULL, expires_at INTEGER NOT NULL, operation_id TEXT NOT NULL UNIQUE, sequence INTEGER NOT NULL UNIQUE, settled INTEGER NOT NULL CHECK(settled IN (0,1)), PRIMARY KEY(kind,actor,proof_digest));
    CREATE TABLE IF NOT EXISTS inventory_seals (recovery_id TEXT PRIMARY KEY, epoch TEXT NOT NULL UNIQUE, sequence INTEGER NOT NULL, snapshot_digest TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS inventory_bootstrap (singleton INTEGER PRIMARY KEY CHECK(singleton=1), snapshot_digest TEXT NOT NULL, replay_through INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS inventory_migration (singleton INTEGER PRIMARY KEY CHECK(singleton=1),old_format INTEGER NOT NULL,old_digest TEXT NOT NULL,new_digest TEXT NOT NULL,seals_digest TEXT NOT NULL,history_digest TEXT NOT NULL,metadata_input_digest TEXT NOT NULL,bootstrap_digest TEXT NOT NULL,evidence_digest TEXT NOT NULL,legacy_recovery_id TEXT);
  `);
    const sql=ctx.storage.sql,columns=['inventory_client','inventory_client_history'].map(t=>sql.exec(`PRAGMA table_info(${t})`).toArray().some(c=>c.name==='metadata_digest'));
    if(columns[0]!==columns[1])throw Error('Inventory schema requires manual repair');
    this.legacyFormat=columns[0]?2:1;
    this.migrationRequired=ctx.storage.transactionSync(()=>{const format=sql.exec('SELECT version FROM inventory_format WHERE singleton=1').toArray()[0];
      if(format){if(format.version===3&&columns[0])return false;if([1,2].includes(format.version)&&format.version===this.legacyFormat)return true;throw Error('Inventory commitment requires explicit migration');}
      for(const table of ['inventory_state','inventory_client','inventory_client_history','inventory_replay','inventory_seals','inventory_bootstrap','inventory_migration'])if(sql.exec(`SELECT 1 FROM ${table} LIMIT 1`).toArray().length)return true;
      if(!columns[0])throw Error('Empty legacy schema requires explicit migration');sql.exec('INSERT INTO inventory_format VALUES (1,3)');return false;});
  }
  requireCurrent(){if(this.migrationRequired)throw Error('Inventory commitment requires explicit migration');}
  async migrateLegacy(secret,projectId,metadata=[]){
    authorize(this.env,secret);if(this.env.MAPI_RECOVERY_INVENTORY_MIGRATION_ENABLED!=='1'||!valid(projectId)||!Array.isArray(metadata))throw Error('Inventory migration unavailable');
    if(!this.migrationRequired){const prior=this.ctx.storage.sql.exec('SELECT * FROM inventory_migration WHERE singleton=1').toArray()[0],state=this.ctx.storage.sql.exec('SELECT project_id FROM inventory_state WHERE singleton=1').toArray()[0];if(prior&&state?.project_id===projectId&&prior.metadata_input_digest===await sha(metadata))return {migrated:false,alreadyMigrated:true,oldDigest:prior.old_digest,newDigest:prior.new_digest};throw Error('Inventory migration not required or retry conflict');}
    metadata=structuredClone(metadata);const sql=this.ctx.storage.sql,format=this.legacyFormat;
    const capture=()=>({state:sql.exec('SELECT * FROM inventory_state WHERE singleton=1').toArray()[0]??null,clients:sql.exec(`SELECT client_id,version,state${format===2?',metadata_digest':''} FROM inventory_client ORDER BY client_id LIMIT 257`).toArray(),replays:sql.exec('SELECT kind,actor,proof_digest,expires_at,operation_id,sequence,settled FROM inventory_replay ORDER BY kind,sequence LIMIT 257').toArray(),seals:sql.exec('SELECT recovery_id,epoch,sequence,snapshot_digest FROM inventory_seals ORDER BY recovery_id LIMIT 257').toArray(),bootstrap:sql.exec('SELECT snapshot_digest,replay_through FROM inventory_bootstrap WHERE singleton=1').toArray()[0]??null,history:sql.exec('SELECT * FROM inventory_client_history ORDER BY sequence LIMIT 4097').toArray(),pending:sql.exec('SELECT 1 FROM inventory_client_history WHERE applied=0 LIMIT 1').toArray().length});
    const before=capture(),state=before.state;if(!state||state.project_id!==projectId||!Number.isSafeInteger(state.sequence)||state.sequence<0||!['open','sealed'].includes(state.state)||before.clients.length>256||before.replays.length>256||before.seals.length>256||before.history.length>4096||before.pending||before.replays.some(r=>r.settled!==1))throw Error('Legacy inventory cannot migrate');
    if(format===1&&state.state==='sealed')throw Error('Legacy format 1 seal must be released before migration');
    if(state.state==='open'&&(state.recovery_id!==null||state.epoch!==null||state.snapshot_digest!==null))throw Error('Invalid legacy open state');
    if(state.state==='sealed'&&(!valid(state.recovery_id)||!valid(state.epoch)||typeof state.snapshot_digest!=='string'||!digest.test(state.snapshot_digest)))throw Error('Invalid legacy sealed state');
    if(!before.bootstrap||typeof before.bootstrap.snapshot_digest!=='string'||!digest.test(before.bootstrap.snapshot_digest)||!Number.isSafeInteger(before.bootstrap.replay_through)||before.bootstrap.replay_through<0)throw Error('Legacy bootstrap unavailable');
    if(before.seals.some(r=>!valid(r.recovery_id)||!valid(r.epoch)||!Number.isSafeInteger(r.sequence)||r.sequence<0||r.sequence>state.sequence||typeof r.snapshot_digest!=='string'||!digest.test(r.snapshot_digest)))throw Error('Invalid legacy seals');
    const sequences=new Set(),latest=new Map();for(const h of before.history){if(!valid(h.event_id)||!valid(h.client_id)||!valid(h.version)||(h.prior_version!==null&&!valid(h.prior_version))||!['active','revoked'].includes(h.state)||h.applied!==1||![0,1].includes(h.claimed)||!Number.isSafeInteger(h.sequence)||h.sequence<1||h.sequence>state.sequence||sequences.has(h.sequence))throw Error('Invalid legacy client history');sequences.add(h.sequence);latest.set(h.client_id,h);}
    for(const r of before.replays){if(!['assertion','dpop'].includes(r.kind)||!valid(r.actor)||typeof r.proof_digest!=='string'||!digest.test(r.proof_digest)||!valid(r.operation_id)||!Number.isSafeInteger(r.expires_at)||r.expires_at<0||!Number.isSafeInteger(r.sequence)||r.sequence<1||r.sequence>state.sequence||sequences.has(r.sequence))throw Error('Invalid legacy replay history');sequences.add(r.sequence);}
    if(sequences.size!==state.sequence||latest.size!==before.clients.length||before.clients.some(c=>{const h=latest.get(c.client_id);return !h||h.version!==c.version||h.state!==c.state}))throw Error('Legacy inventory history incomplete');
    let clients;if(format===1){if(metadata.length!==before.clients.length)throw Error('Legacy client metadata incomplete');clients=before.clients.map((r,i)=>{const m=metadata[i];if(!m||m.clientId!==r.client_id||typeof m.metadataDigest!=='string'||(r.state==='active'?!digest.test(m.metadataDigest):(m.metadataDigest!==''&&!digest.test(m.metadataDigest))))throw Error('Legacy client metadata invalid');return {...r,metadata_digest:m.metadataDigest};});}
    else {if(metadata.length)throw Error('Legacy metadata already committed');clients=before.clients;}
    if(clients.some(r=>!valid(r.client_id)||!valid(r.version)||!['active','revoked'].includes(r.state)||typeof r.metadata_digest!=='string'||(r.metadata_digest!==''&&!digest.test(r.metadata_digest)))||before.replays.some(r=>!valid(r.operation_id)))throw Error('Legacy inventory invalid');
    const oldDigest=await legacyDigest(format,projectId,state.sequence,before.clients,before.replays),newDigest=await snapshotDigest(projectId,state.sequence,clients,before.replays),sealsDigest=await sha(before.seals.map(r=>[r.recovery_id,r.epoch,r.sequence,r.snapshot_digest])),historyDigest=await sha(before.history),metadataInputDigest=await sha(metadata);
    if(state.state==='sealed'&&(state.snapshot_digest!==oldDigest||!before.seals.some(r=>r.recovery_id===state.recovery_id&&r.epoch===state.epoch&&r.sequence===state.sequence&&r.snapshot_digest===oldDigest)))throw Error('Legacy active seal mismatch');
    const authority=this.env.RECOVERY_INVENTORY_MIGRATION_AUTHORITY;if(!authority||typeof authority.verify!=='function')throw Error('Inventory migration authority unavailable');
    const request={version:1,nonce:crypto.randomUUID(),projectId,oldFormat:format,sequence:state.sequence,state:state.state,oldDigest,newDigest,sealsDigest,historyDigest,metadataInputDigest,bootstrapDigest:before.bootstrap?.snapshot_digest??'',replayThrough:before.bootstrap?.replay_through??0},proof=await authority.verify(request),now=Date.now();
    if(!proof||Object.keys(request).some(k=>proof[k]!==request[k])||proof.sourceVerified!==true||proof.operationIdentitiesVerified!==true||proof.metadataVerified!==true||proof.historicalSealsPreserved!==true||proof.backupRetained!==true||proof.writersDrained!==true||proof.heldUntilRelease!==true||typeof proof.evidenceDigest!=='string'||!digest.test(proof.evidenceDigest)||!Number.isSafeInteger(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt-now>30000)throw Error('Inventory migration unverified');
    const result=this.ctx.storage.transactionSync(()=>{if(!this.migrationRequired||Date.now()>=proof.expiresAt||JSON.stringify(capture())!==JSON.stringify(before))throw Error('Legacy inventory changed during migration');
      if(format===1){sql.exec("ALTER TABLE inventory_client ADD COLUMN metadata_digest TEXT NOT NULL DEFAULT ''");sql.exec("ALTER TABLE inventory_client_history ADD COLUMN metadata_digest TEXT NOT NULL DEFAULT ''");for(const c of clients)sql.exec('UPDATE inventory_client SET metadata_digest=? WHERE client_id=?',c.metadata_digest,c.client_id);}
      sql.exec('INSERT OR REPLACE INTO inventory_format VALUES (1,3)');sql.exec('INSERT INTO inventory_migration VALUES (1,?,?,?,?,?,?,?,?,?)',format,oldDigest,newDigest,sealsDigest,historyDigest,metadataInputDigest,before.bootstrap?.snapshot_digest??'',proof.evidenceDigest,state.state==='sealed'?state.recovery_id:null);return {migrated:true,alreadyMigrated:false,oldDigest,newDigest};});
    this.migrationRequired=false;return result;
  }
  initialize(secret,projectId){authorize(this.env,secret);this.requireCurrent();if(!valid(projectId))throw Error('Invalid inventory project');return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql;sql.exec("INSERT OR IGNORE INTO inventory_state VALUES (1,?,0,'open',NULL,NULL,NULL)",projectId);const s=sql.exec('SELECT * FROM inventory_state WHERE singleton=1').one();if(s.project_id!==projectId)throw Error('Inventory project mismatch');return true;});}
  status(secret,projectId){authorize(this.env,secret);this.requireCurrent();const s=this.ctx.storage.sql.exec('SELECT * FROM inventory_state WHERE singleton=1').toArray()[0];if(!s||s.project_id!==projectId||!Number.isSafeInteger(s.sequence)||s.sequence<0)throw Error('Inventory project mismatch');return s;}
  async bootstrap(secret,projectId,clients,replays,replayThrough){
    authorize(this.env,secret);this.requireCurrent();
    if(!valid(projectId)||!Array.isArray(clients)||clients.length>256||!Array.isArray(replays)||replays.length>256||!Number.isSafeInteger(replayThrough)||replayThrough<0)throw Error('Invalid inventory bootstrap');
    clients=structuredClone(clients);replays=structuredClone(replays);
    let previous='';for(const row of clients){if(!row||!valid(row.clientId)||row.clientId<=previous||!valid(row.version)||!['active','revoked'].includes(row.state)||(row.metadataDigest!==undefined&&(typeof row.metadataDigest!=='string'||!digest.test(row.metadataDigest))))throw Error('Invalid bootstrap client');previous=row.clientId;}
    const keys=new Set(),operations=new Set();for(const row of replays){if(!row||!['assertion','dpop'].includes(row.kind)||!valid(row.actor)||typeof row.proofDigest!=='string'||!digest.test(row.proofDigest)||!Number.isSafeInteger(row.expiresAt)||row.expiresAt<0||!valid(row.operationId))throw Error('Invalid bootstrap replay');const key=JSON.stringify([row.kind,row.actor,row.proofDigest]);if(keys.has(key)||operations.has(row.operationId))throw Error('Duplicate bootstrap replay');keys.add(key);operations.add(row.operationId);}
    const normalizedClients=clients.map(r=>({client_id:r.clientId,version:r.version,state:r.state,metadata_digest:r.metadataDigest??''})),normalizedReplay=replays.map((r,i)=>({kind:r.kind,actor:r.actor,proof_digest:r.proofDigest,expires_at:r.expiresAt,operation_id:r.operationId,sequence:clients.length+i+1})).sort((a,b)=>a.kind<b.kind?-1:a.kind>b.kind?1:a.sequence-b.sequence),sequence=clients.length+replays.length;
    const commitment=await snapshotDigest(projectId,sequence,normalizedClients,normalizedReplay),sql=this.ctx.storage.sql,prior=sql.exec('SELECT * FROM inventory_bootstrap WHERE singleton=1').toArray()[0];
    if(prior){if(sql.exec('SELECT 1 FROM inventory_migration WHERE singleton=1').toArray().length)throw Error('Legacy bootstrap cannot be retried as format 3');if(prior.snapshot_digest!==commitment||prior.replay_through!==replayThrough)throw Error('Bootstrap conflict');return {bootstrapped:false,alreadyBootstrapped:true,snapshotDigest:commitment};}
    const state=this.status(secret,projectId);if(state.state!=='open'||state.sequence!==0)throw Error('Inventory bootstrap requires empty journal');
    if(!this.env.RECOVERY_INVENTORY_AUTHORITY||typeof this.env.RECOVERY_INVENTORY_AUTHORITY.verifyBootstrap!=='function')throw Error('Independent bootstrap authority unavailable');
    const request={version:1,nonce:crypto.randomUUID(),projectId,snapshotDigest:commitment,replayThrough,clients:clients.length,replays:replays.length};const proof=await this.env.RECOVERY_INVENTORY_AUTHORITY.verifyBootstrap(request),now=Date.now();
    if(!proof||Object.keys(request).some(k=>proof[k]!==request[k])||proof.clientsComplete!==true||proof.replayHistoryComplete!==true||proof.writersDrained!==true||proof.heldUntilRelease!==true||!Number.isSafeInteger(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt-now>30000)throw Error('Inventory bootstrap not verified');
    return this.ctx.storage.transactionSync(()=>{const current=this.status(secret,projectId);if(current.state!=='open'||current.sequence!==0||sql.exec('SELECT 1 FROM inventory_bootstrap').toArray().length||Date.now()>=proof.expiresAt)throw Error('Inventory changed during bootstrap');
      clients.forEach((r,i)=>{sql.exec('INSERT INTO inventory_client VALUES (?,?,?,?)',r.clientId,r.version,r.state,r.metadataDigest??'');sql.exec('INSERT INTO inventory_client_history (event_id,sequence,client_id,prior_version,version,state,metadata_digest,applied,claimed) VALUES (?, ?, ?, NULL, ?, ?, ?, 1, 0)',`bootstrap_${i}`,i+1,r.clientId,r.version,r.state,r.metadataDigest??'');});
      replays.forEach((r,i)=>sql.exec('INSERT INTO inventory_replay VALUES (?, ?, ?, ?, ?, ?, 1)',r.kind,r.actor,r.proofDigest,r.expiresAt,r.operationId,clients.length+i+1));
      sql.exec('UPDATE inventory_state SET sequence=? WHERE singleton=1',sequence);sql.exec('INSERT INTO inventory_bootstrap VALUES (1,?,?)',commitment,replayThrough);return {bootstrapped:true,alreadyBootstrapped:false,snapshotDigest:commitment};});
  }
  recordClient(secret,projectId,eventId,clientId,priorVersion,version,state,metadataDigest=''){
    authorize(this.env,secret);if(!valid(eventId)||eventId.startsWith('bootstrap_')||!valid(clientId)||(priorVersion!==null&&!valid(priorVersion))||!valid(version)||!['active','revoked'].includes(state)||priorVersion===version||(priorVersion===null?(state!=='active'||typeof metadataDigest!=='string'||!digest.test(metadataDigest)):metadataDigest!==''))throw Error('Invalid client inventory event');
    return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql,s=this.status(secret,projectId),prior=sql.exec('SELECT * FROM inventory_client_history WHERE event_id=?',eventId).toArray()[0];
      if(s.state!=='open'||s.sequence>=Number.MAX_SAFE_INTEGER)throw Error('Inventory sealed');
      if(!sql.exec('SELECT 1 FROM inventory_bootstrap WHERE singleton=1').toArray().length)throw Error('Inventory bootstrap missing');
      if(prior){if(prior.client_id!==clientId||prior.prior_version!==priorVersion||prior.version!==version||prior.state!==state||(priorVersion===null&&prior.metadata_digest!==metadataDigest))throw Error('Inventory event conflict');return {sequence:prior.sequence,recorded:false,alreadyRecorded:true};}
      if(sql.exec('SELECT 1 FROM inventory_client_history WHERE client_id=? AND applied=0 LIMIT 1',clientId).toArray().length)throw Error('Previous client event unresolved');
      const current=sql.exec('SELECT version,state,metadata_digest FROM inventory_client WHERE client_id=?',clientId).toArray()[0];if((current?.version??null)!==priorVersion||current?.state==='revoked')throw Error('Client version mismatch');
      const commitment=current?.metadata_digest??metadataDigest;
      sql.exec('INSERT INTO inventory_client_history (event_id,sequence,client_id,prior_version,version,state,metadata_digest,applied,claimed) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0)',eventId,s.sequence+1,clientId,priorVersion,version,state,commitment);
      sql.exec('INSERT INTO inventory_client VALUES (?, ?, ?, ?) ON CONFLICT(client_id) DO UPDATE SET version=excluded.version,state=excluded.state',clientId,version,state,commitment);
      sql.exec('UPDATE inventory_state SET sequence=sequence+1 WHERE singleton=1');return {sequence:s.sequence+1,recorded:true,alreadyRecorded:false};});
  }
  confirmClient(secret,projectId,eventId,version,state){
    authorize(this.env,secret);if(!valid(eventId)||!valid(version)||!['active','revoked'].includes(state))throw Error('Invalid client confirmation');
    return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql,s=this.status(secret,projectId);if(s.state!=='open')throw Error('Inventory sealed');
      const row=sql.exec('SELECT client_id,version,state,applied,claimed FROM inventory_client_history WHERE event_id=?',eventId).toArray()[0];if(!row||row.version!==version||row.state!==state||(row.applied===0&&row.claimed!==1))throw Error('Client confirmation mismatch');
      if(row.applied===0)sql.exec('UPDATE inventory_client_history SET applied=1 WHERE event_id=? AND applied=0',eventId);return true;});
  }
  pendingClient(secret,projectId,eventId){
    authorize(this.env,secret);if(!valid(eventId)||eventId.startsWith('bootstrap_'))throw Error('Invalid client event');
    const sql=this.ctx.storage.sql,s=this.status(secret,projectId);if(s.state!=='open')throw Error('Inventory sealed');
    const row=sql.exec('SELECT event_id,client_id,prior_version,version,state,metadata_digest,applied,claimed,sequence FROM inventory_client_history WHERE event_id=?',eventId).toArray()[0];
    if(!row)return null;if(row.applied===0){const current=sql.exec('SELECT version,state,metadata_digest FROM inventory_client WHERE client_id=?',row.client_id).toArray()[0];if(!current||current.version!==row.version||current.state!==row.state||current.metadata_digest!==row.metadata_digest)throw Error('Pending client event changed');}return row;
  }
  claimClient(secret,projectId,eventId){
    authorize(this.env,secret);if(!valid(eventId)||eventId.startsWith('bootstrap_'))throw Error('Invalid client event');
    return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql,row=this.pendingClient(secret,projectId,eventId);if(!row||row.applied!==0)throw Error('Client event unavailable');if(row.claimed===1)return false;
      sql.exec('UPDATE inventory_client_history SET claimed=1 WHERE event_id=? AND applied=0 AND claimed=0',eventId);if(sql.exec('SELECT changes() n').one().n!==1)throw Error('Client claim failed');return true;});
  }
  async resolveClient(secret,projectId,eventId){
    authorize(this.env,secret);const row=this.pendingClient(secret,projectId,eventId);if(!row||row.applied!==0||row.claimed!==1)throw Error('Client event is not ambiguous');
    if(!this.env.RECOVERY_INVENTORY_AUTHORITY||typeof this.env.RECOVERY_INVENTORY_AUTHORITY.verifyClientOutcome!=='function')throw Error('Client outcome authority unavailable');
    const request={version:1,nonce:crypto.randomUUID(),projectId,eventId,clientId:row.client_id,credentialVersion:row.version,priorVersion:row.prior_version,state:row.state,metadataDigest:row.metadata_digest,sequence:row.sequence};const proof=await this.env.RECOVERY_INVENTORY_AUTHORITY.verifyClientOutcome(request),now=Date.now();
    if(!proof||Object.keys(request).some(k=>proof[k]!==request[k])||typeof proof.applied!=='boolean'||proof.writerDrained!==true||proof.outcomeVerified!==true||proof.heldUntilRelease!==true||!Number.isSafeInteger(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt-now>30000)throw Error('Client outcome not verified');
    return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql,current=this.pendingClient(secret,projectId,eventId);if(!current||current.applied!==0||current.claimed!==1||current.sequence!==row.sequence||current.client_id!==row.client_id||current.version!==row.version||current.prior_version!==row.prior_version||current.state!==row.state||current.metadata_digest!==row.metadata_digest||Date.now()>=proof.expiresAt)throw Error('Client event changed during outcome verification');
      sql.exec('UPDATE inventory_client_history SET applied=?,claimed=? WHERE event_id=? AND applied=0 AND claimed=1',proof.applied?1:0,proof.applied?1:0,eventId);if(sql.exec('SELECT changes() n').one().n!==1)throw Error('Client outcome did not commit');return {applied:proof.applied};});
  }
  claimReplay(secret,projectId,kind,actor,proofDigest,expiresAt,operationId){
    authorize(this.env,secret);if(!['assertion','dpop'].includes(kind)||!valid(actor)||typeof proofDigest!=='string'||!digest.test(proofDigest)||!Number.isSafeInteger(expiresAt)||expiresAt<0||!valid(operationId))throw Error('Invalid replay claim');
    return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql,s=this.status(secret,projectId),prior=sql.exec('SELECT * FROM inventory_replay WHERE operation_id=?',operationId).toArray()[0];
      if(prior){if(prior.kind!==kind||prior.actor!==actor||prior.proof_digest!==proofDigest||prior.expires_at!==expiresAt)throw Error('Replay operation conflict');return {claimed:false,alreadyClaimed:true,sequence:prior.sequence};}
      if(s.state!=='open'||s.sequence>=Number.MAX_SAFE_INTEGER)throw Error('Inventory sealed');
      if(!sql.exec('SELECT 1 FROM inventory_bootstrap WHERE singleton=1').toArray().length)throw Error('Inventory bootstrap missing');
      if(sql.exec('SELECT 1 FROM inventory_replay WHERE kind=? AND actor=? AND proof_digest=?',kind,actor,proofDigest).toArray().length)return {claimed:false,alreadyClaimed:false};
      sql.exec('INSERT INTO inventory_replay VALUES (?, ?, ?, ?, ?, ?, 0)',kind,actor,proofDigest,expiresAt,operationId,s.sequence+1);sql.exec('UPDATE inventory_state SET sequence=sequence+1 WHERE singleton=1');return {claimed:true,alreadyClaimed:false,sequence:s.sequence+1};});
  }
  settleReplay(secret,projectId,operationId){
    authorize(this.env,secret);if(!valid(operationId))throw Error('Invalid replay operation');
    return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql,s=this.status(secret,projectId);if(s.state!=='open')throw Error('Inventory sealed');const row=sql.exec('SELECT settled FROM inventory_replay WHERE operation_id=?',operationId).toArray()[0];if(!row)throw Error('Replay operation missing');if(row.settled===0)sql.exec('UPDATE inventory_replay SET settled=1 WHERE operation_id=? AND settled=0',operationId);return true;});
  }
  replayStatus(secret,projectId,operationId){authorize(this.env,secret);if(!valid(operationId))throw Error('Invalid replay operation');this.status(secret,projectId);return this.ctx.storage.sql.exec('SELECT kind,actor,proof_digest,expires_at,sequence,settled FROM inventory_replay WHERE operation_id=?',operationId).toArray()[0]??null;}
  async resolveReplay(secret,projectId,operationId){
    authorize(this.env,secret);if(!valid(operationId))throw Error('Invalid replay operation');const sql=this.ctx.storage.sql,s=this.status(secret,projectId),row=sql.exec('SELECT kind,actor,proof_digest,sequence,settled FROM inventory_replay WHERE operation_id=?',operationId).toArray()[0];
    if(s.state!=='open'||!row||row.settled!==0)throw Error('Replay operation is not ambiguous');
    if(!this.env.RECOVERY_INVENTORY_AUTHORITY||typeof this.env.RECOVERY_INVENTORY_AUTHORITY.verifyReplayOutcome!=='function')throw Error('Replay outcome authority unavailable');
    const request={version:1,nonce:crypto.randomUUID(),projectId,operationId,kind:row.kind,actor:row.actor,proofDigest:row.proof_digest,sequence:row.sequence};const proof=await this.env.RECOVERY_INVENTORY_AUTHORITY.verifyReplayOutcome(request),now=Date.now();
    if(!proof||Object.keys(request).some(k=>proof[k]!==request[k])||proof.writerDrained!==true||proof.responsesDrained!==true||proof.outcomeSettled!==true||proof.heldUntilRelease!==true||!Number.isSafeInteger(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt-now>30000)throw Error('Replay outcome not verified');
    return this.ctx.storage.transactionSync(()=>{const current=this.status(secret,projectId),fresh=sql.exec('SELECT kind,actor,proof_digest,sequence,settled FROM inventory_replay WHERE operation_id=?',operationId).toArray()[0];if(current.state!=='open'||!fresh||fresh.settled!==0||fresh.kind!==row.kind||fresh.actor!==row.actor||fresh.proof_digest!==row.proof_digest||fresh.sequence!==row.sequence||Date.now()>=proof.expiresAt)throw Error('Replay operation changed during verification');
      sql.exec('UPDATE inventory_replay SET settled=1 WHERE operation_id=? AND settled=0',operationId);if(sql.exec('SELECT changes() n').one().n!==1)throw Error('Replay outcome did not commit');return true;});
  }
  async seal(secret,projectId,recoveryId,epoch){
    authorize(this.env,secret);if(!valid(recoveryId)||!valid(epoch)||epoch==='0')throw Error('Invalid inventory recovery');
    const before=this.status(secret,projectId);if(before.state==='sealed'){if(before.recovery_id!==recoveryId||before.epoch!==epoch)throw Error('Inventory seal conflict');return before;}
    const bootstrap=this.ctx.storage.sql.exec('SELECT snapshot_digest,replay_through FROM inventory_bootstrap WHERE singleton=1').toArray()[0];
    if(!bootstrap||typeof bootstrap.snapshot_digest!=='string'||!digest.test(bootstrap.snapshot_digest)||!Number.isSafeInteger(bootstrap.replay_through)||bootstrap.replay_through<0)throw Error('Inventory bootstrap missing');
    if(!this.env.RECOVERY_INVENTORY_AUTHORITY||typeof this.env.RECOVERY_INVENTORY_AUTHORITY.verifySeal!=='function')throw Error('Independent inventory authority unavailable');
    // Keep the staging proof bounded; production needs a paginated digest.
    const sql=this.ctx.storage.sql;if(sql.exec('SELECT 1 FROM inventory_client_history WHERE applied=0 LIMIT 1').toArray().length||sql.exec('SELECT 1 FROM inventory_replay WHERE settled=0 LIMIT 1').toArray().length)throw Error('Inventory operation unresolved');
    const clients=sql.exec('SELECT client_id,version,state,metadata_digest FROM inventory_client ORDER BY client_id LIMIT 257').toArray(),replays=sql.exec('SELECT kind,actor,proof_digest,expires_at,operation_id,sequence FROM inventory_replay ORDER BY kind,sequence LIMIT 257').toArray();
    if(clients.length>256||replays.length>256)throw Error('Inventory snapshot exceeds staging bound');
    const commitment=await snapshotDigest(projectId,before.sequence,clients,replays);
    const request={version:1,nonce:crypto.randomUUID(),projectId,recoveryId,epoch,sequence:before.sequence,snapshotDigest:commitment,bootstrapDigest:bootstrap.snapshot_digest,replayThrough:bootstrap.replay_through};const proof=await this.env.RECOVERY_INVENTORY_AUTHORITY.verifySeal(request),now=Date.now();
    if(!proof||Object.keys(request).some(k=>proof[k]!==request[k])||proof.bootstrapComplete!==true||proof.allWritersIntegrated!==true||proof.writersDrained!==true||proof.heldUntilRelease!==true||!Number.isSafeInteger(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt-now>30000)throw Error('Inventory seal not verified');
    return this.ctx.storage.transactionSync(()=>{const current=this.status(secret,projectId),boot=sql.exec('SELECT snapshot_digest,replay_through FROM inventory_bootstrap WHERE singleton=1').toArray()[0];if(current.state!=='open'||current.sequence!==before.sequence||!boot||boot.snapshot_digest!==bootstrap.snapshot_digest||boot.replay_through!==bootstrap.replay_through||Date.now()>=proof.expiresAt)throw Error('Inventory changed during seal');
      if(sql.exec('SELECT 1 FROM inventory_seals WHERE recovery_id=? OR epoch=?',recoveryId,epoch).toArray().length)throw Error('Inventory recovery epoch reused');
      sql.exec('INSERT INTO inventory_seals VALUES (?, ?, ?, ?)',recoveryId,epoch,before.sequence,proof.snapshotDigest);
      this.ctx.storage.sql.exec("UPDATE inventory_state SET state='sealed',recovery_id=?,epoch=?,snapshot_digest=? WHERE singleton=1 AND state='open' AND sequence=?",recoveryId,epoch,proof.snapshotDigest,before.sequence);
      if(this.ctx.storage.sql.exec('SELECT changes() n').one().n!==1)throw Error('Inventory seal failed');return this.status(secret,projectId);});
  }
  async release(secret,projectId,recoveryId,epoch){
    authorize(this.env,secret);const before=this.status(secret,projectId);
    if(before.state!=='sealed'||before.recovery_id!==recoveryId||before.epoch!==epoch)throw Error('Inventory release mismatch');
    if(!this.env.RECOVERY_INVENTORY_AUTHORITY||typeof this.env.RECOVERY_INVENTORY_AUTHORITY.verifyRelease!=='function')throw Error('Inventory release authority unavailable');
    const request={version:1,nonce:crypto.randomUUID(),projectId,recoveryId,epoch,sequence:before.sequence,snapshotDigest:before.snapshot_digest};const proof=await this.env.RECOVERY_INVENTORY_AUTHORITY.verifyRelease(request),now=Date.now();
    if(!proof||Object.keys(request).some(k=>proof[k]!==request[k])||proof.reopened!==true||!Number.isSafeInteger(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt-now>30000)throw Error('Inventory release not verified');
    return this.ctx.storage.transactionSync(()=>{const current=this.status(secret,projectId);if(current.state!=='sealed'||current.recovery_id!==recoveryId||current.epoch!==epoch||current.sequence!==before.sequence||current.snapshot_digest!==before.snapshot_digest||Date.now()>=proof.expiresAt)throw Error('Inventory changed during release');
      this.ctx.storage.sql.exec("UPDATE inventory_state SET state='open',recovery_id=NULL,epoch=NULL,snapshot_digest=NULL WHERE singleton=1");return true;});
  }
  client(secret,projectId,recoveryId,epoch,clientId){
    authorize(this.env,secret);if(!valid(clientId))throw Error('Invalid inventory client');const s=this.status(secret,projectId);
    if(s.state!=='sealed'||s.recovery_id!==recoveryId||s.epoch!==epoch)throw Error('Inventory seal mismatch');
    if(this.ctx.storage.sql.exec('SELECT 1 FROM inventory_migration WHERE legacy_recovery_id=?',recoveryId).toArray().length)throw Error('Legacy inventory seal requires release');
    const row=this.ctx.storage.sql.exec('SELECT client_id,version,state,metadata_digest FROM inventory_client WHERE client_id=?',clientId).toArray()[0];
    return row?{...row,sequence:s.sequence,snapshotDigest:s.snapshot_digest}:null;
  }
  page(secret,projectId,recoveryId,epoch,kind,cursor=''){
    authorize(this.env,secret);if(!['clients','assertions','dpop'].includes(kind)||typeof cursor!=='string'||cursor.length>256)throw Error('Invalid inventory page');
    const s=this.status(secret,projectId);if(s.state!=='sealed'||s.recovery_id!==recoveryId||s.epoch!==epoch)throw Error('Inventory seal mismatch');
    if(this.ctx.storage.sql.exec('SELECT 1 FROM inventory_migration WHERE legacy_recovery_id=?',recoveryId).toArray().length)throw Error('Legacy inventory seal requires release');
    // Replay pages use an integer sequence cursor. Client history is retained;
    // current client IDs use ASCII ordering for stable bounded pagination.
    if(kind==='clients'){
      if(cursor!==''&&!valid(cursor))throw Error('Invalid inventory cursor');
      const rows=this.ctx.storage.sql.exec('SELECT client_id,version,state,metadata_digest FROM inventory_client WHERE client_id>? ORDER BY client_id LIMIT 64',cursor).toArray();return {sequence:s.sequence,snapshotDigest:s.snapshot_digest,rows,next:rows.length===64?rows.at(-1).client_id:null};
    }
    if(cursor!==''&&!/^[1-9][0-9]{0,15}$/.test(cursor))throw Error('Invalid inventory cursor');
    const after=cursor===''?0:Number(cursor);if(!Number.isSafeInteger(after))throw Error('Invalid inventory cursor');
    const rows=this.ctx.storage.sql.exec('SELECT actor,proof_digest,expires_at,sequence FROM inventory_replay WHERE kind=? AND sequence>? ORDER BY sequence LIMIT 64',kind==='assertions'?'assertion':'dpop',after).toArray();return {sequence:s.sequence,snapshotDigest:s.snapshot_digest,rows,next:rows.length===64?String(rows.at(-1).sequence):null};
  }
}

export default {fetch(){return new Response(null,{status:404});}};
