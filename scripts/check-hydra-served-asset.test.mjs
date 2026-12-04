import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import test from 'node:test';

test('served asset check accepts matching bytes and fails closed on bad origin, body or status', async () => {
  const dir = await mkdtemp(resolve(tmpdir(), 'hydra-asset-test-'));
  try {
    const manifest = JSON.parse(await readFile('docs/src/reports/hydra-retained-candidate.json'));
    manifest.artifacts['Login asset'] = createHash('sha256').update('synthetic asset').digest('hex');
    const candidate = resolve(dir, 'candidate.json'), mock = resolve(dir, 'mock.mjs');
    await writeFile(candidate, JSON.stringify(manifest));
    await writeFile(mock, `globalThis.fetch = async (url, options) => {\n if (url !== 'https://issuer.example.test/zitadel-login.mjs' || options.redirect !== 'error') throw Error('unexpected request');\n return new Response(process.env.TEST_BAD === '1' ? 'wrong bytes' : 'synthetic asset', {status:process.env.TEST_STATUS === '1' ? 404 : 200});\n};\n`);
    const env = { PATH: process.env.PATH, NODE_OPTIONS: `--import=${mock}`, MAPI_HYDRA_REMOTE_TEST: '1', MAPI_HYDRA_ORIGIN: 'https://issuer.example.test', MAPI_HYDRA_CANDIDATE_MANIFEST: candidate };
    const run = overrides => spawnSync(process.execPath, ['scripts/check-hydra-served-asset.mjs'], { env: { ...env, ...overrides }, encoding: 'utf8', timeout: 10000 });
    const match = run({}); assert.equal(match.status, 0, match.stderr); assert.equal(JSON.parse(match.stdout).bytes, 15);
    for (const overrides of [{ TEST_BAD: '1' }, { TEST_STATUS: '1' }, { MAPI_HYDRA_ORIGIN: 'http://issuer.example.test' }, { MAPI_HYDRA_REMOTE_TEST: '0' }]) {
      assert.equal(run(overrides).status, 1);
    }
    manifest.inputs.qualificationOrigin = 'https://other.example.test';
    await writeFile(candidate, JSON.stringify(manifest));
    assert.equal(run({}).status, 1);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
