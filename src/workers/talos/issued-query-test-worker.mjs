// Synthetic loopback-only SQL codec regression. Never deploy.
import { DurableObject } from 'cloudflare:workers';
import { execute, sqliteError } from '../../../worker/sql.js';
import { executeIssuedQuery, issuedQuery } from './issued-query.mjs';

const names = ['nid', 'key_id', 'name', 'token_prefix', 'version', 'actor_id', 'scopes', 'status', 'metadata', 'last_used_at', 'expires_at', 'created_at', 'updated_at', 'rate_limit_quota', 'rate_limit_window', 'revocation_reason', 'revocation_reason_text', 'allowed_cidrs', 'request_id', 'visibility'];
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const check = (condition, label) => { if (!condition) throw Error(label); };
export class IssuedQueryTest extends DurableObject {
  missingColumn() {
    const sql = this.ctx.storage.sql;
    sql.exec(`CREATE TABLE issued_api_keys (${names.slice(0, -1).join(', ')})`);
    const request = { statement: issuedQuery, query: true, args: [{ kind: '', value: 'network' }, { kind: '', value: 'key' }] };
    const errors = [];
    for (const run of [execute, executeIssuedQuery]) {
      try { run(this.ctx.storage, request); } catch (error) { errors.push(sqliteError(error)); }
    }
    check(errors.length === 2 && equal(errors[0], errors[1]), 'missing-column errors differ');
    return { ok: true };
  }
  run(alternate) {
    const sql = this.ctx.storage.sql;
    const fields = names.map(name => alternate ? name.toUpperCase() : name);
    sql.exec(`CREATE TABLE issued_api_keys (${fields.map(name => `"${name}"`).join(', ')})`);
    sql.exec(`INSERT INTO issued_api_keys VALUES ('network', 'key', 9223372036854775807, -9223372036854775808, 2.5, X'00FF01', NULL, 0, 'text', '2026-01-01T00:00:00Z', NULL, 123, -12, CAST(2 AS REAL), X'', NULL, X'FF0000', NULL, 'id', 1)`);
    const request = { statement: issuedQuery, query: true, args: [{ kind: '', value: 'network' }, { kind: '', value: 'key' }] };
    const before = sql.exec('SELECT total_changes() AS n').one().n;
    const expected = execute(this.ctx.storage, request);
    let calls = 0;
    const counted = { sql: { exec: (...args) => { calls++; return sql.exec(...args); } } };
    const actual = executeIssuedQuery(counted, request);
    check(calls === 2 && equal(actual, expected), 'matched read differs');
    check(actual.rows[0][2].integer === '9223372036854775807' && actual.rows[0][3].integer === '-9223372036854775808', 'int64 bounds differ');
    check(actual.rows[0][4] === 2.5 && actual.rows[0][5].blob === 'AP8B' && actual.rows[0][6] === null && actual.rows[0][13] === 2, 'value codec differs');
    const missing = { ...request, args: [request.args[0], { kind: '', value: 'missing' }] };
    check(equal(executeIssuedQuery(counted, missing), execute(this.ctx.storage, missing)), 'missing row differs');
    check(sql.exec('SELECT total_changes() AS n').one().n === before, 'read wrote rows');
    return { ok: true };
  }
}
export default { async fetch(request, env) {
  if (request.method !== 'POST' || env.LOCAL_TEST !== '1') return new Response(null, { status: 404 });
  try { const path = new URL(request.url).pathname; if (path === '/missing-column') return Response.json(await env.TEST.getByName('missing').missingColumn()); const alternate = path === '/alternate'; return Response.json(await env.TEST.getByName(alternate ? 'alternate' : 'normal').run(alternate)); }
  catch { return new Response(null, { status: 500 }); }
} };
