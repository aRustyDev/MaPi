import { WorkerEntrypoint } from 'cloudflare:workers';
import pg from 'pg';

const text = x => typeof x === 'string' && x.length > 0 && x.length <= 512;
const uuid = x => typeof x === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const validScope = s => s && text(s.projectId) && text(s.orgId) && text(s.database) && text(s.origin) && text(s.objectName) && Number.isSafeInteger(s.generation) && s.generation > 0;
const sameScope = (a,b) => validScope(a) && validScope(b) && ['projectId','orgId','database','origin','objectName','generation'].every(k => a[k] === b[k]);
const deadline = async (operation, milliseconds) => {
  let timer;
  try { return await Promise.race([operation(), new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('authority timeout')), milliseconds); })]); }
  finally { clearTimeout(timer); }
};
// Hash the explicitly selected scope fields as UTF-8. The cursor carries no
// origin, project, organization or object names, and stays small for Unicode.
const fingerprint = async s => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([s.projectId,s.orgId,s.database,s.origin,s.objectName,s.generation])))), b => b.toString(16).padStart(2,'0')).join('');
const encode = value => btoa(JSON.stringify(value)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const decode = value => JSON.parse(atob(value.replaceAll('-','+').replaceAll('_','/')));
const columns = `i.id::text AS id, i.state, i.schema_id, i.created_at::text AS created_at, i.updated_at::text AS updated_at`;
const from = ` FROM identities i JOIN mapi_identity_owner o ON o.identity_id=i.id `;

// Only a named private service binding may invoke read(); no fetch route exists.
// ROUTES and AUTH are private authorities, never supplied by the RPC request.
export class KratosOperator extends WorkerEntrypoint {
  async read(request) {
    if (!request || !text(request.projectId) || !text(request.operator) || !['list','detail'].includes(request.action)) return {status:'invalid'};
    if (request.action === 'detail' && !uuid(request.id)) return {status:'invalid'};
    if (request.action === 'list' && (!Number.isSafeInteger(request.limit) || request.limit < 1 || request.limit > 100 || typeof request.cursor !== 'string' || request.cursor.length > 2048)) return {status:'invalid'};
    let client;
    let disconnected = false;
    try {
      const scope = await deadline(() => this.env.ROUTES.resolve(request.projectId), 1000);
      if (!validScope(scope) || scope.projectId !== request.projectId || scope.database !== this.env.DATABASE_ID) return {status:'unavailable'};
      if (await deadline(() => this.env.AUTH.authorize(request.operator, scope, request.action), 1000) !== true) return {status:'denied'};
      const scopeHash = await fingerprint(scope);
      let cursor;
      if (request.action === 'list' && request.cursor) {
        try { cursor = decode(request.cursor); } catch { return {status:'invalid'}; }
        if (!cursor || cursor.scopeHash !== scopeHash || Object.keys(cursor).sort().join(',') !== 'createdAt,id,scopeHash' || !uuid(cursor.id) || !text(cursor.createdAt)) return {status:'invalid'};
      }
      client = new pg.Client({ connectionString:this.env.KRATOS_POSTGRES.connectionString, connectionTimeoutMillis:2000, query_timeout:2500, application_name:'mapi_kratos_operator' });
      // Idle connection errors are emitted outside pending query promises.
      client.on('error', () => { disconnected = true; });
      client.on('end', () => { disconnected = true; });
      await client.connect();
      await client.query('BEGIN');
      await client.query("SET LOCAL lock_timeout = '500ms'; SET LOCAL statement_timeout = '2000ms'; SET LOCAL idle_in_transaction_session_timeout = '4000ms'");
      const locked = await client.query(`SELECT b.project FROM mapi_identity_binding b JOIN mapi_identity_database d ON d.organization=b.organization WHERE b.project=$1 AND b.organization=$2 AND b.generation=$3 FOR SHARE OF b,d`, [scope.projectId,scope.orgId,scope.generation]);
      if (locked.rowCount !== 1) { await client.query('ROLLBACK'); return {status:'unavailable'}; }
      let result;
      if (request.action === 'detail') {
        const rows = await client.query(`SELECT ${columns}${from}WHERE i.id=$1::uuid`,[request.id]);
        result = rows.rowCount ? {status:'ok', identity:rows.rows[0]} : {status:'not_found'};
      } else {
        if (cursor) {
          const boundary = await client.query(`SELECT 1${from}WHERE i.id=$1::uuid AND i.created_at=$2::timestamp`,[cursor.id,cursor.createdAt]);
          if (boundary.rowCount !== 1) { await client.query('ROLLBACK'); return {status:'invalid'}; }
        }
        const rows = cursor ? await client.query(`SELECT ${columns}${from}WHERE (i.created_at,i.id)>($1::timestamp,$2::uuid) ORDER BY i.created_at,i.id LIMIT $3`,[cursor.createdAt,cursor.id,request.limit+1]) : await client.query(`SELECT ${columns}${from}ORDER BY i.created_at,i.id LIMIT $1`,[request.limit+1]);
        const identities = rows.rows.slice(0,request.limit);
        const last = identities.at(-1);
        result = {status:'ok', identities, nextCursor:rows.rows.length > request.limit ? encode({scopeHash,id:last.id,createdAt:last.created_at}) : null};
      }
      // Recheck trusted route and authorization before releasing the result.
      const current = await deadline(() => this.env.ROUTES.resolve(request.projectId), 1000);
      if (!sameScope(scope,current) || await deadline(() => this.env.AUTH.authorize(request.operator,current,request.action), 1000) !== true) { await client.query('ROLLBACK'); return {status:'denied'}; }
      if (disconnected) return {status:'unavailable'};
      const commit = await client.query('COMMIT');
      if (disconnected || commit.command !== 'COMMIT') return {status:'unavailable'};
      return result;
    } catch { try { await client?.query('ROLLBACK'); } catch {} return {status:'unavailable'}; }
    finally { try { await client?.end(); } catch {} }
  }
}
export default { fetch() { return new Response(null,{status:404}); } };
