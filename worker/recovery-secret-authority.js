import { DurableObject } from 'cloudflare:workers';
const id=/^[A-Za-z0-9_-]{1,128}$/, hex=/^[a-f0-9]{64}$/, secretPattern=/^[A-Za-z0-9_-]{43,256}$/;
function valid(v){return typeof v==='string'&&id.test(v)}
function enabled(env){if(env.MAPI_LOCAL_TEST!=='1'||env.MAPI_SECRET_AUTHORITY_STAGING_ENABLED!=='1')throw Error('Secret authority disabled');}
function admin(env,token){enabled(env);const key=env.MAPI_SECRET_CONTROL_TOKEN;if(typeof key!=='string'||!key||typeof token!=='string'||token.length!==key.length)throw Error('Secret authority denied');let x=0;for(let i=0;i<key.length;i++)x|=key.charCodeAt(i)^token.charCodeAt(i);if(x)throw Error('Secret authority denied');}
function aad(project,client,version){return new TextEncoder().encode(JSON.stringify([1,project,client,version]));}
async function key(env,purpose='aes'){const raw=env.MAPI_SECRET_VAULT_KEY;if(typeof raw!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(raw))throw Error('Secret vault key unavailable');const bytes=Uint8Array.from(atob(raw.replaceAll('-','+').replaceAll('_','/')+'='),c=>c.charCodeAt(0));if(bytes.length!==32)throw Error('Secret vault key invalid');let material;try{material=await crypto.subtle.importKey('raw',bytes,'HKDF',false,['deriveKey']);}finally{bytes.fill(0)}
  return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),info:new TextEncoder().encode(`mapi-recovery-${purpose}-v1`)},material,purpose==='aes'?{name:'AES-GCM',length:256}:{name:'HMAC',hash:'SHA-256',length:256},false,purpose==='aes'?['encrypt','decrypt']:['sign']);}
// The signed bootstrap evidence binds this exact client/version list. The
// independent source must also prove that it is complete and current.
export async function bootstrapCustodyDigest(projectId,snapshotDigest,rows){
 if(!valid(projectId)||typeof snapshotDigest!=='string'||!hex.test(snapshotDigest)||!Array.isArray(rows)||rows.length>256)throw Error('Invalid bootstrap custody list');
 let previous='';for(const r of rows){if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).length!==3||!valid(r.clientId)||r.clientId<=previous||!valid(r.version)||!['active','revoked'].includes(r.state))throw Error('Invalid bootstrap custody entry');previous=r.clientId;}
 const payload=JSON.stringify(['mapi.recovery.bootstrap-custody',1,projectId,snapshotDigest,rows.map(r=>[r.clientId,r.version,r.state])]);const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload)));return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
}
function matches(proof,request){return proof&&Object.keys(request).every(k=>proof[k]===request[k])&&Number.isSafeInteger(proof.expiresAt)&&proof.expiresAt>Date.now()&&proof.expiresAt-Date.now()<=30000;}

