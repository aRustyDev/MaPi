import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyGeneratedClocks } from './baseline-clocks.mjs';

function build(split) {
  const rows = [], statements = [];
  for (let i=1; i<=40; i++) {
    const stamp = i<=split ? '2026-12-17 00:00:00' : '2026-12-17 00:00:01';
    rows.push([{integer:String(i)}, {integer:String(i-1)}, {integer:'1'}, stamp]);
    statements.push('INSERT INTO "goose_db_version" ("id", "version_id", "is_applied", "tstamp") VALUES (' +
      [i, i-1, 1].join(', ') + ", CAST(X'" + Buffer.from(stamp).toString('hex') + "' AS TEXT))");
  }
  const integer = String(1797483672000000000n + BigInt(split));
  statements.push('INSERT INTO "authz_catalogs" ("id", "created_at") VALUES (1, ' + integer + ')');
  return {statements, referenceRows:{goose_db_version:{rows}, authz_catalogs:{rows:[[1,2,3,4,5,6,{integer}]]}}};
}
const frozen = JSON.stringify(build(40));
test('a clock crossing is allowed only when each migration agrees with its SQL', () => {
  verifyGeneratedClocks(frozen,JSON.stringify(build(13)));
  for (const mutate of [
    d => {d.referenceRows.goose_db_version.rows[0][3]='2026-12-17 00:00:01';},
    d => {d.referenceRows.authz_catalogs.rows[0][6].integer='9999999999999999999';},
    d => {d.statements.push('SELECT 1');},
    d => {d.referenceRows.goose_db_version.rows[0][2].integer='0';},
    d => {d.referenceRows.goose_db_version.rows[0][3]='invalid';},
    d => {d.referenceRows.goose_db_version.rows.pop();},
  ]) {
    const changed = build(13);
    mutate(changed);
    assert.throws(() => verifyGeneratedClocks(frozen,JSON.stringify(changed)));
  }
});
