// Test-only FAPI adapter. The outbox triggers participate in the same SQLite
// transaction as verified replay inserts. The caller must withhold the entire
// response until flush completes and independently drain all in-flight writes
// and response release before recovery can seal the inventory.
const id=/^[A-Za-z0-9_-]{1,128}$/;
const assertionTrigger=`CREATE TRIGGER mapi_fapi_assertion_outbox AFTER INSERT ON mapi_oauth_client_assertion_jtis BEGIN
        SELECT CASE WHEN NEW.project_id<>(SELECT project_id FROM mapi_fapi_replay_guard WHERE singleton=1) THEN RAISE(ABORT,'FAPI project mismatch') END;
        INSERT INTO mapi_fapi_replay_outbox(project_id,kind,actor,proof_digest,expires_at) VALUES(NEW.project_id,'assertion',NEW.client_id,lower(hex(NEW.jti_hash)),NEW.expires_at);
      END`;
const dpopTrigger=`CREATE TRIGGER mapi_fapi_dpop_outbox AFTER INSERT ON mapi_dpop_replay BEGIN
        SELECT CASE WHEN NEW.project_id<>(SELECT project_id FROM mapi_fapi_replay_guard WHERE singleton=1) THEN RAISE(ABORT,'FAPI project mismatch') END;
        INSERT INTO mapi_fapi_replay_outbox(project_id,kind,actor,proof_digest,expires_at) VALUES(NEW.project_id,'dpop',NEW.jkt,lower(hex(NEW.jti_hash)),NEW.expires_at);
      END`;
function authorize(env,projectId){if(env.MAPI_LOCAL_TEST!=='1'||env.MAPI_FAPI_REPLAY_STAGING_ENABLED!=='1'||typeof projectId!=='string'||!id.test(projectId)||!env.RECOVERY_CREDENTIAL_INVENTORY||!env.MAPI_INVENTORY_CONTROL_TOKEN)throw Error('FAPI replay journaling unavailable');}
function schema(sql,table,expected){const columns=sql.exec(`PRAGMA table_info(${table})`).toArray();if(columns.length!==expected.length||columns.some((c,i)=>c.name!==expected[i][0]||c.type.toUpperCase()!==expected[i][1]||c.notnull!==expected[i][2]||c.pk!==expected[i][3]))throw Error('FAPI replay schema changed');}
function sourceSchemas(sql){for(const [table,actor] of [['mapi_oauth_client_assertion_jtis','client_id'],['mapi_dpop_replay','jkt']])schema(sql,table,[['project_id','TEXT',1,1],[actor,'TEXT',1,2],['jti_hash','BLOB',1,3],['expires_at','INTEGER',1,0]]);}
async function operationId(projectId,row){const data=JSON.stringify([1,projectId,row.kind,row.actor,row.proof_digest]);const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data)));return 'fapi_'+Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');}
export function installFapiReplayOutbox(storage,env,projectId){
  authorize(env,projectId);return storage.transactionSync(()=>{const sql=storage.sql;
    sourceSchemas(sql);
    sql.exec(`CREATE TABLE mapi_fapi_replay_guard (singleton INTEGER PRIMARY KEY CHECK(singleton=1),project_id TEXT NOT NULL);
      CREATE TABLE mapi_fapi_replay_outbox (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id TEXT NOT NULL,kind TEXT NOT NULL,actor TEXT NOT NULL,proof_digest TEXT NOT NULL,expires_at INTEGER NOT NULL);
      ${assertionTrigger};${dpopTrigger};`);
    sql.exec('INSERT INTO mapi_fapi_replay_guard VALUES (1,?)',projectId);
    const guard=sql.exec('SELECT project_id FROM mapi_fapi_replay_guard WHERE singleton=1').one();if(guard.project_id!==projectId)throw Error('FAPI replay guard mismatch');return true;});
}
export function fapiReplayOutboxPending(storage,env,projectId){authorize(env,projectId);const sql=storage.sql;const guard=sql.exec('SELECT project_id FROM mapi_fapi_replay_guard WHERE singleton=1').toArray()[0];if(!guard||guard.project_id!==projectId)throw Error('FAPI replay guard unavailable');
  sourceSchemas(sql);schema(sql,'mapi_fapi_replay_guard',[['singleton','INTEGER',0,1],['project_id','TEXT',1,0]]);schema(sql,'mapi_fapi_replay_outbox',[['id','INTEGER',0,1],['project_id','TEXT',1,0],['kind','TEXT',1,0],['actor','TEXT',1,0],['proof_digest','TEXT',1,0],['expires_at','INTEGER',1,0]]);
  const triggers=sql.exec("SELECT name,sql FROM sqlite_schema WHERE type='trigger' AND tbl_name IN ('mapi_oauth_client_assertion_jtis','mapi_dpop_replay','mapi_fapi_replay_guard','mapi_fapi_replay_outbox') ORDER BY name").toArray();
  if(triggers.length!==2||triggers[0].name!=='mapi_fapi_assertion_outbox'||triggers[0].sql!==assertionTrigger||triggers[1].name!=='mapi_fapi_dpop_outbox'||triggers[1].sql!==dpopTrigger)throw Error('FAPI replay triggers changed');
  return !!sql.exec('SELECT 1 FROM mapi_fapi_replay_outbox LIMIT 1').toArray().length;}
