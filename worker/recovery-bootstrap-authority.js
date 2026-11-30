import { DurableObject } from 'cloudflare:workers';
const id=/^[A-Za-z0-9_-]{1,128}$/,hash=/^[a-f0-9]{64}$/;
const valid=v=>typeof v==='string'&&id.test(v),digest=v=>typeof v==='string'&&hash.test(v);
const fields=['version','projectId','snapshotDigest','replayThrough','clients','replays','clientEvidence','custodyEvidence','replayEvidence','rpEvidence','holdId','issuedAt','expiresAt'];
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
function enabled(env){if(env.MAPI_LOCAL_TEST!=='1'||env.MAPI_BOOTSTRAP_AUTHORITY_STAGING_ENABLED!=='1')throw Error('Bootstrap authority disabled');}
function control(env,secret){enabled(env);const key=env.MAPI_BOOTSTRAP_AUTHORITY_CONTROL_TOKEN;if(typeof key!=='string'||!key||typeof secret!=='string'||secret.length!==key.length)throw Error('Bootstrap authority denied');let d=0;for(let i=0;i<key.length;i++)d|=key.charCodeAt(i)^secret.charCodeAt(i);if(d)throw Error('Bootstrap authority denied');}
function validEvidence(e,now){return exact(e,fields)&&e.version===1&&valid(e.projectId)&&digest(e.snapshotDigest)&&[e.clientEvidence,e.custodyEvidence,e.replayEvidence,e.rpEvidence].every(digest)&&valid(e.holdId)&&Number.isSafeInteger(e.replayThrough)&&e.replayThrough>=0&&Number.isSafeInteger(e.clients)&&e.clients>=0&&e.clients<=256&&Number.isSafeInteger(e.replays)&&e.replays>=0&&e.replays<=256&&Number.isSafeInteger(e.issuedAt)&&Number.isSafeInteger(e.expiresAt)&&e.replayThrough<=e.issuedAt&&e.issuedAt>=0&&e.issuedAt<=now&&e.expiresAt>now&&e.expiresAt-e.issuedAt<=900000;}
export function bootstrapEvidencePayload(e){return ['mapi.recovery.bootstrap-evidence',1,...fields.slice(1).map(k=>e[k])];}
async function verifySignature(env,e,signature){
 let jwk;try{jwk=JSON.parse(env.MAPI_BOOTSTRAP_AUTHORITY_PUBLIC_JWK)}catch{throw Error('Bootstrap verification key unavailable')}
 if(!exact(jwk,['kty','crv','x','y'])||jwk.kty!=='EC'||jwk.crv!=='P-256'||![jwk.x,jwk.y].every(v=>typeof v==='string'&&/^[A-Za-z0-9_-]{43}$/.test(v))||typeof signature!=='string'||!/^[A-Za-z0-9_-]{86}$/.test(signature))throw Error('Invalid bootstrap signature');
 let raw;try{raw=atob(signature.replaceAll('-','+').replaceAll('_','/')+'==')}catch{throw Error('Invalid bootstrap signature')}
 if(raw.length!==64||btoa(raw).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')!==signature)throw Error('Invalid bootstrap signature');
 let key;try{key=await crypto.subtle.importKey('jwk',{...jwk,ext:true},{name:'ECDSA',namedCurve:'P-256'},false,['verify'])}catch{throw Error('Invalid bootstrap verification key')}
 return crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,Uint8Array.from(raw,c=>c.charCodeAt(0)),new TextEncoder().encode(JSON.stringify(bootstrapEvidencePayload(e))));
}
function matches(proof,request){const now=Date.now();return proof&&Object.keys(request).every(k=>proof[k]===request[k])&&Number.isSafeInteger(proof.expiresAt)&&proof.expiresAt>now&&proof.expiresAt-now<=30000;}

