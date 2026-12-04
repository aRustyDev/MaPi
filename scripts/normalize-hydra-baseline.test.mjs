import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { normalizeBaseline } from './normalize-hydra-baseline.mjs';

function baseline(time, created, data = 'seed') {
  return Buffer.from(JSON.stringify({ version: 1, statements: [
    'CREATE TABLE projects (id TEXT)', 'CREATE TABLE users (id TEXT)', 'CREATE TABLE user_passwords (id TEXT)', 'CREATE TABLE sessions (id TEXT)',
    'CREATE TABLE goose_db_version (id INTEGER, tstamp TEXT)', 'CREATE TABLE authz_catalogs (catalog_kind TEXT, created_at INTEGER)',
    'CREATE TABLE other_seed (value TEXT)', `INSERT INTO goose_db_version VALUES (1, '${time}')`,
    `INSERT INTO authz_catalogs VALUES ('system', ${created})`, `INSERT INTO other_seed VALUES ('${data}')`,
  ] }));
}

test('only migration and system catalog timestamps become deterministic', () => {
  const a = baseline('2026-01-01 00:00:00', 1767225600000000000n), b = baseline('2026-02-01 00:00:00', 1769904000000000000n);
  assert.deepEqual(normalizeBaseline(a, '1796401702'), normalizeBaseline(b, '1796401702'));
  assert.notDeepEqual(normalizeBaseline(a, '1796401702'), normalizeBaseline(baseline('2026-02-01 00:00:00', 1769904000000000000n, 'other'), '1796401702'));
  for (const invalid of ['', '-1', '1.2', '9999999999']) assert.throws(() => normalizeBaseline(a, invalid));
  const data = JSON.parse(a); data.statements.push("INSERT INTO users VALUES ('not-empty')");
  assert.throws(() => normalizeBaseline(Buffer.from(JSON.stringify(data)), '1796401702'));
  const extraCatalog = JSON.parse(a); extraCatalog.statements.push("INSERT INTO authz_catalogs VALUES ('app_group', 1)");
  assert.throws(() => normalizeBaseline(Buffer.from(JSON.stringify(extraCatalog)), '1796401702'));
});

test('normalization refuses to replace an existing output', async () => {
  const dir = await mkdtemp(resolve(tmpdir(), 'hydra-baseline-normalization-'));
  try {
    const input = resolve(dir, 'input.json'), output = resolve(dir, 'output.json');
    await writeFile(input, baseline('2026-01-01 00:00:00', 1767225600000000000n)); await writeFile(output, 'unchanged');
    const r = spawnSync(process.execPath, ['scripts/normalize-hydra-baseline.mjs', input, output], { env: { ...process.env, MAPI_HYDRA_BASELINE_EPOCH: '1796401702' }, encoding: 'utf8' });
    assert.notEqual(r.status, 0); assert.equal(await readFile(output, 'utf8'), 'unchanged');
  } finally { await rm(dir, { recursive: true, force: true }); }
});
