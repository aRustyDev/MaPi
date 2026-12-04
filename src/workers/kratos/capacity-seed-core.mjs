// Private capacity fixture. All input comes from a validated, private manifest.
import { loopbackOrigin, stageALane } from './stage-a-lanes.mjs';

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const name=/^[A-Za-z0-9_-]{1,128}$/;
export function validateManifest(m) {
  if(!m || m.version!==1 || !/^[a-f0-9]{24}$/.test(m.run||'') || !['primary','secondary'].includes(m.lane) || !name.test(m.project||'') || !name.test(m.organization||'') || !uuid.test(m.network||'') || !uuid.test(m.sentinelId||'') || !/^[a-f0-9]{32}$/.test(m.sentinelMarker||'') || !Number.isSafeInteger(m.generation) || m.generation<1 || !Number.isSafeInteger(m.schemaVersion) || m.schemaVersion<1 || m.schemaId!=='default' || !Number.isSafeInteger(m.count) || m.count<1 || m.count>10000 || !Array.isArray(m.passwords) || m.passwords.length<1 || m.passwords.length>Math.min(m.count,200) || m.passwords.some(p=>typeof p!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(p)) || !/^[a-z_][a-z0-9_]{0,62}$/.test(m.dbName||'') || typeof m.dbOrigin!=='string') throw Error('invalid private capacity manifest');
  const adminPorts = [8790, stageALane('primary').ports.stockAdmin, stageALane(m.lane).ports.stockAdmin];
  if (!adminPorts.some(port => m.admin === loopbackOrigin(port))) throw Error('invalid private capacity manifest');
  return m;
}
export function item(m,index) {
  if(!Number.isSafeInteger(index) || index<0 || index>=m.count) throw Error('invalid capacity index');
  const external=`capacity-${m.run}-${String(index).padStart(5,'0')}`;
  return {external,email:`${external}@example.invalid`,index,cohort:index<m.passwords.length?'password':'background'};
}
function bodyFor(m,record) {
  return {schema_id:'default',external_id:record.external,traits:{email:record.email},metadata_admin:{mapi_capacity:{run:m.run,index:record.index,cohort:record.cohort}},...(record.cohort==='password'?{credentials:{password:{config:{password:m.passwords[record.index]}}}}:{})};
}
async function boundedFetch(url,options={}) { return fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(30000)}); }
export function stockAdmin(base) {return {
  async get(id) {const r=await boundedFetch(base+'/identities/'+id);if(!r.ok) throw Error('stock admin unavailable');return r.json();},
  async create(records) {const r=await boundedFetch(base+'/identities',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({identities:records.map(create=>({create}))})}); const ok=r.ok;await r.body?.cancel();if(!ok) throw Error('stock create uncertain');},
  async remove(id) {const r=await boundedFetch(base+'/identities/'+id,{method:'DELETE'});const status=r.status;await r.body?.cancel();if(status!==204 && status!==404) throw Error('stock delete uncertain');},
};}
export async function verifyTarget(db,admin,m) {
  validateManifest(m);
  const check=await db.query(`SELECT id::text, nid::text, metadata_admin FROM identities WHERE id=$1::uuid`,[m.sentinelId]);
  if(check.rowCount!==1 || check.rows[0].nid!==m.network || check.rows[0].metadata_admin?.mapi_capacity_sentinel!==m.sentinelMarker) throw Error('database sentinel mismatch');
  const remote=await admin.get(m.sentinelId);
  if(remote.id!==m.sentinelId || remote.metadata_admin?.mapi_capacity_sentinel!==m.sentinelMarker) throw Error('admin sentinel mismatch');
  const binding=await db.query(`SELECT b.project FROM mapi_identity_binding b JOIN mapi_identity_database d ON d.organization=b.organization AND d.singleton=TRUE WHERE b.project=$1 AND b.organization=$2 AND b.generation=$3 AND b.schema_id=$4 AND b.schema_version=$5`,[m.project,m.organization,m.generation,m.schemaId,m.schemaVersion]);
  if(binding.rowCount!==1) throw Error('capacity scope mismatch');
}
async function rowsFor(db,m,items,action='seed') {
  const ids=items.map(x=>x.external);
  const rows=await db.query(`SELECT i.id::text, i.nid::text, i.external_id, i.schema_id, i.state, i.traits->>'email' AS email, i.metadata_admin, o.identity_id::text AS owner_id,
    EXISTS (SELECT 1 FROM identity_credentials c JOIN identity_credential_types t ON t.id=c.identity_credential_type_id JOIN identity_credential_identifiers n ON n.identity_credential_id=c.id AND n.identity_credential_type_id=t.id AND n.nid=i.nid WHERE c.identity_id=i.id AND c.nid=i.nid AND t.name='password' AND n.identifier=i.traits->>'email' AND c.config->>'hashed_password' LIKE '$argon2id$%') AS argon2,
    EXISTS (SELECT 1 FROM identity_credentials c JOIN identity_credential_types t ON t.id=c.identity_credential_type_id WHERE c.identity_id=i.id AND c.nid=i.nid AND t.name='password' AND COALESCE(c.config->>'hashed_password','') <> '') AS has_password
    FROM identities i LEFT JOIN mapi_identity_owner o ON o.external_id=i.external_id WHERE i.nid=$1::uuid AND i.external_id=ANY($2::text[])`,[m.network,ids]);
  const byExternal=new Map();
  for(const r of rows.rows) {
    const record=items.find(x=>x.external===r.external_id), marker=r.metadata_admin?.mapi_capacity;
    if(!record || byExternal.has(r.external_id) || !uuid.test(r.id) || r.nid!==m.network || r.schema_id!==m.schemaId || (action==='seed' && r.state!=='active') || r.email!==record.email || marker?.run!==m.run || marker?.index!==record.index || marker?.cohort!==record.cohort || (r.owner_id && r.owner_id!==r.id) || (action==='seed' && (record.cohort==='password' ? !r.argon2 : r.has_password))) throw Error('capacity identity conflict');
    byExternal.set(r.external_id,r);
  }
  return byExternal;
}
async function withScope(db,m,fn) {
  await db.query('BEGIN');
  try {
    await db.query("SET LOCAL lock_timeout='500ms'; SET LOCAL statement_timeout='10000ms'");
    const q=await db.query(`SELECT b.project FROM mapi_identity_binding b JOIN mapi_identity_database d ON d.organization=b.organization AND d.singleton=TRUE WHERE b.project=$1 AND b.organization=$2 AND b.generation=$3 AND b.schema_id=$4 AND b.schema_version=$5 FOR SHARE OF b,d`,[m.project,m.organization,m.generation,m.schemaId,m.schemaVersion]);
    if(q.rowCount!==1) throw Error('capacity scope changed');
    const result=await fn();const commit=await db.query('COMMIT');if(commit.command!=='COMMIT')throw Error('capacity commit failed');return result;
  } catch(e) {try{await db.query('ROLLBACK');}catch{}throw e;}
}
export async function runCapacity(db,admin,m,action,{batchSize=50,afterLock,beforeDispatch,afterDispatch}={}) {
  validateManifest(m);if(typeof afterLock!=='function' || typeof beforeDispatch!=='function' || typeof afterDispatch!=='function' || !['seed','cleanup'].includes(action) || !Number.isSafeInteger(batchSize) || batchSize<1 || batchSize>100) throw Error('invalid capacity action');
  const lock=await db.query('SELECT pg_try_advisory_lock(hashtextextended($1,0)) AS acquired',['mapi-capacity-'+m.organization+'-'+m.project]);if(lock.rows[0]?.acquired!==true)throw Error('capacity run is busy');
  try {
    await afterLock();
    await db.query("SET lock_timeout='500ms'; SET statement_timeout='10000ms'; SET idle_in_transaction_session_timeout='30000ms'");
    await verifyTarget(db,admin,m);
    if(action==='seed') {
      const extra=await withScope(db,m,()=>db.query(`SELECT count(*)::int AS n FROM identities i JOIN mapi_identity_owner o ON o.identity_id=i.id WHERE i.nid=$1::uuid AND i.schema_id=$2 AND i.state='active' AND left(i.external_id,length($3)) IS DISTINCT FROM $3`,[m.network,m.schemaId,'capacity-'+m.run+'-']));
      if(extra.rows[0]?.n!==0)throw Error('capacity database contains other owned identities');
    }
    let total=0;
    for(let first=0;first<m.count;) {
      // Keep expensive plaintext-password hashing batches small; background
      // identities use larger stock bulk requests without passwords.
      const size=first<m.passwords.length ? Math.min(batchSize,2,m.passwords.length-first) : Math.min(batchSize,m.count-first);
      const items=Array.from({length:size},(_,i)=>item(m,first+i));
      let current=await rowsFor(db,m,items,action);
      if(action==='seed') {
        const missing=items.filter(x=>!current.has(x.external));
        if(missing.length) {await verifyTarget(db,admin,m);await beforeDispatch();await admin.create(missing.map(x=>bodyFor(m,x)));await afterDispatch();current=await rowsFor(db,m,items);}
        if(current.size!==items.length) throw Error('capacity creation incomplete');
        await withScope(db,m,async()=>{
          const fresh=await rowsFor(db,m,items);if(fresh.size!==items.length)throw Error('capacity identity disappeared');
          await db.query('INSERT INTO mapi_identity_owner(external_id,identity_id) SELECT * FROM unnest($1::text[],$2::uuid[]) ON CONFLICT DO NOTHING',[items.map(x=>x.external),items.map(x=>fresh.get(x.external).id)]);
          const mapped=await rowsFor(db,m,items);if([...mapped.values()].some(r=>r.owner_id!==r.id) || mapped.size!==items.length)throw Error('capacity owner conflict');
        });
        total+=items.length;
      } else {
        await withScope(db,m,async()=>{
          const fresh=await rowsFor(db,m,items,'cleanup');
          for(const x of items) {const row=fresh.get(x.external);if(row && row.owner_id===row.id)await db.query('DELETE FROM mapi_identity_owner WHERE external_id=$1 AND identity_id=$2::uuid',[x.external,row.id]);}
        });
        current=await rowsFor(db,m,items,'cleanup');
        for(const row of current.values()){await verifyTarget(db,admin,m);await beforeDispatch();await admin.remove(row.id);await afterDispatch();}
        if((await rowsFor(db,m,items,'cleanup')).size!==0)throw Error('capacity cleanup incomplete');
        total+=items.length;
      }
      first+=size;
    }
    if(action==='cleanup') {
      const remaining=await withScope(db,m,()=>db.query(`SELECT (SELECT count(*) FROM identities WHERE nid=$1::uuid AND (metadata_admin->'mapi_capacity'->>'run'=$2 OR left(external_id,length($3))=$3)) + (SELECT count(*) FROM mapi_identity_owner WHERE left(external_id,length($3))=$3) AS n`,[m.network,m.run,'capacity-'+m.run+'-']));
      if(Number(remaining.rows[0]?.n)!==0)throw Error('capacity cleanup has residual rows');
    }
    if(action==='seed') {
      const inventory=await withScope(db,m,()=>db.query(`SELECT count(*)::int AS n FROM identities i JOIN mapi_identity_owner o ON o.identity_id=i.id WHERE i.nid=$1::uuid AND i.schema_id=$2 AND i.state='active'`,[m.network,m.schemaId]));
      if(inventory.rows[0]?.n!==m.count)throw Error('capacity inventory is not exact');
    }
    return {count:action==='seed'?total:0,passwordEligible:action==='seed'?m.passwords.length:0,background:action==='seed'?m.count-m.passwords.length:0};
  } finally {await db.query('SELECT pg_advisory_unlock(hashtextextended($1,0))',['mapi-capacity-'+m.organization+'-'+m.project]).catch(()=>{});}
}