// Staging-only vault prototype. Deploying a second class is not by itself an
// independently administered restore domain; the key and policy authority
// must be controlled and backed up separately before any production use.
export class RecoverySecretAuthority extends DurableObject {
 constructor(ctx,env){super(ctx,env);ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS vault_secret (project_id TEXT NOT NULL,client_id TEXT NOT NULL,version TEXT NOT NULL,iv BLOB NOT NULL,ciphertext BLOB NOT NULL,secret_tag BLOB NOT NULL,PRIMARY KEY(project_id,client_id,version),UNIQUE(project_id,client_id,secret_tag));
  CREATE TABLE IF NOT EXISTS vault_revision (singleton INTEGER PRIMARY KEY CHECK(singleton=1),revision INTEGER NOT NULL);
  INSERT OR IGNORE INTO vault_revision VALUES (1,0);
  CREATE TRIGGER IF NOT EXISTS vault_revision_insert AFTER INSERT ON vault_secret BEGIN UPDATE vault_revision SET revision=revision+1 WHERE singleton=1; END;
  CREATE TRIGGER IF NOT EXISTS vault_revision_update AFTER UPDATE ON vault_secret BEGIN UPDATE vault_revision SET revision=revision+1 WHERE singleton=1; END;
  CREATE TRIGGER IF NOT EXISTS vault_revision_delete AFTER DELETE ON vault_secret BEGIN UPDATE vault_revision SET revision=revision+1 WHERE singleton=1; END;
  CREATE TABLE IF NOT EXISTS custody_audit (project_id TEXT PRIMARY KEY,context TEXT NOT NULL,revision INTEGER NOT NULL,cursor INTEGER NOT NULL,done INTEGER NOT NULL CHECK(done IN (0,1)));
 `);}
 revision(){const sql=this.ctx.storage.sql,rows=sql.exec("SELECT name,sql FROM sqlite_schema WHERE type='trigger' AND tbl_name='vault_secret' ORDER BY name").toArray(),expected=['delete','insert','update'].map(kind=>({name:`vault_revision_${kind}`,sql:`CREATE TRIGGER vault_revision_${kind} AFTER ${kind.toUpperCase()} ON vault_secret BEGIN UPDATE vault_revision SET revision=revision+1 WHERE singleton=1; END`}));if(rows.length!==3||rows.some((r,i)=>r.name!==expected[i].name||r.sql!==expected[i].sql))throw Error('Vault revision triggers changed');const n=sql.exec('SELECT revision FROM vault_revision WHERE singleton=1').one().revision;if(!Number.isSafeInteger(n)||n<0||n>=Number.MAX_SAFE_INTEGER)throw Error('Vault revision invalid');return n;}

 async putSecret(token,projectId,clientId,version,secret){
  admin(this.env,token);if(!valid(projectId)||!valid(clientId)||!valid(version)||typeof secret!=='string'||!secretPattern.test(secret))throw Error('Invalid vault entry');
  const policy=this.env.RECOVERY_SECRET_POLICY;if(!policy||typeof policy.authorizeStore!=='function')throw Error('Secret policy unavailable');
  const request={version:1,nonce:crypto.randomUUID(),projectId,clientId,credentialVersion:version},proof=await policy.authorizeStore(request);
  if(!matches(proof,request)||proof.exclusiveOwnership!==true||proof.authorized!==true)throw Error('Secret storage denied');
  const vaultKey=await key(this.env),tagKey=await key(this.env,'tag'),iv=crypto.getRandomValues(new Uint8Array(12)),plaintext=new TextEncoder().encode(secret),tagInput=new TextEncoder().encode(JSON.stringify([1,projectId,clientId,secret]));let ciphertext,tag;
  try{ciphertext=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(projectId,clientId,version)},vaultKey,plaintext));tag=new Uint8Array(await crypto.subtle.sign('HMAC',tagKey,tagInput));}finally{plaintext.fill(0);tagInput.fill(0);}
  const sql=this.ctx.storage.sql;const inserted=this.ctx.storage.transactionSync(()=>{if(Date.now()>=proof.expiresAt)throw Error('Secret storage authorization expired');sql.exec('INSERT OR IGNORE INTO vault_secret VALUES (?, ?, ?, ?, ?, ?)',projectId,clientId,version,iv,ciphertext,tag);return sql.exec('SELECT changes() n').one().n===1;});
  if(inserted)return {stored:true,alreadyStored:false};
  if(!sql.exec('SELECT 1 FROM vault_secret WHERE project_id=? AND client_id=? AND version=?',projectId,clientId,version).toArray().length)throw Error('Secret already used by another version');
  const existing=await this.#read(projectId,clientId,version,vaultKey);if(existing!==secret)throw Error('Secret version conflict');return {stored:false,alreadyStored:true};
 }
 async #read(projectId,clientId,version,vaultKey){const row=this.ctx.storage.sql.exec('SELECT iv,ciphertext FROM vault_secret WHERE project_id=? AND client_id=? AND version=?',projectId,clientId,version).toArray()[0];if(!row)throw Error('Secret version unavailable');let plain;try{plain=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:aad(projectId,clientId,version)},vaultKey,row.ciphertext));const value=new TextDecoder().decode(plain);if(!secretPattern.test(value))throw Error('Invalid decrypted secret');return value;}catch{throw Error('Secret vault verification failed');}finally{plain?.fill(0);}}
 // The digest binds the full bounded manifest; each advance decrypts at most
 // sixteen entries and checkpoints against an immutable vault revision.
 async custodyManifest(request){
  enabled(this.env);const fields=['version','nonce','projectId','snapshotDigest','clients','replayThrough','holdId','clientEvidence','custodyEvidence','replayEvidence','rpEvidence'];
  if(this.env.MAPI_BOOTSTRAP_CUSTODY_STAGING_ENABLED!=='1'||!request||typeof request!=='object'||Array.isArray(request)||Object.keys(request).length!==fields.length||fields.some(k=>!Object.hasOwn(request,k))||request.version!==1||!valid(request.nonce)||!valid(request.projectId)||!valid(request.holdId)||![request.snapshotDigest,request.custodyEvidence,request.clientEvidence,request.replayEvidence,request.rpEvidence].every(v=>typeof v==='string'&&hex.test(v))||!Number.isSafeInteger(request.clients)||request.clients<0||request.clients>256||!Number.isSafeInteger(request.replayThrough)||request.replayThrough<0)throw Error('Bootstrap custody unavailable');
  const source=this.env.RECOVERY_BOOTSTRAP_CUSTODY_SOURCE;if(!source||typeof source.getManifest!=='function')throw Error('Bootstrap custody source unavailable');
  const proof=await source.getManifest(request);if(!matches(proof,request)||proof.clientsComplete!==true||proof.versionsVerified!==true||proof.writersDrained!==true||proof.heldUntilRelease!==true||!Array.isArray(proof.rows)||proof.rows.length!==request.clients||await bootstrapCustodyDigest(request.projectId,request.snapshotDigest,proof.rows)!==request.custodyEvidence)throw Error('Bootstrap custody source unverified');
  return {proof,context:JSON.stringify(fields.filter(k=>k!=='nonce').map(k=>request[k]))};
 }
 async advanceCustodyAudit(token,request){
  admin(this.env,token);const {proof,context}=await this.custodyManifest(request),revision=this.revision(),sql=this.ctx.storage.sql;
  const state=this.ctx.storage.transactionSync(()=>{const row=sql.exec('SELECT * FROM custody_audit WHERE project_id=?',request.projectId).toArray()[0];
   if(row&&row.context!==context)throw Error('Bootstrap custody audit conflict');
   if(!row){sql.exec('INSERT INTO custody_audit VALUES (?,?,?,0,0)',request.projectId,context,revision);return {cursor:0,done:0,revision};}
   if(row.revision!==revision){sql.exec('UPDATE custody_audit SET revision=?,cursor=0,done=0 WHERE project_id=?',revision,request.projectId);return {cursor:0,done:0,revision};}
   if(!Number.isSafeInteger(row.cursor)||row.cursor<0||row.cursor>request.clients||![0,1].includes(row.done)||(row.done===1&&row.cursor!==request.clients))throw Error('Bootstrap custody checkpoint invalid');return row;});
  if(state.done===1)return {done:true,cursor:state.cursor};
  const vaultKey=await key(this.env),end=Math.min(state.cursor+16,request.clients);for(let i=state.cursor;i<end;i++)if(proof.rows[i].state==='active')await this.#read(request.projectId,proof.rows[i].clientId,proof.rows[i].version,vaultKey);
  const current=await this.custodyManifest(request);if(current.context!==context||Date.now()>=proof.expiresAt||Date.now()>=current.proof.expiresAt||this.revision()!==revision)throw Error('Bootstrap custody changed during audit');
  return this.ctx.storage.transactionSync(()=>{const row=sql.exec('SELECT * FROM custody_audit WHERE project_id=?',request.projectId).one();if(row.context!==context||row.revision!==revision||row.cursor!==state.cursor||row.done!==0||this.revision()!==revision||Date.now()>=proof.expiresAt||Date.now()>=current.proof.expiresAt)throw Error('Bootstrap custody checkpoint changed');
   const done=end===request.clients;sql.exec('UPDATE custody_audit SET cursor=?,done=? WHERE project_id=?',end,done?1:0,request.projectId);return {done,cursor:end};});
 }
 async verifyCustody(request){
  const {proof,context}=await this.custodyManifest(request),revision=this.revision(),row=this.ctx.storage.sql.exec('SELECT * FROM custody_audit WHERE project_id=?',request.projectId).toArray()[0];
  if(!row||row.context!==context||row.revision!==revision||row.cursor!==request.clients||row.done!==1||Date.now()>=proof.expiresAt)throw Error('Bootstrap custody audit incomplete');
  return {...request,custodyComplete:true,heldUntilRelease:true,expiresAt:Math.min(proof.expiresAt,Date.now()+10000)};
 }
 async getSecret(request){
  enabled(this.env);if(!request||request.version!==1||!valid(request.projectId)||!valid(request.recoveryId)||!valid(request.epoch)||!valid(request.clientId)||!valid(request.credentialVersion)||typeof request.nonce!=='string'||!valid(request.nonce)||typeof request.issuer!=='string'||typeof request.inventoryDigest!=='string'||!hex.test(request.inventoryDigest))throw Error('Invalid recovery secret request');
  const source=this.env.RECOVERY_CREDENTIAL_INVENTORY?.getByName(request.projectId),policy=this.env.RECOVERY_SECRET_POLICY,authority=this.env.HYDRA_SESSION_AUTHORITY,token=this.env.MAPI_INVENTORY_CONTROL_TOKEN;
  if(!source||!policy||typeof policy.authorizeRecovery!=='function'||!authority||typeof authority.recoveryJob!=='function'||!token)throw Error('Recovery secret authority unavailable');
  const check=async()=>{const row=await source.client(token,request.projectId,request.recoveryId,request.epoch,request.clientId);return !!row&&row.state==='active'&&row.version===request.credentialVersion&&row.snapshotDigest===request.inventoryDigest&&await authority.recoveryJob(request.projectId,request.recoveryId,request.issuer,request.epoch)===true;};
  if(!await check())throw Error('Recovery secret scope denied');const proof=await policy.authorizeRecovery(request);
  if(!matches(proof,request)||proof.exclusiveOwnership!==true||proof.writersDrained!==true||proof.heldUntilRelease!==true||proof.secretVersionCurrent!==true)throw Error('Recovery secret policy denied');
  const value=await this.#read(request.projectId,request.clientId,request.credentialVersion,await key(this.env));if(Date.now()>=proof.expiresAt||!await check())throw Error('Recovery secret scope changed');
  return {...request,secret:value,exclusiveOwnership:true,writersDrained:true,heldUntilRelease:true,expiresAt:proof.expiresAt};
 }
 async getWriterSecret(request){
  enabled(this.env);if(!request||request.version!==1||!valid(request.projectId)||!valid(request.eventId)||!valid(request.clientId)||!valid(request.credentialVersion)||!valid(request.nonce)||typeof request.issuer!=='string'||!Number.isSafeInteger(request.sequence)||request.sequence<1)throw Error('Invalid writer secret request');
  const source=this.env.RECOVERY_CREDENTIAL_INVENTORY?.getByName(request.projectId),policy=this.env.RECOVERY_SECRET_POLICY,authority=this.env.HYDRA_SESSION_AUTHORITY,token=this.env.MAPI_INVENTORY_CONTROL_TOKEN;
  if(!source||!policy||typeof policy.authorizeWriter!=='function'||!authority||typeof authority.clientWriterJob!=='function'||!token)throw Error('Writer secret authority unavailable');
  const check=async()=>{const row=await source.pendingClient(token,request.projectId,request.eventId);return !!row&&row.applied===0&&row.claimed===0&&row.client_id===request.clientId&&row.version===request.credentialVersion&&row.sequence===request.sequence&&row.state==='active'&&await authority.clientWriterJob(request.projectId,request.issuer)===true;};
  if(!await check())throw Error('Writer secret scope denied');const proof=await policy.authorizeWriter(request);
  if(!matches(proof,request)||proof.exclusiveOwnership!==true||proof.writerLockHeld!==true||proof.currentVersionVerified!==true)throw Error('Writer secret policy denied');
  const value=await this.#read(request.projectId,request.clientId,request.credentialVersion,await key(this.env));if(Date.now()>=proof.expiresAt||!await check())throw Error('Writer secret scope changed');
  return {...request,secret:value,exclusiveOwnership:true,writerLockHeld:true,currentVersionVerified:true,expiresAt:proof.expiresAt};
 }
}
export default {fetch(){return new Response(null,{status:404});}};
