import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const script = fileURLToPath(new URL('./prepare-secrets.mjs', import.meta.url));
test('writes only the exact validated protected fixture array and refuses overwrite', () => {
  const dir = mkdtempSync(resolve(tmpdir(), 'keto-secret-test-'));
  try {
    const source = resolve(dir, 'fixtures'), out = resolve(dir, 'secret');
    const rows = [{ projectId: 'proj_a', tenantId: 'tenant-a', principalId: 'synthetic-a' }];
    writeFileSync(source, JSON.stringify(rows), { mode: 0o600 });
    const run = () => spawnSync(process.execPath, [script, source, out], { encoding: 'utf8' });
    const result = run(); assert.equal(result.status, 0); assert.equal(result.stdout, ''); assert.equal(result.stderr, '');
    assert.deepEqual(JSON.parse(JSON.parse(readFileSync(out, 'utf8')).MAPI_KETO_FIXTURES), rows);
    assert.equal(statSync(out).mode & 0o777, 0o600);
    assert.notEqual(run().status, 0);
    writeFileSync(source, '[]');
    assert.notEqual(spawnSync(process.execPath, [script, source, resolve(dir, 'invalid')]).status, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
