// Canonicalize build-time metadata in an empty Nextgen migration baseline.
// This is a local build input transformation, not a migration of live data.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { isAbsolute, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';

const quoteName = name => '"' + name.replaceAll('"', '""') + '"';
function literal(value) {
  if (value === null) return 'NULL';
  if (typeof value === 'bigint' || typeof value === 'number') return String(value);
  if (value instanceof Uint8Array) return "X'" + Buffer.from(value).toString('hex') + "'";
  return "CAST(X'" + Buffer.from(value).toString('hex') + "' AS TEXT)";
}

export function normalizeBaseline(bytes, epochText) {
  if (!/^(?:0|[1-9][0-9]{0,9})$/.test(epochText ?? '')) throw Error('invalid source date epoch');
  const epoch = BigInt(epochText), nanos = epoch * 1000000000n;
  if (nanos > 9223372036854775807n) throw Error('source date epoch out of range');
  const stamp = new Date(Number(epoch) * 1000).toISOString().slice(0, 19).replace('T', ' ');
  const baseline = JSON.parse(bytes);
  if (baseline?.version !== 1 || !Array.isArray(baseline.statements) || !baseline.statements.length ||
      !baseline.statements.every(s => typeof s === 'string')) throw Error('invalid baseline');
  const db = new DatabaseSync(':memory:');
  try {
    db.exec('PRAGMA foreign_keys = OFF');
    for (const s of baseline.statements) db.exec(s);
    for (const name of ['projects', 'users', 'user_passwords', 'sessions']) {
      assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM ${quoteName(name)}`).get().n, 0, 'baseline is not empty');
    }
    const counts = db.prepare("SELECT COUNT(*) AS total, SUM(catalog_kind = 'system') AS systems FROM authz_catalogs").get();
    if (counts.total !== 1 || counts.systems !== 1) throw Error('unexpected catalog seed');
    const versionCount = db.prepare('SELECT COUNT(*) AS n FROM goose_db_version').get().n;
    if (!versionCount) throw Error('missing migration history');
    assert.equal(db.prepare('UPDATE goose_db_version SET tstamp = ?').run(stamp).changes, versionCount);
    assert.equal(db.prepare("UPDATE authz_catalogs SET created_at = ? WHERE catalog_kind = 'system'").run(nanos).changes, 1);
    const schema = db.prepare("SELECT name, type, sql FROM sqlite_schema WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY rowid").all();
    const tables = schema.filter(x => x.type === 'table'), statements = tables.map(x => x.sql);
    for (const { name } of tables) {
      const table = quoteName(name), columns = db.prepare(`PRAGMA table_xinfo(${table})`).all().filter(x => x.hidden === 0).map(x => quoteName(x.name)).join(', ');
      const query = db.prepare(`SELECT ${columns} FROM ${table}`); query.setReadBigInts(true);
      for (const row of query.all()) statements.push(`INSERT INTO ${table} (${columns}) VALUES (${Object.values(row).map(literal).join(', ')})`);
    }
    statements.push(...schema.filter(x => x.type !== 'table').map(x => x.sql));
    if (db.prepare('PRAGMA foreign_key_check').all().length) throw Error('baseline foreign key check failed');
    return Buffer.from(JSON.stringify({ version: 1, statements }));
  } finally { db.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [input, output] = process.argv.slice(2);
    if (process.argv.length !== 4 || ![input, output].every(x => x && isAbsolute(x)) || resolve(input) === resolve(output)) throw Error('absolute input and new output required');
    const normalized = normalizeBaseline(await readFile(input), process.env.MAPI_HYDRA_BASELINE_EPOCH);
    await writeFile(output, normalized, { flag: 'wx', mode: 0o600 });
    console.log('Canonical empty Nextgen baseline prepared.');
  } catch { console.error('Baseline normalization failed; details suppressed.'); process.exitCode = 1; }
}
