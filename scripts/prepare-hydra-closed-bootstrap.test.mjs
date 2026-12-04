import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

test('closed-bootstrap preparation rejects overwrite and forged source config', {
  skip: !process.env.MAPI_HYDRA_PREBUILT_PAIR || !process.env.MAPI_HYDRA_CANDIDATE_MANIFEST || !process.env.MAPI_HYDRA_PREBUILT_DIR,
}, async () => {
  const parent = await mkdtemp(resolve(tmpdir(), 'hydra-closed-bootstrap-test-'));
  try {
    const pair = process.env.MAPI_HYDRA_PREBUILT_PAIR, manifest = process.env.MAPI_HYDRA_CANDIDATE_MANIFEST, prebuilt = process.env.MAPI_HYDRA_PREBUILT_DIR;
    const script = 'scripts/prepare-hydra-closed-bootstrap.mjs';
    const run = (input, output) => spawnSync(process.execPath, [script, pair, manifest, input, output], { encoding: 'utf8', timeout: 30000 });
    const existing = resolve(parent, 'existing'); await mkdir(existing); await writeFile(resolve(existing, 'sentinel'), 'unchanged');
    const overwrite = run(prebuilt, existing);
    assert.notEqual(overwrite.status, 0); assert.equal(await readFile(resolve(existing, 'sentinel'), 'utf8'), 'unchanged');

    const forged = resolve(parent, 'forged'); await mkdir(forged);
    const source = JSON.parse(await readFile(resolve(prebuilt, 'issuer.jsonc')));
    source.env.staging.services[0].service = 'unexpected-worker';
    const bytes = Buffer.from(JSON.stringify(source)); await writeFile(resolve(forged, 'issuer.jsonc'), bytes);
    const receipt = JSON.parse(await readFile(resolve(prebuilt, 'prebuilt-receipt.json')));
    receipt.configs.issuer = createHash('sha256').update(bytes).digest('hex');
    await writeFile(resolve(forged, 'prebuilt-receipt.json'), JSON.stringify(receipt));
    const altered = run(forged, resolve(parent, 'unused'));
    assert.notEqual(altered.status, 0); assert.match(altered.stderr, /prebuilt config differs from candidate/);
  } finally { await rm(parent, { recursive: true, force: true }); }
});
