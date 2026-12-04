// Local-only packaging check. Never use real staging secrets in this test.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { isAbsolute, resolve } from 'node:path';
import { sha256, assertMatchingCandidate } from '../src/workers/hydra-issuer/candidate-manifest.mjs';
import { uploadHeadroom } from '../src/workers/hydra-issuer/upload-size.mjs';

let directory;
try {
  const pair = process.env.MAPI_HYDRA_TEST_PAIR_DIR, prebuilt = process.env.MAPI_HYDRA_PREBUILT_DIR;
  const candidate = process.env.MAPI_HYDRA_CANDIDATE_MANIFEST;
  assert.ok([pair, prebuilt, candidate].every(x => x && isAbsolute(x)), 'absolute inputs required');
  const manifestHash = await sha256(candidate), manifest = JSON.parse(await readFile(candidate));
  const receipt = JSON.parse(await readFile(resolve(prebuilt, 'prebuilt-receipt.json')));
  const config = resolve(prebuilt, 'issuer.jsonc');
  assertMatchingCandidate(manifest, manifest);
  assert.equal(receipt.candidateManifestSha256, manifestHash);
  assert.equal(await sha256(config), receipt.configs.issuer);
  assert.equal(await sha256(resolve(pair, 'src/workers/hydra-issuer/wrangler.jsonc')), manifest.artifacts['Issuer config']);
  assert.equal(process.version, manifest.toolchain.node);
  assert.equal(JSON.parse(await readFile('node_modules/wrangler/package.json')).version, manifest.toolchain.wrangler);
  assert.equal(JSON.parse(await readFile('node_modules/workerd/package.json')).version, manifest.toolchain.workerd);
  directory = await mkdtemp(resolve(tmpdir(), 'hydra-secret-dry-run-'));
  const secrets = { HYDRA_SYSTEM_SECRET: randomBytes(32).toString('hex'), HYDRA_COOKIE_SECRET: randomBytes(32).toString('hex') };
  const secretFile = resolve(directory, 'synthetic.json'), emptyEnv = resolve(directory, 'empty.env'), output = resolve(directory, 'bundle');
  await writeFile(secretFile, JSON.stringify(secrets), { mode: 0o600, flag: 'wx' });
  await writeFile(emptyEnv, '', { mode: 0o600, flag: 'wx' });
  const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: resolve(directory, 'wrangler.log'), NO_COLOR: '1' };
  delete env.HYDRA_SYSTEM_SECRET; delete env.HYDRA_COOKIE_SECRET;
  delete env.CLOUDFLARE_API_TOKEN; delete env.CLOUDFLARE_API_KEY; delete env.CLOUDFLARE_EMAIL;
  const run = spawnSync(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'deploy', '--config', config, '--env', 'staging',
    '--env-file', emptyEnv, '--secrets-file', secretFile, '--dry-run', '--outdir', output],
  { encoding: 'utf8', timeout: 120000, maxBuffer: 4 * 1024 * 1024, env });
  const log = `${run.stdout ?? ''}${run.stderr ?? ''}`;
  assert.equal(run.status, 0, 'dry run failed');
  for (const [name, value] of Object.entries(secrets)) {
    assert.ok(log.includes(name), 'secret binding name absent from dry run');
    assert.ok(!log.includes(value), 'synthetic secret leaked in dry-run output');
  }
  const size = uploadHeadroom(log), expected = manifest.packages.issuer.modules;
  const files = (await readdir(output, { withFileTypes: true })).filter(x => x.isFile() && x.name !== 'README.md' && !x.name.endsWith('.map')).map(x => x.name).sort();
  assert.deepEqual(files, Object.keys(expected).sort());
  for (const name of files) assert.equal(await sha256(resolve(output, name)), expected[name]);
  assert.equal(size.reportedKiB, receipt.packages.issuer.reportedKiB);
  assert.equal(await sha256(candidate), manifestHash);
  console.log(JSON.stringify({ result: 'passed', scope: 'local dry run with synthetic secrets', candidateManifestSha256: manifestHash,
    runnerSha256: await sha256('scripts/test-hydra-issuer-secret-dry-run.mjs'), issuerConfigSha256: await sha256(config),
    secretBindings: Object.keys(secrets).sort(), modulesMatched: true, reportedKiB: size.reportedKiB,
    minimumHeadroomBytes: size.minimumHeadroomBytes }));
} catch {
  console.error('Issuer secret packaging dry run failed; details suppressed.'); process.exitCode = 1;
} finally {
  if (directory) await rm(directory, { recursive: true, force: true });
}
