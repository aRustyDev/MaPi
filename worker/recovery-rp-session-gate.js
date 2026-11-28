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
      CREATE TABLE IF NOT EXISTS rp_epoch_history (epoch TEXT PRIMARY KEY, recovery_id TEXT NOT NULL UNIQUE);`);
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
    if(!proof||proof.nonce!==nonce||proof.projectId!==projectId||proof.epoch!==before.epoch||proof.active!==true)return false;
    const digest=await hash(value);
    return this.ctx.storage.transactionSync(()=>{const s=sql.exec('SELECT * FROM rp_state WHERE singleton=1').toArray()[0];return !!s&&s.project_id===projectId&&s.state==='active'&&s.epoch===before.epoch&&!!sql.exec('SELECT 1 FROM rp_session WHERE ticket_hash=? AND epoch=? AND expires_at>?',digest,s.epoch,Date.now()).toArray().length;});
  }
  begin(secret,projectId,recoveryId,nextEpoch){
    authorize(this.env,secret);if(!valid(projectId)||!valid(recoveryId)||!valid(nextEpoch)||nextEpoch==='0')throw Error('Invalid RP recovery');
    return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql,s=sql.exec('SELECT * FROM rp_state WHERE singleton=1').toArray()[0];if(!s||s.project_id!==projectId)throw Error('RP project mismatch');if(s.state!=='active'){if(s.recovery_id!==recoveryId||s.next_epoch!==nextEpoch)throw Error('Conflicting RP recovery');return s.state;}if(s.epoch===nextEpoch||sql.exec('SELECT 1 FROM rp_epoch_history WHERE epoch=? OR recovery_id=?',nextEpoch,recoveryId).toArray().length)throw Error('RP epoch is not fresh');sql.exec('INSERT INTO rp_epoch_history VALUES (?,?)',nextEpoch,recoveryId);sql.exec("UPDATE rp_state SET state='draining', recovery_id=?, next_epoch=? WHERE singleton=1",recoveryId,nextEpoch);return 'draining';});
  }
  advance(secret,projectId,recoveryId,nextEpoch){
    authorize(this.env,secret);
    return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql,s=sql.exec('SELECT * FROM rp_state WHERE singleton=1').toArray()[0];if(!s||s.project_id!==projectId||s.recovery_id!==recoveryId||s.next_epoch!==nextEpoch||!['draining','frozen'].includes(s.state))throw Error('RP recovery mismatch');if(s.state==='frozen')return {done:true,count:0};sql.exec('DELETE FROM rp_session WHERE ticket_hash IN (SELECT ticket_hash FROM rp_session ORDER BY ticket_hash LIMIT 64)');const count=sql.exec('SELECT changes() AS n').one().n;const remaining=sql.exec('SELECT 1 FROM rp_session LIMIT 1').toArray().length;if(!remaining)sql.exec("UPDATE rp_state SET state='frozen', epoch=next_epoch WHERE singleton=1");return {done:!remaining,count};});
  }
  async barrierEvidence(secret,projectId,recoveryId,epoch){
    authorize(this.env,secret);const sql=this.ctx.storage.sql;
    const check=()=>{const s=sql.exec('SELECT * FROM rp_state WHERE singleton=1').toArray()[0];return !!s&&s.project_id===projectId&&s.recovery_id===recoveryId&&s.epoch===epoch&&s.next_epoch===epoch&&s.state==='frozen'&&!sql.exec('SELECT 1 FROM rp_session LIMIT 1').toArray().length};
    if(!check()||!this.env.RP_TOKEN_AUTHORITY||typeof this.env.RP_TOKEN_AUTHORITY.verifyBarrier!=='function')throw Error('RP barrier not ready');
    const nonce=crypto.randomUUID(),proof=await this.env.RP_TOKEN_AUTHORITY.verifyBarrier({version:1,nonce,projectId,recoveryId,epoch});
    if(!proof||proof.nonce!==nonce||proof.projectId!==projectId||proof.recoveryId!==recoveryId||proof.epoch!==epoch||proof.oldCredentialsDenied!==true||proof.currentEpochEnforced!==true||!check())throw Error('RP token barrier not verified');
    return {oldCredentialsDenied:true,downstreamSessionsInvalidated:true,currentEpochEnforced:true};
  }
  async release(secret,projectId,recoveryId,epoch){
    authorize(this.env,secret);if(!this.env.RP_RELEASE_AUTHORITY||typeof this.env.RP_RELEASE_AUTHORITY.verifyRelease!=='function')throw Error('RP release authority unavailable');
    const nonce=crypto.randomUUID(),proof=await this.env.RP_RELEASE_AUTHORITY.verifyRelease({version:1,nonce,projectId,recoveryId,epoch});
    if(!proof||proof.nonce!==nonce||proof.projectId!==projectId||proof.recoveryId!==recoveryId||proof.epoch!==epoch||proof.reopened!==true)throw Error('RP release denied');
    return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql,s=sql.exec('SELECT * FROM rp_state WHERE singleton=1').toArray()[0];if(!s||s.project_id!==projectId||s.recovery_id!==recoveryId||s.epoch!==epoch||s.next_epoch!==epoch||s.state!=='frozen'||sql.exec('SELECT 1 FROM rp_session LIMIT 1').toArray().length)throw Error('RP recovery mismatch');sql.exec("UPDATE rp_state SET state='active', recovery_id=NULL, next_epoch=NULL WHERE singleton=1");return true;});
  }
}
