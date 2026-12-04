// Reproduce the selected staging packages from a fresh pinned Nextgen build,
// a separately built issuer Wasm, and an explicit baseline source-date epoch.
// No deployment occurs. This is same-host, shared-cache evidence only.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, resolve } from 'node:path';
import { assertMatchingCandidate, sha256, treeDigest } from '../src/workers/hydra-issuer/candidate-manifest.mjs';
import { uploadHeadroom } from '../src/workers/hydra-issuer/upload-size.mjs';
import { packageInventory } from './hydra-package-inventory.mjs';
import { normalizeBaseline } from './normalize-hydra-baseline.mjs';

let phase = 'configuration', temporary;
try {
  const e = process.env, root = process.cwd();
  const required = ['MAPI_HYDRA_CANDIDATE_MANIFEST', 'MAPI_HYDRA_PREBUILT_PAIR', 'MAPI_NEXTGEN_SOURCE', 'MAPI_HYDRA_ISSUER_WASM', 'MAPI_HYDRA_GO_BIN'];
  if (!required.every(k => e[k] && isAbsolute(e[k])) || !e.MAPI_HYDRA_BASELINE_EPOCH) throw Error('missing absolute inputs');
  const manifestPath = e.MAPI_HYDRA_CANDIDATE_MANIFEST, pair = e.MAPI_HYDRA_PREBUILT_PAIR;
  const manifest = JSON.parse(await readFile(manifestPath)); assertMatchingCandidate(manifest, manifest);
  assert.equal(manifest.inputs.nextgenSourcePin, 'b0b74cd4a198428ea9b82910c217259ffc62b65c');
  assert.equal(process.version, manifest.toolchain.node);
  assert.equal(JSON.parse(await readFile('node_modules/wrangler/package.json')).version, manifest.toolchain.wrangler);
  assert.equal(JSON.parse(await readFile('node_modules/workerd/package.json')).version, manifest.toolchain.workerd);
  const candidateHash = await sha256(manifestPath), checkerHash = await sha256('scripts/check-hydra-pair-from-clean.mjs');
  const extraPaths = ['scripts/normalize-hydra-baseline.mjs', 'scripts/baseline.mjs', 'scripts/hydra-package-inventory.mjs'];
  const extra = Object.fromEntries(await Promise.all(extraPaths.map(async p => [p, await sha256(p)])));
  const goHash = await sha256(e.MAPI_HYDRA_GO_BIN);
  const inspect = (cmd, args) => { const p = spawnSync(cmd, args, { encoding: 'utf8', timeout: 30000, maxBuffer: 1024 * 1024 }); if (p.status !== 0) throw Error('tool inspection failed'); return p.stdout; };
  assert.match(inspect(e.MAPI_HYDRA_GO_BIN, ['version']), /^go version go1\.26\.9 /);
  assert.equal(inspect('git', ['-C', e.MAPI_NEXTGEN_SOURCE, 'rev-parse', `${manifest.inputs.nextgenSourcePin}^{commit}`]).trim(), manifest.inputs.nextgenSourcePin);
  const configs = [['issuer', 'wrangler.jsonc', 'Issuer config'], ['app', 'wrangler.app-isolated.jsonc', 'App config'], ['app-bootstrap', 'wrangler.app-bootstrap.jsonc', 'Bootstrap config']];
  const inputPaths = [['nextgenPatchSha256', 'upstream/audit-tracing.patch'], ['nextgenBuildScriptSha256', 'scripts/build-nextgen-hydra-test.sh'],
    ['loginAssetBuildScriptSha256', 'scripts/build-login-assets.mjs'], ['packageLockSha256', 'package-lock.json'],
    ['servicePairBuildScriptSha256', 'scripts/build-hydra-service-pair.mjs'], ['pairSizeScriptSha256', 'scripts/hydra-pair-size.mjs']];
  async function checkInputs() {
    assert.equal(await sha256(manifestPath), candidateHash);
    assert.equal(await treeDigest(root, ['src/workers/hydra-issuer', 'src/experiments/hydra-sqlite-do']), manifest.inputs.issuerTreeSha256);
    assert.equal(await treeDigest(root, ['worker']), manifest.inputs.ingressTreeSha256);
    assert.equal(await treeDigest(root, ['upstream/overlay']), manifest.inputs.nextgenOverlaySha256);
    for (const [key, path] of inputPaths) assert.equal(await sha256(path), manifest.inputs[key]);
    for (const [path, hash] of Object.entries(extra)) assert.equal(await sha256(path), hash);
    assert.equal(await sha256('scripts/check-hydra-pair-from-clean.mjs'), checkerHash);
    assert.equal(await sha256(e.MAPI_HYDRA_GO_BIN), goHash);
    assert.equal(await sha256(e.MAPI_HYDRA_ISSUER_WASM), manifest.artifacts['Issuer Wasm']);
    for (const [, name, label] of configs) assert.equal(await sha256(resolve(pair, 'src/workers/hydra-issuer', name)), manifest.artifacts[label]);
  }
  await checkInputs(); temporary = await mkdtemp(resolve(tmpdir(), 'hydra-clean-pair-check-'));
  const summaries = [];
  for (const label of ['first', 'second']) {
    phase = `${label} source build`; console.log(`Starting ${label} fresh Nextgen source build.`);
    const out = resolve(temporary, label), env = { ...e, PATH: `${dirname(e.MAPI_HYDRA_GO_BIN)}:${e.PATH ?? ''}`, GOPROXY: 'off', GOSUMDB: 'off' };
    const build = spawnSync(process.execPath, ['scripts/build-hydra-service-pair.mjs', out], { cwd: root, env, encoding: 'utf8', timeout: 360000, maxBuffer: 2 * 1024 * 1024 });
    if (build.status !== 0) throw Error('source build failed');
    const generated = resolve(out, 'worker/generated/baseline.json');
    const normalized = normalizeBaseline(await readFile(generated), e.MAPI_HYDRA_BASELINE_EPOCH);
    // This file was created in this invocation's fresh temporary directory.
    await writeFile(generated, normalized);
    for (const [artifact, path] of [['Nextgen Wasm', 'worker/generated/nextgen.wasm'], ['Nextgen baseline', 'worker/generated/baseline.json'],
      ['Login asset', 'worker/assets/zitadel-login.mjs'], ['Issuer Wasm', '.mapi/hydra-issuer/issuer.wasm']]) assert.equal(await sha256(resolve(out, path)), manifest.artifacts[artifact], `${artifact} mismatch`);
    const emptyEnv = resolve(out, 'empty.env'); await writeFile(emptyEnv, '', { flag: 'wx' });
    const packages = {};
    for (const [name, filename, configLabel] of configs) {
      phase = `${label} ${name} packaging`;
      const config = resolve(out, 'src/workers/hydra-issuer', filename);
      await copyFile(resolve(pair, 'src/workers/hydra-issuer', filename), config);
      assert.equal(await sha256(config), manifest.artifacts[configLabel]);
      const output = resolve(out, `bundle-${name}`);
      const run = spawnSync(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'deploy', '--config', config, '--env', 'staging', '--env-file', emptyEnv, '--dry-run', '--outdir', output], {
        cwd: root, encoding: 'utf8', timeout: 120000, maxBuffer: 4 * 1024 * 1024,
        env: { ...env, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: resolve(out, `wrangler-${name}.log`), NO_COLOR: '1' },
      });
      if (run.status !== 0) throw Error('dry run failed');
      const text = (run.stdout ?? '') + (run.stderr ?? ''), size = uploadHeadroom(text), expected = manifest.packages[name];
      const gzip = /Total Upload:\s*[0-9.]+\s*KiB\s*\/\s*gzip:\s*([0-9.]+)\s*KiB/.exec(text);
      if (!gzip) throw Error('gzip size missing');
      const inventory = await packageInventory(output);
      assert.deepEqual(inventory, expected.modules); assert.equal(size.reportedKiB, expected.reportedKiB);
      assert.equal(size.minimumHeadroomBytes, expected.minimumHeadroomBytes); assert.equal(Number(gzip[1]), expected.gzipKiB);
      packages[name] = { size: size.reportedKiB, modules: inventory };
    }
    summaries.push(packages); await checkInputs();
  }
  assert.deepEqual(summaries[0], summaries[1]);
  console.log(JSON.stringify({ result: 'passed', candidateManifestSha256: candidateHash, builds: summaries.length, baselineEpoch: e.MAPI_HYDRA_BASELINE_EPOCH,
    baselineSha256: manifest.artifacts['Nextgen baseline'], nextgenWasmSha256: manifest.artifacts['Nextgen Wasm'], assetSha256: manifest.artifacts['Login asset'],
    issuerWasmSha256: manifest.artifacts['Issuer Wasm'], sourceScriptsSha256: extra, checkerSha256: checkerHash, goExecutableSha256: goHash,
    packages: summaries[0], scope: 'same host and shared caches; issuer Wasm supplied separately; timestamp normalization is a build transformation; not hosted or independent-builder evidence' }));
} catch { console.error(`Hydra clean-pair check failed during ${phase}; process output suppressed.`); process.exitCode = 1; }
finally { if (temporary) await rm(temporary, { recursive: true, force: true }); }