export async function flushFapiReplayOutbox(storage,env,projectId){
  authorize(env,projectId);const sql=storage.sql,rows=sql.exec('SELECT id,project_id,kind,actor,proof_digest,expires_at FROM mapi_fapi_replay_outbox ORDER BY id LIMIT 65').toArray();if(rows.length>64)throw Error('FAPI replay outbox overflow');
  const source=env.RECOVERY_CREDENTIAL_INVENTORY.getByName(projectId),token=env.MAPI_INVENTORY_CONTROL_TOKEN;
  for(const row of rows){if(row.project_id!==projectId||!['assertion','dpop'].includes(row.kind)||typeof row.actor!=='string'||!id.test(row.actor)||typeof row.proof_digest!=='string'||!/^[a-f0-9]{64}$/.test(row.proof_digest)||!Number.isSafeInteger(row.expires_at)||row.expires_at<0||!Number.isSafeInteger(row.id)||row.id<1)throw Error('Invalid FAPI replay outbox');
    const operation=await operationId(projectId,row),claim=await source.claimReplay(token,projectId,row.kind,row.actor,row.proof_digest,row.expires_at,operation);if(!claim?.claimed)throw Error('FAPI replay journal claim ambiguous');
    await source.settleReplay(token,projectId,operation);
    storage.transactionSync(()=>{const current=sql.exec('SELECT project_id,kind,actor,proof_digest,expires_at FROM mapi_fapi_replay_outbox WHERE id=?',row.id).toArray()[0];if(!current||['project_id','kind','actor','proof_digest','expires_at'].some(k=>current[k]!==row[k]))throw Error('FAPI replay outbox changed');sql.exec('DELETE FROM mapi_fapi_replay_outbox WHERE id=?',row.id);if(sql.exec('SELECT changes() n').one().n!==1)throw Error('FAPI replay outbox deletion failed');});
  }
  if(fapiReplayOutboxPending(storage,env,projectId))throw Error('FAPI replay outbox changed while draining');return rows.length;
}

