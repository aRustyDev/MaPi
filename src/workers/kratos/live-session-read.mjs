// Candidate tuple inspection only. It does not validate a Kratos cookie/token
// and must not be wired into authorization until that parity gap is closed.
import pg from 'pg';
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const unavailable=()=>({status:'unavailable'});
const denied=()=>({status:'unauthenticated'});
export async function readLiveSession(env,scope,tuple,{Client=pg.Client}={}) {
  if(!env?.LIVE_ORGANIZATION || !env.LIVE_DATABASE || !env.LIVE_PROJECT || !env.LIVE_ORIGIN || !env.LIVE_OBJECT || !uuid.test(env.LIVE_NETWORK||'') || !env.KRATOS_POSTGRES?.connectionString) return unavailable();
  if(!scope || scope.orgId!==env.LIVE_ORGANIZATION || scope.database!==env.LIVE_DATABASE || scope.projectId!==env.LIVE_PROJECT || scope.origin!==env.LIVE_ORIGIN || scope.objectName!==env.LIVE_OBJECT ||
     typeof scope.projectId!=='string' || !scope.projectId || typeof scope.schemaId!=='string' || !scope.schemaId ||
     !Number.isSafeInteger(scope.generation) || scope.generation<1 || !Number.isSafeInteger(scope.schemaVersion) || scope.schemaVersion<1 ||
     !uuid.test(tuple?.sessionId||'') || !uuid.test(tuple?.identityId||'')) return denied();
  let client,disconnected=false;
  try {
    client=new Client({connectionString:env.KRATOS_POSTGRES.connectionString,connectionTimeoutMillis:2000,query_timeout:2500,application_name:'mapi_kratos_live_session'});
    client.on('error',()=>{disconnected=true;});client.on('end',()=>{disconnected=true;});
    await client.connect();await client.query('BEGIN');
    await client.query("SET LOCAL lock_timeout='500ms'; SET LOCAL statement_timeout='2000ms'; SET LOCAL idle_in_transaction_session_timeout='4000ms'");
    const binding=await client.query(`SELECT b.project FROM mapi_identity_binding b JOIN mapi_identity_database d ON d.organization=b.organization AND d.singleton=TRUE WHERE b.project=$1 AND b.organization=$2 AND b.generation=$3 AND b.schema_id=$4 AND b.schema_version=$5 FOR SHARE OF b,d`,[scope.projectId,scope.orgId,scope.generation,scope.schemaId,scope.schemaVersion]);
    if(binding.rowCount!==1){await client.query('ROLLBACK');return denied();}
    const result=await client.query(`SELECT s.active, s.expires_at, s.expires_at>clock_timestamp() AS unexpired, s.authentication_methods, i.state, i.available_aal,
      EXISTS (SELECT 1 FROM identity_credentials c JOIN identity_credential_types t ON t.id=c.identity_credential_type_id WHERE c.identity_id=i.id AND c.nid=i.nid AND t.name<>'password') AS other_credentials
      FROM sessions s JOIN identities i ON i.id=s.identity_id AND i.nid=s.nid
      JOIN mapi_identity_owner o ON o.identity_id=i.id
      WHERE s.id=$1::uuid AND s.identity_id=$2::uuid AND s.nid=$3::uuid AND i.schema_id=$4 LIMIT 2`,[tuple.sessionId,tuple.identityId,env.LIVE_NETWORK,scope.schemaId]);
    if(disconnected)throw Error('database unavailable');const committed=await client.query('COMMIT');if(disconnected || committed.command!=='COMMIT')throw Error('database unavailable');
    if(result.rowCount!==1)return denied();
    const row=result.rows[0];
    if(row.active!==true || row.unexpired!==true || row.state!=='active')return denied();
    // This conservative cut accepts only a normal password AAL1 session and
    // rejects other credentials/AAL profiles until WhoAmI parity is proven.
    if(row.other_credentials!==false || ![null,'aal1'].includes(row.available_aal) || !Array.isArray(row.authentication_methods) || row.authentication_methods.length!==1 || row.authentication_methods[0]?.method!=='password' || row.authentication_methods[0]?.aal!=='aal1')return unavailable();
    const expiry=row.expires_at instanceof Date ? row.expires_at.toISOString() : '';
    if(!expiry || Date.parse(expiry)<=Date.now())return denied();
    return {status:'active',expiresAt:expiry};
  } catch {try{await client?.query('ROLLBACK');}catch{}return unavailable();}
  finally {if(client)await client.end().catch(()=>{});}
}
