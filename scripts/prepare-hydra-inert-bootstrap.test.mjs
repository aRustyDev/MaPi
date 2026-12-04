import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

test('inert preparation rejects existing output and changed issuer configuration', {
  skip: !process.env.MAPI_HYDRA_PREBUILT_PAIR || !process.env.MAPI_HYDRA_CANDIDATE_MANIFEST,
}, async () => {
  const parent = await mkdtemp(resolve(tmpdir(), 'hydra-inert-prepare-test-'));
  try {
    const pair = process.env.MAPI_HYDRA_PREBUILT_PAIR, manifest = process.env.MAPI_HYDRA_CANDIDATE_MANIFEST;
    const run = (source, out) => spawnSync(process.execPath, ['scripts/prepare-hydra-inert-bootstrap.mjs', source, manifest, out], { encoding: 'utf8', timeout: 30000 });
    const existing = resolve(parent, 'existing'); await mkdir(existing); await writeFile(resolve(existing, 'sentinel'), 'unchanged');
    assert.notEqual(run(pair, existing).status, 0); assert.equal(await readFile(resolve(existing, 'sentinel'), 'utf8'), 'unchanged');
    const forged = resolve(parent, 'forged'), sourcePath = resolve(forged, 'src/workers/hydra-issuer/wrangler.jsonc');
    await mkdir(resolve(forged, 'src/workers/hydra-issuer'), { recursive: true });
    const config = JSON.parse(await readFile(resolve(pair, 'src/workers/hydra-issuer/wrangler.jsonc')));
    config.env.staging.name = 'unexpected-worker'; await writeFile(sourcePath, JSON.stringify(config));
    const changed = run(forged, resolve(parent, 'unused'));
    assert.notEqual(changed.status, 0); assert.match(changed.stderr, /candidate config mismatch/);
  } finally { await rm(parent, { recursive: true, force: true }); }
});
