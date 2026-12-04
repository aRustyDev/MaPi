import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

test('creates private distinct credentials once and refuses replacement', async () => {
  const parent = await mkdtemp(resolve(tmpdir(), 'hydra-secret-test-'));
  const directory = resolve(parent, 'new');
  const run = () => spawnSync(process.execPath, ['scripts/prepare-hydra-staging-secrets.mjs', directory], { encoding: 'utf8' });
  try {
    const first = run(); assert.equal(first.status, 0, first.stderr);
    const app = JSON.parse(await readFile(resolve(directory, 'app.json')));
    const issuer = JSON.parse(await readFile(resolve(directory, 'issuer.json')));
    assert.deepEqual(Object.keys(app).sort(), ['MAPI_MASTER_KEY', 'MAPI_OPERATOR_TOKEN']);
    assert.deepEqual(Object.keys(issuer).sort(), ['HYDRA_COOKIE_SECRET', 'HYDRA_SYSTEM_SECRET']);
    assert.notEqual(issuer.HYDRA_COOKIE_SECRET, issuer.HYDRA_SYSTEM_SECRET);
    assert.equal((await stat(directory)).mode & 0o777, 0o700);
    assert.equal((await stat(resolve(directory, 'app.json'))).mode & 0o777, 0o600);
    assert.equal((await stat(resolve(directory, 'issuer.json'))).mode & 0o777, 0o600);
    assert.doesNotMatch(first.stdout, /MAPI_MASTER_KEY|HYDRA_SYSTEM_SECRET/);
    assert.notEqual(run().status, 0);
    assert.equal(JSON.parse(await readFile(resolve(directory, 'app.json'))).MAPI_MASTER_KEY, app.MAPI_MASTER_KEY);
    assert.equal(JSON.parse(await readFile(resolve(directory, 'issuer.json'))).HYDRA_SYSTEM_SECRET, issuer.HYDRA_SYSTEM_SECRET);
  } finally { await rm(parent, { recursive: true, force: true }); }
});