// Explicit staging recovery; never replays or returns the withheld response.
// The independent authority must verify every affected effect and hold writer
// and response drains until the caller is allowed to resume.
export async function resolveFapiReplayOutbox(storage,env,projectId){
  authorize(env,projectId);if(env.MAPI_FAPI_REPLAY_RESOLUTION_ENABLED!=='1'||!env.FAPI_OUTBOX_RESOLUTION_AUTHORITY||typeof env.FAPI_OUTBOX_RESOLUTION_AUTHORITY.verify!=='function')throw Error('FAPI outbox resolution unavailable');
  const sql=storage.sql,rows=sql.exec('SELECT id,project_id,kind,actor,proof_digest,expires_at FROM mapi_fapi_replay_outbox ORDER BY id LIMIT 4').toArray();if(!rows.length)return {done:true,count:0};
  for(const row of rows)if(row.project_id!==projectId||!['assertion','dpop'].includes(row.kind)||typeof row.actor!=='string'||!id.test(row.actor)||typeof row.proof_digest!=='string'||!/^[a-f0-9]{64}$/.test(row.proof_digest)||!Number.isSafeInteger(row.expires_at)||row.expires_at<0||!Number.isSafeInteger(row.id)||row.id<1)throw Error('Invalid FAPI replay outbox');
  const canonical=JSON.stringify(rows.map(r=>[r.id,r.project_id,r.kind,r.actor,r.proof_digest,r.expires_at])),digestBytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical))),pageDigest=Array.from(digestBytes,b=>b.toString(16).padStart(2,'0')).join('');
  const request={version:1,nonce:crypto.randomUUID(),projectId,pageDigest,count:rows.length},proof=await env.FAPI_OUTBOX_RESOLUTION_AUTHORITY.verify(request),now=Date.now();
  if(!proof||Object.keys(request).some(k=>proof[k]!==request[k])||proof.writersDrained!==true||proof.responsesDrained!==true||proof.effectsAccountedFor!==true||proof.heldUntilRelease!==true||proof.resumeAuthorized!==true||!Number.isSafeInteger(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt-now>30000)throw Error('FAPI outbox resolution not verified');
  const source=env.RECOVERY_CREDENTIAL_INVENTORY.getByName(projectId),token=env.MAPI_INVENTORY_CONTROL_TOKEN;
  for(const row of rows){const operation=await operationId(projectId,row);let state=await source.replayStatus(token,projectId,operation);
    if(!state){const claim=await source.claimReplay(token,projectId,row.kind,row.actor,row.proof_digest,row.expires_at,operation);if(!claim?.claimed)throw Error('FAPI outbox claim changed');state=await source.replayStatus(token,projectId,operation);}
    if(!state||state.kind!==row.kind||state.actor!==row.actor||state.proof_digest!==row.proof_digest||state.expires_at!==row.expires_at||![0,1].includes(state.settled))throw Error('FAPI outbox journal mismatch');
    if(state.settled===0)await source.resolveReplay(token,projectId,operation);
    storage.transactionSync(()=>{const current=sql.exec('SELECT project_id,kind,actor,proof_digest,expires_at FROM mapi_fapi_replay_outbox WHERE id=?',row.id).toArray()[0];if(Date.now()>=proof.expiresAt||!current||['project_id','kind','actor','proof_digest','expires_at'].some(k=>current[k]!==row[k]))throw Error('FAPI outbox changed during resolution');sql.exec('DELETE FROM mapi_fapi_replay_outbox WHERE id=?',row.id);if(sql.exec('SELECT changes() n').one().n!==1)throw Error('FAPI outbox resolution did not commit');});
  }
  return {done:!fapiReplayOutboxPending(storage,env,projectId),count:rows.length};
}

// Every staging consumer must use this wrapper around the synchronous FAPI
// reactor. A pending or ambiguous outbox blocks subsequent responses.
export async function executeStagingFapiRequest(storage,env,projectId,invoke){
  if(typeof invoke!=='function'||fapiReplayOutboxPending(storage,env,projectId))throw Error('FAPI replay outbox requires reconciliation');
  const result=invoke();
  if(result&&typeof result.then==='function')throw Error('FAPI reactor must be synchronous');
  await flushFapiReplayOutbox(storage,env,projectId);
  return result;
}