// Staging reference for a separately administered restore domain. Signatures
// authenticate attestations; they do not prove their contents are complete.
// Every external hold must remain in force until an explicit release, which
// this prototype deliberately does not implement.
export class RecoveryBootstrapAuthority extends DurableObject {
 constructor(ctx,env){super(ctx,env);ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS bootstrap_evidence (singleton INTEGER PRIMARY KEY CHECK(singleton=1), project_id TEXT NOT NULL, payload TEXT NOT NULL, signature TEXT NOT NULL); CREATE TABLE IF NOT EXISTS bootstrap_evidence_history (expires_at INTEGER PRIMARY KEY,payload TEXT NOT NULL,signature TEXT NOT NULL)');}
 async checkAuthorities(e){
  let validUntil=Number.MAX_SAFE_INTEGER;
  const sourceRequest={version:1,nonce:crypto.randomUUID(),projectId:e.projectId,snapshotDigest:e.snapshotDigest,clients:e.clients,replays:e.replays,replayThrough:e.replayThrough,holdId:e.holdId,clientEvidence:e.clientEvidence,custodyEvidence:e.custodyEvidence,replayEvidence:e.replayEvidence,rpEvidence:e.rpEvidence};
  for(const [binding,method] of [['RECOVERY_BOOTSTRAP_CLIENT_AUTHORITY','verifyClientInventory'],['RECOVERY_BOOTSTRAP_REPLAY_AUTHORITY','verifyReplayHistory']]){const source=this.env[binding];if(!source||typeof source[method]!=='function')throw Error('Bootstrap source unavailable');const proof=await source[method](sourceRequest);if(!matches(proof,sourceRequest)||proof.sourceComplete!==true||proof.writersIntegrated!==true||proof.writersDrained!==true||proof.heldUntilRelease!==true)throw Error('Bootstrap source unverified');validUntil=Math.min(validUntil,proof.expiresAt);}
  const services=[['RECOVERY_BOOTSTRAP_DRAIN_AUTHORITY','verifyHold',['writersDrained','heldUntilRelease']],['RECOVERY_BOOTSTRAP_CUSTODY_AUTHORITY','verifyCustody',['custodyComplete','heldUntilRelease']],['RECOVERY_BOOTSTRAP_RP_AUTHORITY','verifyControls',['inventoryComplete','controlsInstalled','heldUntilRelease']]];
  for(const [binding,method,flags] of services){const service=this.env[binding];if(!service||typeof service[method]!=='function')throw Error('Bootstrap dependency unavailable');
   const request={version:1,nonce:crypto.randomUUID(),projectId:e.projectId,snapshotDigest:e.snapshotDigest,clients:e.clients,replayThrough:e.replayThrough,holdId:e.holdId,clientEvidence:e.clientEvidence,custodyEvidence:e.custodyEvidence,replayEvidence:e.replayEvidence,rpEvidence:e.rpEvidence},proof=await service[method](request);
   if(!matches(proof,request)||flags.some(k=>proof[k]!==true))throw Error('Bootstrap dependency unverified');validUntil=Math.min(validUntil,proof.expiresAt);
  }
  if(Date.now()>=validUntil)throw Error('Bootstrap dependency proof expired');return validUntil;
 }
 async register(secret,evidence,signature){
  control(this.env,secret);const e=structuredClone(evidence),now=Date.now();if(!validEvidence(e,now)||!await verifySignature(this.env,e,signature))throw Error('Bootstrap evidence unverified');
  const validUntil=await this.checkAuthorities(e);if(Date.now()>=e.expiresAt||Date.now()>=validUntil)throw Error('Bootstrap evidence expired');
  return this.ctx.storage.transactionSync(()=>{const sql=this.ctx.storage.sql,prior=sql.exec('SELECT * FROM bootstrap_evidence WHERE singleton=1').toArray()[0],payload=JSON.stringify(e);if(Date.now()>=e.expiresAt||Date.now()>=validUntil)throw Error('Bootstrap evidence expired');
   if(prior){if(prior.payload===payload&&prior.signature===signature)return {registered:false,alreadyRegistered:true};let old;try{old=JSON.parse(prior.payload)}catch{throw Error('Bootstrap evidence corrupt')}
    if(prior.project_id!==e.projectId||fields.slice(0,-2).some(k=>old[k]!==e[k])||e.issuedAt<old.issuedAt||e.expiresAt<=old.expiresAt)throw Error('Bootstrap evidence conflict');
    sql.exec('INSERT INTO bootstrap_evidence_history VALUES (?,?,?)',e.expiresAt,payload,signature);sql.exec('UPDATE bootstrap_evidence SET payload=?,signature=? WHERE singleton=1',payload,signature);return {registered:true,renewed:true,alreadyRegistered:false};}
   if(Date.now()>=e.expiresAt||Date.now()>=validUntil)throw Error('Bootstrap evidence expired');sql.exec('INSERT INTO bootstrap_evidence VALUES (1,?,?,?)',e.projectId,payload,signature);sql.exec('INSERT INTO bootstrap_evidence_history VALUES (?,?,?)',e.expiresAt,payload,signature);return {registered:true,alreadyRegistered:false};});
 }
 async verifyBootstrap(request){
  enabled(this.env);if(!exact(request,['version','nonce','projectId','snapshotDigest','replayThrough','clients','replays'])||request.version!==1||!valid(request.nonce))throw Error('Invalid bootstrap request');
  const row=this.ctx.storage.sql.exec('SELECT * FROM bootstrap_evidence WHERE singleton=1').toArray()[0];if(!row)throw Error('Bootstrap evidence missing');let e;try{e=JSON.parse(row.payload)}catch{throw Error('Bootstrap evidence corrupt')}
  if(!validEvidence(e,Date.now())||!await verifySignature(this.env,e,row.signature)||['projectId','snapshotDigest','replayThrough','clients','replays'].some(k=>request[k]!==e[k]))throw Error('Bootstrap evidence mismatch');
  const validUntil=await this.checkAuthorities(e);const current=this.ctx.storage.sql.exec('SELECT * FROM bootstrap_evidence WHERE singleton=1').toArray()[0];if(!current||current.payload!==row.payload||current.signature!==row.signature||Date.now()>=e.expiresAt||Date.now()>=validUntil)throw Error('Bootstrap evidence changed');
  return {...request,clientsComplete:true,replayHistoryComplete:true,writersDrained:true,heldUntilRelease:true,expiresAt:Math.min(e.expiresAt,validUntil,Date.now()+10000)};
 }
}
export default {fetch(){return new Response(null,{status:404});}};
