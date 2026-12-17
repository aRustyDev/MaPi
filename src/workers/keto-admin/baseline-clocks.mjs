// Compare regenerated private fixtures before supplying a frozen build input.
// Each timestamp must agree with its own SQL INSERT. A migration batch may
// cross a clock boundary. This comparison never replaces the raw digest gate.
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';

function normalized(bytes) {
  const { statements, referenceRows, ...rest } = JSON.parse(bytes);
  const rows = referenceRows.goose_db_version.rows;
  const catalogs = referenceRows.authz_catalogs.rows;
  assert.equal(rows.length, 40);
  assert.equal(catalogs.length, 1);
  const seen = new Set();
  for (const [id, version, applied, timestamp] of rows) {
    assert.match(timestamp, /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/);
    assert.equal(new Date(timestamp.replace(' ', 'T') + 'Z').toISOString().slice(0, 19).replace('T', ' '), timestamp);
    const prefix = 'INSERT INTO "goose_db_version" ("id", "version_id", "is_applied", "tstamp") VALUES (' +
      [id.integer, version.integer, applied.integer].join(', ') + ', ';
    const index = statements.indexOf(prefix + "CAST(X'" + Buffer.from(timestamp).toString('hex') + "' AS TEXT))");
    assert.ok(index >= 0 && !seen.has(id.integer), 'migration timestamp or row mismatch');
    seen.add(id.integer);
    statements[index] = prefix + '<migration clock>)';
  }
  for (const row of rows) row[3] = '<migration clock>';
  const created = catalogs[0][6].integer;
  assert.match(created, /^\d{19}$/);
  const i = statements.findIndex(x => x.startsWith('INSERT INTO "authz_catalogs" ') && x.endsWith(', ' + created + ')'));
  assert.ok(i >= 0, 'catalog timestamp mismatch');
  statements[i] = statements[i].slice(0, -created.length - 1) + '<catalog clock>)';
  catalogs[0][6].integer = '<catalog clock>';
  return { statements, referenceRows, ...rest };
}

export function verifyGeneratedClocks(frozen, generated) {
  assert.ok(isDeepStrictEqual(normalized(frozen), normalized(generated)), 'non-clock baseline drift');
}
