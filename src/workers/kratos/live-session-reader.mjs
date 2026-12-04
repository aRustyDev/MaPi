// Private RPC only. The caller must supply a digest from a verified stock
// cookie and an already-authorized SessionStore binding; no cookie is read here.
import { WorkerEntrypoint } from 'cloudflare:workers';
import pg from 'pg';
import { operatorScopeFields, sameOperatorScope } from './operator/scope.mjs';

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const digest = /^[0-9a-f]{64}$/;
const unavailable = () => ({status: 'unavailable'});
const readSession = `SELECT status, expires_at
  FROM mapi_live_session.read_session($1::uuid, $2::uuid, pg_catalog.decode($3, 'hex'))`;
const readSessionHighestAvailable = `SELECT status, expires_at
  FROM mapi_live_session.read_session_highest_available($1::uuid, $2::uuid, pg_catalog.decode($3, 'hex'))`;

function exact(value, fields) {
  return value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));
}

export class KratosLiveSessionReader extends WorkerEntrypoint {
  read(scope, tuple) {
    return this.#read(scope, tuple, 'aal1', readSession);
  }
  readHighestAvailable(scope, tuple) {
    return this.#read(scope, tuple, 'highest_available', readSessionHighestAvailable);
  }
  async #read(scope, tuple, requiredAal, statement) {
    const pinned = this.env.KRATOS_SESSION_SCOPE;
    const connectionString = this.env.KRATOS_SESSION_POSTGRES?.connectionString;
    if (!exact(scope, operatorScopeFields) || !exact(pinned, operatorScopeFields) ||
        !sameOperatorScope(scope, pinned) || this.env.KRATOS_SESSION_REQUIRED_AAL !== requiredAal ||
        !exact(tuple, ['sessionId', 'identityId', 'digest']) ||
        typeof tuple.sessionId !== 'string' || !uuid.test(tuple.sessionId) ||
        typeof tuple.identityId !== 'string' || !uuid.test(tuple.identityId) ||
        typeof tuple.digest !== 'string' || !digest.test(tuple.digest) ||
        typeof connectionString !== 'string' || !connectionString) return unavailable();

    let client, transaction = false, disconnected = false;
    try {
      client = new pg.Client({
        connectionString, connectionTimeoutMillis: 2000, query_timeout: 2500,
        application_name: 'mapi_kratos_live_session',
      });
      client.on('error', () => { disconnected = true; });
      client.on('end', () => { disconnected = true; });
      await client.connect();
      await client.query("BEGIN; SET LOCAL lock_timeout='500ms'; SET LOCAL statement_timeout='2000ms'; SET LOCAL idle_in_transaction_session_timeout='4000ms'");
      transaction = true;
      const result = await client.query(statement, [tuple.sessionId, tuple.identityId, tuple.digest]);
      if (disconnected || result.rowCount !== 1 || result.rows.length !== 1) return unavailable();
      const {status, expires_at: expiry} = result.rows[0];
      if (!['active', 'unauthenticated', 'fallback'].includes(status)) return unavailable();
      const expiresAtMs = expiry instanceof Date ? expiry.getTime() : NaN;
      if (status === 'active' && !Number.isSafeInteger(expiresAtMs)) return unavailable();

      const commit = await client.query('COMMIT');
      transaction = false;
      if (disconnected || commit.command !== 'COMMIT') return unavailable();
      if (status !== 'active') return {status};
      return expiresAtMs > Date.now() ? {status, expiresAtMs} : {status: 'unauthenticated'};
    } catch {
      return unavailable();
    } finally {
      if (transaction) await client.query('ROLLBACK').catch(() => {});
      if (client) await client.end().catch(() => {});
    }
  }
}

export default { fetch() { return new Response(null, {status: 404}); } };
