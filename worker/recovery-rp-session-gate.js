import { DurableObject } from 'cloudflare:workers';
const id=/^[A-Za-z0-9_-]{1,128}$/;
const bytes=new TextEncoder();
function authorize(env,secret) {
  const key=env.MAPI_RP_SESSION_CONTROL_TOKEN;
  if(env.MAPI_LOCAL_TEST!=='1'||env.MAPI_RP_RECOVERY_TESTING!=='1'||typeof key!=='string'||!key||typeof secret!=='string'||secret.length!==key.length) throw Error('RP recovery gate disabled');
  let diff=0;for(let i=0;i<key.length;i++)diff|=key.charCodeAt(i)^secret.charCodeAt(i);if(diff)throw Error('RP recovery gate denied');
}
function valid(value){return typeof value==='string'&&id.test(value)}
async function hash(value){const v=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes.encode(value)));return Array.from(v,b=>b.toString(16).padStart(2,'0')).join('')}
function ticket(){const data=crypto.getRandomValues(new Uint8Array(32));return btoa(String.fromCharCode(...data)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')}

// A synthetic reference adapter for an independent RP. It cannot protect an
// application unless every RP session and upstream login uses these methods,
// and its external authorities actually validate tokens and release state.
// The production gate remains disabled pending real RP integration and review.
export class RecoveryRPSessionGate extends DurableObject {
  constructor(ctx,env){
    super(ctx,env);
    ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS rp_state (singleton INTEGER PRIMARY KEY CHECK(singleton=1), project_id TEXT NOT NULL, epoch TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('active','draining','frozen')), recovery_id TEXT, next_epoch TEXT);
      CREATE TABLE IF NOT EXISTS rp_session (ticket_hash TEXT PRIMARY KEY, epoch TEXT NOT NULL, expires_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS rp_operation (operation_hash TEXT PRIMARY KEY, session_hash TEXT NOT NULL, epoch TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('running','completed')));
      CREATE TABLE IF NOT EXISTS rp_epoch_history (epoch TEXT PRIMARY KEY, recovery_id TEXT NOT NULL UNIQUE);
      CREATE TABLE IF NOT EXISTS rp_bootstrap_hold (singleton INTEGER PRIMARY KEY CHECK(singleton=1),project_id TEXT NOT NULL,recovery_id TEXT NOT NULL,epoch TEXT NOT NULL,rp_id TEXT NOT NULL,evidence_digest TEXT NOT NULL,context_digest TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS rp_bootstrap_release (recovery_id TEXT PRIMARY KEY,project_id TEXT NOT NULL,epoch TEXT NOT NULL,rp_id TEXT NOT NULL,context_digest TEXT NOT NULL,released_at INTEGER NOT NULL);`);
    if(!ctx.storage.sql.exec('PRAGMA table_info(rp_bootstrap_hold)').toArray().some(c=>c.name==='context_digest'))throw Error('RP bootstrap hold requires explicit migration');
  }
  initialize(secret,projectId,epoch){
    authorize(this.env,secret);if(!valid(projectId)||!valid(epoch))throw Error('Invalid RP identity');
    return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql;sql.exec("INSERT OR IGNORE INTO rp_state VALUES (1, ?, ?, 'active', NULL, NULL)",projectId,epoch);const created=sql.exec('SELECT changes() AS n').one().n;if(created)sql.exec("INSERT INTO rp_epoch_history VALUES (?, 'initial')",epoch);const s=sql.exec('SELECT * FROM rp_state WHERE singleton=1').one();if(s.project_id!==projectId||s.epoch!==epoch||s.state!=='active'||s.recovery_id!==null||s.next_epoch!==null||!sql.exec('SELECT 1 FROM rp_epoch_history WHERE epoch=?',epoch).toArray().length)throw Error('RP state conflict');return true;});
  }
  async open(secret,projectId,token){
    authorize(this.env,secret);if(!valid(projectId)||typeof token!=='string'||token.length<1||token.length>16384)throw Error('Invalid RP admission');
    const sql=this.ctx.storage.sql, s=sql.exec('SELECT * FROM rp_state WHERE singleton=1').toArray()[0];
    if(!s||s.project_id!==projectId||s.state!=='active')throw Error('RP recovery barrier active');
    if(!this.env.RP_TOKEN_AUTHORITY||typeof this.env.RP_TOKEN_AUTHORITY.verify!=='function')throw Error('RP token authority unavailable');
    const nonce=crypto.randomUUID(), request={version:1,nonce,projectId,epoch:s.epoch,token};
    const proof=await this.env.RP_TOKEN_AUTHORITY.verify(request),now=Date.now();
    if(!proof||proof.nonce!==nonce||proof.projectId!==projectId||proof.epoch!==s.epoch||proof.valid!==true||!Number.isSafeInteger(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt-now>15*60*1000)throw Error('RP token rejected');
    const value=ticket(),digest=await hash(value);
    this.ctx.storage.transactionSync(()=>{const current=sql.exec('SELECT * FROM rp_state WHERE singleton=1').one();if(current.project_id!==projectId||current.state!=='active'||current.epoch!==s.epoch||Date.now()>=proof.expiresAt)throw Error('RP recovery barrier changed');sql.exec('INSERT INTO rp_session VALUES (?, ?, ?)',digest,s.epoch,proof.expiresAt);});
    return value;
  }
  async check(secret,projectId,value){
    authorize(this.env,secret);if(!valid(projectId)||typeof value!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(value))return false;
    const sql=this.ctx.storage.sql, before=sql.exec('SELECT * FROM rp_state WHERE singleton=1').toArray()[0];
    if(!before||before.project_id!==projectId||before.state!=='active'||!this.env.RP_TOKEN_AUTHORITY||typeof this.env.RP_TOKEN_AUTHORITY.verifyEpoch!=='function')return false;
    const nonce=crypto.randomUUID();let proof;
    try { proof=await this.env.RP_TOKEN_AUTHORITY.verifyEpoch({version:1,nonce,projectId,epoch:before.epoch}); } catch { return false; }
    const now=Date.now();if(!proof||proof.version!==1||proof.nonce!==nonce||proof.projectId!==projectId||proof.epoch!==before.epoch||proof.active!==true||!Number.isSafeInteger(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt-now>30000)return false;
    const digest=await hash(value);
    return this.ctx.storage.transactionSync(()=>{const s=sql.exec('SELECT * FROM rp_state WHERE singleton=1').toArray()[0];return !!s&&s.project_id===projectId&&s.state==='active'&&s.epoch===before.epoch&&Date.now()<proof.expiresAt&&!!sql.exec('SELECT 1 FROM rp_session WHERE ticket_hash=? AND epoch=? AND expires_at>?',digest,s.epoch,Date.now()).toArray().length;});
  }
  // The RP must persist its operation key before admission and call finish only
  // after every downstream effect is settled. Running operations do not expire.
  async startOperation(secret,projectId,value,operationKey){
    authorize(this.env,secret);
    if(!valid(projectId)||typeof value!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(value)||typeof operationKey!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(operationKey))throw Error('Invalid RP operation');
    if(!await this.check(secret,projectId,value))throw Error('RP session rejected');
    const [sessionHash,operationHash]=await Promise.all([hash(value),hash(operationKey)]),sql=this.ctx.storage.sql;
    return this.ctx.storage.transactionSync(()=>{
      const s=sql.exec('SELECT * FROM rp_state WHERE singleton=1').toArray()[0];
      if(!s||s.project_id!==projectId||s.state!=='active'||!sql.exec('SELECT 1 FROM rp_session WHERE ticket_hash=? AND epoch=? AND expires_at>?',sessionHash,s.epoch,Date.now()).toArray().length)throw Error('RP recovery barrier changed');
      const previous=sql.exec('SELECT session_hash,epoch,state FROM rp_operation WHERE operation_hash=?',operationHash).toArray()[0];
      if(previous){if(previous.session_hash!==sessionHash||previous.epoch!==s.epoch||previous.state!=='running')throw Error('RP operation key conflict');return true;}
      sql.exec("INSERT INTO rp_operation VALUES (?, ?, ?, 'running')",operationHash,sessionHash,s.epoch);return true;
    });
  }
  async finishOperation(secret,projectId,operationKey){
    authorize(this.env,secret);if(!valid(projectId)||typeof operationKey!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(operationKey))throw Error('Invalid RP operation');
    const operationHash=await hash(operationKey);
    return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql,s=sql.exec('SELECT project_id FROM rp_state WHERE singleton=1').toArray()[0];if(!s||s.project_id!==projectId)throw Error('RP project mismatch');
      const op=sql.exec('SELECT state FROM rp_operation WHERE operation_hash=?',operationHash).toArray()[0];if(!op)throw Error('Unknown RP operation');
      if(op.state==='running')sql.exec("UPDATE rp_operation SET state='completed' WHERE operation_hash=? AND state='running'",operationHash);return true;});
  }
  begin(secret,projectId,recoveryId,nextEpoch){
    authorize(this.env,secret);if(!valid(projectId)||!valid(recoveryId)||!valid(nextEpoch)||nextEpoch==='0')throw Error('Invalid RP recovery');
    return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql,s=sql.exec('SELECT * FROM rp_state WHERE singleton=1').toArray()[0];if(!s||s.project_id!==projectId)throw Error('RP project mismatch');if(s.state!=='active'){if(s.recovery_id!==recoveryId||s.next_epoch!==nextEpoch)throw Error('Conflicting RP recovery');return s.state;}if(s.epoch===nextEpoch||sql.exec('SELECT 1 FROM rp_epoch_history WHERE epoch=? OR recovery_id=?',nextEpoch,recoveryId).toArray().length)throw Error('RP epoch is not fresh');sql.exec('INSERT INTO rp_epoch_history VALUES (?,?)',nextEpoch,recoveryId);sql.exec("UPDATE rp_state SET state='draining', recovery_id=?, next_epoch=? WHERE singleton=1",recoveryId,nextEpoch);return 'draining';});
  }
  advance(secret,projectId,recoveryId,nextEpoch){
    authorize(this.env,secret);
    return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql,s=sql.exec('SELECT * FROM rp_state WHERE singleton=1').toArray()[0];if(!s||s.project_id!==projectId||s.recovery_id!==recoveryId||s.next_epoch!==nextEpoch||!['draining','frozen'].includes(s.state))throw Error('RP recovery mismatch');if(s.state==='frozen')return {done:true,count:0};sql.exec('DELETE FROM rp_session WHERE ticket_hash IN (SELECT ticket_hash FROM rp_session ORDER BY ticket_hash LIMIT 64)');const count=sql.exec('SELECT changes() AS n').one().n;const remaining=sql.exec('SELECT 1 FROM rp_session LIMIT 1').toArray().length, running=sql.exec("SELECT 1 FROM rp_operation WHERE state='running' LIMIT 1").toArray().length;if(!remaining&&!running)sql.exec("UPDATE rp_state SET state='frozen', epoch=next_epoch WHERE singleton=1");return {done:!remaining&&!running,count};});
  }
  async barrierEvidence(secret,projectId,recoveryId,epoch){
    authorize(this.env,secret);const sql=this.ctx.storage.sql;
    const check=()=>{const s=sql.exec('SELECT * FROM rp_state WHERE singleton=1').toArray()[0];return !!s&&s.project_id===projectId&&s.recovery_id===recoveryId&&s.epoch===epoch&&s.next_epoch===epoch&&s.state==='frozen'&&!sql.exec('SELECT 1 FROM rp_session LIMIT 1').toArray().length&&!sql.exec("SELECT 1 FROM rp_operation WHERE state='running' LIMIT 1").toArray().length};
    if(!check()||!this.env.RP_TOKEN_AUTHORITY||typeof this.env.RP_TOKEN_AUTHORITY.verifyBarrier!=='function')throw Error('RP barrier not ready');
    const nonce=crypto.randomUUID(),proof=await this.env.RP_TOKEN_AUTHORITY.verifyBarrier({version:1,nonce,projectId,recoveryId,epoch});
    const now=Date.now();if(!proof||proof.version!==1||proof.nonce!==nonce||proof.projectId!==projectId||proof.recoveryId!==recoveryId||proof.epoch!==epoch||proof.oldCredentialsDenied!==true||proof.currentEpochEnforced!==true||!Number.isSafeInteger(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt-now>30000||!check())throw Error('RP token barrier not verified');
    return {oldCredentialsDenied:true,downstreamSessionsInvalidated:true,currentEpochEnforced:true};
  }
  // A bootstrap hold blocks normal release until its independent release is audited.
  async bootstrapBarrier(secret,request){
    authorize(this.env,secret);const keys=['version','nonce','projectId','snapshotDigest','clients','replayThrough','holdId','clientEvidence','custodyEvidence','replayEvidence','rpEvidence','rpId'];
    if(this.env.MAPI_RP_BOOTSTRAP_STAGING_ENABLED!=='1'||!request||typeof request!=='object'||Array.isArray(request)||Object.keys(request).length!==keys.length||keys.some(k=>!Object.hasOwn(request,k))||request.version!==1||!valid(request.nonce)||!valid(request.projectId)||!valid(request.holdId)||!valid(request.rpId)||![request.snapshotDigest,request.clientEvidence,request.custodyEvidence,request.replayEvidence,request.rpEvidence].every(v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v))||!Number.isSafeInteger(request.clients)||request.clients<0||request.clients>256||!Number.isSafeInteger(request.replayThrough)||request.replayThrough<0)throw Error('RP bootstrap unavailable');
    const contextDigest=await hash(JSON.stringify(['mapi.recovery.rp-bootstrap',1,...keys.filter(k=>k!=='version'&&k!=='nonce').map(k=>request[k])]));
    const sql=this.ctx.storage.sql,s=this.ctx.storage.transactionSync(()=>{const row=sql.exec('SELECT * FROM rp_state WHERE singleton=1').toArray()[0];if(!row||row.project_id!==request.projectId||row.recovery_id!==request.holdId||row.state!=='frozen'||row.epoch!==row.next_epoch||sql.exec('SELECT 1 FROM rp_session LIMIT 1').toArray().length||sql.exec("SELECT 1 FROM rp_operation WHERE state='running' LIMIT 1").toArray().length)throw Error('RP bootstrap barrier not ready');
      if(sql.exec('SELECT 1 FROM rp_bootstrap_release WHERE recovery_id=?',request.holdId).toArray().length)throw Error('RP bootstrap hold already released');
      const prior=sql.exec('SELECT * FROM rp_bootstrap_hold WHERE singleton=1').toArray()[0];if(prior){if(prior.project_id!==request.projectId||prior.recovery_id!==request.holdId||prior.epoch!==row.epoch||prior.rp_id!==request.rpId||prior.evidence_digest!==request.rpEvidence||prior.context_digest!==contextDigest)throw Error('RP bootstrap hold conflict');}else sql.exec('INSERT INTO rp_bootstrap_hold VALUES (1,?,?,?,?,?,?)',request.projectId,request.holdId,row.epoch,request.rpId,request.rpEvidence,contextDigest);return row;});
    const authority=this.env.RP_BOOTSTRAP_COVERAGE_AUTHORITY;if(!authority||typeof authority.verify!=='function')throw Error('RP bootstrap coverage unavailable');
    const scope={...request,epoch:s.epoch},proof=await authority.verify(scope),now=Date.now();
    if(!proof||Object.keys(scope).some(k=>proof[k]!==scope[k])||proof.inventoryMember!==true||proof.allPathsIntegrated!==true||proof.heldUntilRelease!==true||!Number.isSafeInteger(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt-now>30000)throw Error('RP bootstrap coverage unverified');
    await this.barrierEvidence(secret,request.projectId,request.holdId,s.epoch);const current=sql.exec('SELECT * FROM rp_bootstrap_hold WHERE singleton=1').toArray()[0];if(!current||current.epoch!==s.epoch||current.evidence_digest!==request.rpEvidence||current.context_digest!==contextDigest||Date.now()>=proof.expiresAt)throw Error('RP bootstrap barrier changed');
    return {...scope,controlsInstalled:true,heldUntilRelease:true,expiresAt:Math.min(proof.expiresAt,Date.now()+10000)};
  }
  async releaseBootstrapHold(secret,projectId,holdId,epoch,rpId,contextDigest){
    authorize(this.env,secret);
    if(this.env.MAPI_RP_BOOTSTRAP_STAGING_ENABLED!=='1'||![projectId,holdId,epoch,rpId].every(valid)||typeof contextDigest!=='string'||!/^[a-f0-9]{64}$/.test(contextDigest))throw Error('Invalid bootstrap release');
    const sql=this.ctx.storage.sql;
    const previous=sql.exec('SELECT * FROM rp_bootstrap_release WHERE recovery_id=?',holdId).toArray()[0];
    if(previous){if(previous.project_id!==projectId||previous.epoch!==epoch||previous.rp_id!==rpId||previous.context_digest!==contextDigest)throw Error('Bootstrap release conflict');return {released:true,alreadyReleased:true};}
    const hold=sql.exec('SELECT * FROM rp_bootstrap_hold WHERE singleton=1').toArray()[0];
    if(!hold||hold.project_id!==projectId||hold.recovery_id!==holdId||hold.epoch!==epoch||hold.rp_id!==rpId||hold.context_digest!==contextDigest)throw Error('Bootstrap hold mismatch');
    const authority=this.env.RP_BOOTSTRAP_RELEASE_AUTHORITY;
    if(!authority||typeof authority.verifyRelease!=='function')throw Error('Bootstrap release authority unavailable');
    const request={version:1,nonce:crypto.randomUUID(),projectId,holdId,epoch,rpId,contextDigest};
    const proof=await authority.verifyRelease(request),now=Date.now();
    if(!proof||Object.keys(request).some(k=>proof[k]!==request[k])||proof.bootstrapComplete!==true||proof.projectActive!==true||proof.noRecovery!==true||proof.exclusiveReleaseHeld!==true||!Number.isSafeInteger(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt-now>30000)throw Error('Bootstrap release unverified');
    return this.ctx.storage.transactionSync(()=>{
      const current=sql.exec('SELECT * FROM rp_bootstrap_hold WHERE singleton=1').toArray()[0];
      const state=sql.exec('SELECT * FROM rp_state WHERE singleton=1').toArray()[0];
      if(!current||current.project_id!==projectId||current.recovery_id!==holdId||current.epoch!==epoch||current.rp_id!==rpId||current.context_digest!==contextDigest||!state||state.project_id!==projectId||state.recovery_id!==holdId||state.epoch!==epoch||state.next_epoch!==epoch||state.state!=='frozen'||Date.now()>=proof.expiresAt)throw Error('Bootstrap release changed');
      sql.exec('INSERT INTO rp_bootstrap_release VALUES (?,?,?,?,?,?)',holdId,projectId,epoch,rpId,contextDigest,Date.now());
      sql.exec('DELETE FROM rp_bootstrap_hold WHERE singleton=1');
      return {released:true,alreadyReleased:false};
    });
  }
  async release(secret,projectId,recoveryId,epoch){
    authorize(this.env,secret);if(!this.env.RP_RELEASE_AUTHORITY||typeof this.env.RP_RELEASE_AUTHORITY.verifyRelease!=='function')throw Error('RP release authority unavailable');
    const nonce=crypto.randomUUID(),proof=await this.env.RP_RELEASE_AUTHORITY.verifyRelease({version:1,nonce,projectId,recoveryId,epoch});
    const now=Date.now();if(!proof||proof.version!==1||proof.nonce!==nonce||proof.projectId!==projectId||proof.recoveryId!==recoveryId||proof.epoch!==epoch||proof.reopened!==true||!Number.isSafeInteger(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt-now>30000)throw Error('RP release denied');
    return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql,s=sql.exec('SELECT * FROM rp_state WHERE singleton=1').toArray()[0];if(!s||s.project_id!==projectId||s.recovery_id!==recoveryId||s.epoch!==epoch||s.next_epoch!==epoch||s.state!=='frozen'||Date.now()>=proof.expiresAt||sql.exec('SELECT 1 FROM rp_bootstrap_hold LIMIT 1').toArray().length||sql.exec('SELECT 1 FROM rp_session LIMIT 1').toArray().length||sql.exec("SELECT 1 FROM rp_operation WHERE state='running' LIMIT 1").toArray().length)throw Error('RP recovery mismatch');sql.exec("UPDATE rp_state SET state='active', recovery_id=NULL, next_epoch=NULL WHERE singleton=1");return true;});
  }
}
