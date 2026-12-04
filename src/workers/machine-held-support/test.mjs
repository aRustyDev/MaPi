import { strict as assert } from 'node:assert';
import { mkdtempSync, readFileSync, writeFileSync, chmodSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { parse as parseDotenv } from 'dotenv';

const script = resolve('src/workers/machine-held-support/prepare-tenant.mjs');
test('held mapping uses protected fixture input and refuses overwrite', () => {
  const dir = mkdtempSync(join(tmpdir(), 'held-scope-'));
  try {
    const input = join(dir, 'fixtures.json'), output = join(dir, 'tenant.json');
    const rows = [{ projectId: 'proj_a', tenantId: 'a', principalId: 'pa' }, { projectId: 'proj_b', tenantId: 'b', principalId: 'pb' }];
    writeFileSync(input, JSON.stringify(rows), { mode: 0o600 });
    const run = () => spawnSync(process.execPath, [script, input, output]);
    assert.equal(run().status, 0);
    assert.deepEqual(JSON.parse(JSON.parse(readFileSync(output, 'utf8')).MAPI_MACHINE_TENANT_MAP), rows.map(({projectId, tenantId}) => ({projectId, tenantId})));
    assert.notEqual(run().status, 0);
    rmSync(output); chmodSync(input, 0o644); assert.notEqual(run().status, 0);
    chmodSync(input, 0o600); writeFileSync(input, JSON.stringify([rows[0], rows[0]])); assert.notEqual(run().status, 0);
    writeFileSync(input, '{sensitive-bad-input'); const malformed = run(); assert.notEqual(malformed.status, 0); assert.doesNotMatch(malformed.stderr.toString(), /sensitive-bad-input/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('hold scopes preserve fixture order and loopback token is private', () => {
  const dir = mkdtempSync(join(tmpdir(), 'held-hold-'));
  try {
    const input = join(dir, 'fixtures.json'), secret = join(dir, 'hold.json'), env = join(dir, 'hold.env');
    const rows = [{ projectId: 'proj_a', tenantId: 'a', principalId: 'pa' }, { projectId: 'proj_b', tenantId: 'b', principalId: 'pb' }];
    writeFileSync(input, JSON.stringify(rows), { mode: 0o600 });
    const script = resolve('src/workers/machine-held-support/prepare-hold.mjs');
    const run = (mode, out) => spawnSync(process.execPath, [script, mode, input, out]);
    assert.equal(run('secret', secret).status, 0);
    assert.deepEqual(JSON.parse(JSON.parse(readFileSync(secret, 'utf8')).SYNTHETIC_PROJECTS), ['proj_a', 'proj_b']);
    assert.equal(run('loopback', env).status, 0);
    const contents = readFileSync(env, 'utf8');
    assert.match(contents, /^HOLD_LOOPBACK_TOKEN=[a-f0-9]{64}\n/);
    const parsed = parseDotenv(contents);
    assert.deepEqual(JSON.parse(parsed.HOLD_LOOPBACK_PROJECTS), ['proj_a', 'proj_b']);
    assert.notEqual(run('loopback', env).status, 0);
    chmodSync(input, 0o644); assert.notEqual(run('secret', join(dir, 'other')).status, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
