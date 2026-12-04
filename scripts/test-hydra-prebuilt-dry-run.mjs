// Local-only experiment: can Wrangler package the retained prebuilt modules
// without rebundling? This is not a deployment script or hosted attestation.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { isAbsolute, resolve } from 'node:path';
import { assertMatchingCandidate, sha256 } from '../src/workers/hydra-issuer/candidate-manifest.mjs';
import { uploadHeadroom } from '../src/workers/hydra-issuer/upload-size.mjs';

const pair = process.env.MAPI_HYDRA_TEST_PAIR_DIR, manifestPath = process.env.MAPI_HYDRA_CANDIDATE_MANIFEST;
if (!pair || !isAbsolute(pair) || !manifestPath || !isAbsolute(manifestPath)) throw new Error('absolute retained pair and manifest paths required');
const manifest = JSON.parse(await readFile(manifestPath)); assertMatchingCandidate(manifest, manifest);
assert.equal(process.version, manifest.toolchain.node, 'Node version mismatch');
assert.equal(JSON.parse(await readFile('node_modules/wrangler/package.json')).version, manifest.toolchain.wrangler, 'Wrangler version mismatch');
assert.equal(JSON.parse(await readFile('node_modules/workerd/package.json')).version, manifest.toolchain.workerd, 'workerd version mismatch');
const retained = process.env.MAPI_HYDRA_PREBUILT_DIR;
if (retained && (!isAbsolute(retained) || resolve(retained) === resolve(pair) || resolve(pair).startsWith(resolve(retained) + '/') || resolve(retained).startsWith(resolve(pair) + '/'))) throw new Error('prebuilt output must be a new absolute directory separate from the pair');
const tmp = retained ? resolve(retained) : await mkdtemp(resolve(tmpdir(), 'mapi-hydra-prebuilt-'));
if (retained) await mkdir(tmp, { mode: 0o700 });
try {
  const emptyEnv = resolve(tmp, 'empty.env'); await writeFile(emptyEnv, '');
  const receipt = { format: 'mapi-hydra-prebuilt-dry-run-v1', candidateManifestSha256: await sha256(manifestPath), testScriptSha256: await sha256('scripts/test-hydra-prebuilt-dry-run.mjs'), configs: {}, packages: {} };
  assert.equal(await sha256(resolve(pair, 'worker/assets/zitadel-login.mjs')), manifest.artifacts['Login asset'], 'login asset differs');
  for (const [label, file, entry] of [['issuer', 'wrangler.jsonc', 'worker.js'], ['app', 'wrangler.app-isolated.jsonc', 'app.js'], ['app-bootstrap', 'wrangler.app-bootstrap.jsonc', 'app.js']]) {
    const sourceConfig = resolve(pair, 'src/workers/hydra-issuer', file);
    const artifact = label === 'issuer' ? 'Issuer config' : label === 'app' ? 'App config' : 'Bootstrap config';
    assert.equal(await sha256(sourceConfig), manifest.artifacts[artifact], `${label} source config mismatch`);
    const config = JSON.parse(await readFile(sourceConfig));
    config.main = resolve(pair, `bundle-${label}`, entry);
    config.no_bundle = true;
    if (config.assets) config.assets.directory = resolve(pair, 'worker/assets');
    if (config.env.staging.assets) config.env.staging.assets.directory = resolve(pair, 'worker/assets');
    const target = resolve(tmp, `${label}.jsonc`), bundle = resolve(tmp, `bundle-${label}`);
    await writeFile(target, JSON.stringify(config));
    receipt.configs[label] = await sha256(target);
    const result = spawnSync(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'deploy', '--config', target, '--env', 'staging', '--env-file', emptyEnv, '--dry-run', '--outdir', bundle], {
      encoding: 'utf8', timeout: 120000, maxBuffer: 4 * 1024 * 1024,
      env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: resolve(tmp, `${label}.log`), NO_COLOR: '1' },
    });
    if (result.status !== 0) throw new Error(`${label} no-bundle dry run failed; Wrangler output suppressed`);
    const size = uploadHeadroom((result.stdout ?? '') + (result.stderr ?? ''));
    const names = (await readdir(bundle, { withFileTypes: true })).filter(x => x.isFile() && x.name !== 'README.md' && !x.name.endsWith('.map')).map(x => x.name).sort();
    const expected = manifest.packages[label].modules;
    assert.deepEqual(names, Object.keys(expected).sort(), `${label} module names differ`);
    for (const name of names) assert.equal(await sha256(resolve(bundle, name)), expected[name], `${label} module bytes differ`);
    receipt.packages[label] = { reportedKiB: size.reportedKiB, minimumHeadroomBytes: size.minimumHeadroomBytes, modules: expected };
    console.log(`${label}: prebuilt modules matched; ${size.reportedKiB} KiB, minimum headroom ${size.minimumHeadroomBytes} bytes`);
  }
  assert.equal(await sha256(manifestPath), receipt.candidateManifestSha256, 'candidate manifest changed during dry runs');
  assert.equal(await sha256('scripts/test-hydra-prebuilt-dry-run.mjs'), receipt.testScriptSha256, 'test script changed during dry runs');
  assert.equal(await sha256(resolve(pair, 'worker/assets/zitadel-login.mjs')), manifest.artifacts['Login asset'], 'login asset changed during dry runs');
  await writeFile(resolve(tmp, 'prebuilt-receipt.json'), `${JSON.stringify(receipt, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
  console.log(`No-bundle dry runs passed; receipt SHA-256 ${await sha256(resolve(tmp, 'prebuilt-receipt.json'))}; no deployment occurred.`);
} finally {
  if (retained) console.log('Retained prebuilt output; inspect manually if the command failed.');
  else await rm(tmp, { recursive: true, force: true });
}
