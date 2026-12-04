// Merges a page from an independently sealed replay inventory. The caller must
// authenticate the inventory and invoke this only under the owner recovery
// fence; this helper does not establish inventory completeness by itself.
const id=/^[A-Za-z0-9_-]{1,128}$/;
const hex=/^[a-f0-9]{64}$/;
const tables={assertions:{name:'mapi_oauth_client_assertion_jtis',actor:'client_id'},dpop:{name:'mapi_dpop_replay',actor:'jkt'}};
function valid(value){return typeof value==='string'&&id.test(value)}
function validateSchema(sql,kind){
  const {name,actor}=tables[kind],columns=sql.exec(`PRAGMA table_info(${name})`).toArray(),expected=[['project_id','TEXT',1,1],[actor,'TEXT',1,2],['jti_hash','BLOB',1,3],['expires_at','INTEGER',1,0]];
  if(columns.length!==expected.length||columns.some((c,i)=>c.name!==expected[i][0]||c.type.toUpperCase()!==expected[i][1]||c.notnull!==expected[i][2]||c.pk!==expected[i][3]))throw Error('Replay schema mismatch');
  if(sql.exec("SELECT 1 FROM sqlite_schema WHERE type='trigger' AND tbl_name IN (?, 'mapi_recovery_replay_stage') LIMIT 1",name).toArray().length)throw Error('Replay trigger denied');
}
export function mergeRecoveryReplayPage(storage,projectId,recoveryId,epoch,kind,expectedCursor,page,assertFence){
  if(!valid(projectId)||!valid(recoveryId)||!valid(epoch)||!tables[kind]||typeof assertFence!=='function'||typeof expectedCursor!=='string'||(expectedCursor!==''&&!/^[1-9][0-9]{0,15}$/.test(expectedCursor))||
    !page||typeof page.snapshotDigest!=='string'||!hex.test(page.snapshotDigest)||!Number.isSafeInteger(page.sequence)||page.sequence<0||!Array.isArray(page.rows)||page.rows.length>64)throw Error('Invalid replay page');
  let previous=expectedCursor===''?0:Number(expectedCursor);if(!Number.isSafeInteger(previous))throw Error('Invalid replay cursor');
  for(const row of page.rows){if(!row||!valid(row.actor)||typeof row.proof_digest!=='string'||!hex.test(row.proof_digest)||!Number.isSafeInteger(row.expires_at)||row.expires_at<0||!Number.isSafeInteger(row.sequence)||row.sequence<=previous||row.sequence>page.sequence)throw Error('Invalid replay record');previous=row.sequence;}
  const next=page.rows.length===64?String(previous):null;if(page.next!==next)throw Error('Invalid replay continuation');
  return storage.transactionSync(()=>{
    assertFence();const sql=storage.sql;validateSchema(sql,kind);
    sql.exec(`CREATE TABLE IF NOT EXISTS mapi_recovery_replay_stage (project_id TEXT NOT NULL,recovery_id TEXT NOT NULL,epoch TEXT NOT NULL,kind TEXT NOT NULL,snapshot_digest TEXT NOT NULL,sequence INTEGER NOT NULL,cursor TEXT NOT NULL,done INTEGER NOT NULL CHECK(done IN (0,1)),PRIMARY KEY(project_id,recovery_id,kind))`);
    const columns=sql.exec('PRAGMA table_info(mapi_recovery_replay_stage)').toArray(),expected=[['project_id','TEXT',1],['recovery_id','TEXT',2],['epoch','TEXT',0],['kind','TEXT',3],['snapshot_digest','TEXT',0],['sequence','INTEGER',0],['cursor','TEXT',0],['done','INTEGER',0]];
    if(columns.length!==expected.length||columns.some((c,i)=>c.name!==expected[i][0]||c.type.toUpperCase()!==expected[i][1]||c.notnull!==1||c.pk!==expected[i][2]))throw Error('Replay checkpoint schema mismatch');
    const state=sql.exec('SELECT * FROM mapi_recovery_replay_stage WHERE project_id=? AND recovery_id=? AND kind=?',projectId,recoveryId,kind).toArray()[0];
    if(state&&(state.epoch!==epoch||state.snapshot_digest!==page.snapshotDigest||state.sequence!==page.sequence||state.done!==0||state.cursor!==expectedCursor))throw Error('Replay checkpoint mismatch');
    if(!state&&expectedCursor!=='')throw Error('Replay checkpoint missing');
    const {name,actor}=tables[kind];
    for(const row of page.rows){const bytes=Uint8Array.from(row.proof_digest.match(/../g),v=>parseInt(v,16));sql.exec(`INSERT INTO ${name} (project_id,${actor},jti_hash,expires_at) VALUES (?, ?, ?, ?) ON CONFLICT(project_id,${actor},jti_hash) DO UPDATE SET expires_at=MAX(expires_at,excluded.expires_at)`,projectId,row.actor,bytes,row.expires_at);}
    const cursor=next??(page.rows.length?String(previous):expectedCursor),done=next===null?1:0;
    if(state)sql.exec('UPDATE mapi_recovery_replay_stage SET cursor=?,done=? WHERE project_id=? AND recovery_id=? AND kind=?',cursor,done,projectId,recoveryId,kind);
    else sql.exec('INSERT INTO mapi_recovery_replay_stage VALUES (?, ?, ?, ?, ?, ?, ?, ?)',projectId,recoveryId,epoch,kind,page.snapshotDigest,page.sequence,cursor,done);
    return {done:!!done,cursor,count:page.rows.length,snapshotDigest:page.snapshotDigest};
  });
}
