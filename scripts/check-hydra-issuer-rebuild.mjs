// Rebuild the selected issuer twice from clean pinned source archives. This is
// same-host evidence, not an independent builder or hosted-version attestation.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, resolve } from 'node:path';
import { assertMatchingCandidate, sha256, treeDigest } from '../src/workers/hydra-issuer/candidate-manifest.mjs';

let phase = 'configuration', temporary;
try {
  const e = process.env, root = process.cwd();
  const required = ['MAPI_HYDRA_CANDIDATE_MANIFEST', 'MAPI_HYDRA_PREBUILT_PAIR', 'HYDRA_SOURCE', 'MAPI_HYDRA_GO_BIN', 'MAPI_HYDRA_GARBLE', 'MAPI_HYDRA_WASM_OPT'];
  if (!required.every(key => e[key] && isAbsolute(e[key]))) throw Error('absolute inputs required');
  const manifestPath = e.MAPI_HYDRA_CANDIDATE_MANIFEST, manifest = JSON.parse(await readFile(manifestPath));
  assertMatchingCandidate(manifest, manifest);
  assert.equal(manifest.inputs.hydraSourcePin, '0b84568fffccf151dc5e6c7955fdfb738555bf4b');
  assert.equal(process.version, manifest.toolchain.node);
  const candidateHash = await sha256(manifestPath), scriptHash = await sha256('scripts/check-hydra-issuer-rebuild.mjs');
  const buildScriptHash = await sha256('src/workers/hydra-issuer/build.sh');
  const retainedWasm = resolve(e.MAPI_HYDRA_PREBUILT_PAIR, '.mapi/hydra-issuer/issuer.wasm');
  const modules = manifest.packages.issuer.modules;
  assert.equal(await sha256(retainedWasm), manifest.artifacts['Issuer Wasm']);
  const wasmNames = Object.keys(modules).filter(name => name.endsWith('.wasm'));
  assert.equal(wasmNames.length, 1); assert.match(wasmNames[0], /^[A-Za-z0-9._-]+\.wasm$/);
  assert.equal(modules[wasmNames[0]], manifest.artifacts['Issuer Wasm']);
  const packagedWasm = resolve(e.MAPI_HYDRA_PREBUILT_PAIR, 'bundle-issuer', wasmNames[0]);
  assert.equal(await sha256(packagedWasm), manifest.artifacts['Issuer Wasm']);
  const toolHashes = { go: await sha256(e.MAPI_HYDRA_GO_BIN), garble: await sha256(e.MAPI_HYDRA_GARBLE), binaryen: await sha256(e.MAPI_HYDRA_WASM_OPT) };
  const inspect = (cmd, args) => {
    const p = spawnSync(cmd, args, { encoding: 'utf8', timeout: 30000, maxBuffer: 2 * 1024 * 1024 });
    if (p.status !== 0) throw Error('tool inspection failed'); return p.stdout;
  };
  assert.match(inspect(e.MAPI_HYDRA_GO_BIN, ['version']), /^go version go1\.26\.9 /);
  assert.match(inspect(e.MAPI_HYDRA_GARBLE, ['version']), /mvdan\.cc\/garble v0\.17\.0/);
  assert.match(inspect(e.MAPI_HYDRA_WASM_OPT, ['--version']), /version 133/);
  assert.equal(inspect('git', ['-C', e.HYDRA_SOURCE, 'rev-parse', `${manifest.inputs.hydraSourcePin}^{commit}`]).trim(), manifest.inputs.hydraSourcePin);
  const checkInputs = async () => {
    assert.equal(await sha256(manifestPath), candidateHash);
    assert.equal(await treeDigest(root, ['src/workers/hydra-issuer', 'src/experiments/hydra-sqlite-do']), manifest.inputs.issuerTreeSha256);
    assert.equal(await treeDigest(root, ['upstream/overlay']), manifest.inputs.nextgenOverlaySha256);
    assert.equal(await sha256(retainedWasm), manifest.artifacts['Issuer Wasm']);
    assert.equal(await sha256(packagedWasm), manifest.artifacts['Issuer Wasm']);
    assert.equal(await sha256('scripts/check-hydra-issuer-rebuild.mjs'), scriptHash);
    assert.equal(await sha256('src/workers/hydra-issuer/build.sh'), buildScriptHash);
    for (const [key, path] of [['go', e.MAPI_HYDRA_GO_BIN], ['garble', e.MAPI_HYDRA_GARBLE], ['binaryen', e.MAPI_HYDRA_WASM_OPT]]) assert.equal(await sha256(path), toolHashes[key]);
  };
  await checkInputs(); temporary = await mkdtemp(resolve(tmpdir(), 'hydra-rebuild-check-'));
  const outputs = [];
  for (const label of ['first', 'second']) {
    phase = `${label} build`; console.log(`Starting ${label} clean-archive issuer build.`);
    const output = resolve(temporary, label);
    const env = { ...e, PATH: `${dirname(e.MAPI_HYDRA_GO_BIN)}:${e.PATH ?? ''}`, HYDRA_BUILD_DIR: output, GOPROXY: 'off', GOSUMDB: 'off' };
    const p = spawnSync('bash', ['src/workers/hydra-issuer/build.sh'], { cwd: root, env, encoding: 'utf8', timeout: 900000, maxBuffer: 2 * 1024 * 1024 });
    if (p.status !== 0) throw Error('build failed');
    const wasm = resolve(output, 'issuer.wasm'), bytes = await readFile(wasm), hash = await sha256(wasm);
    assert.equal(hash, manifest.artifacts['Issuer Wasm']);
    assert.deepEqual(bytes, await readFile(retainedWasm));
    outputs.push({ rawSha256: await sha256(resolve(output, 'issuer.raw.wasm')), wasmSha256: hash, bytes: bytes.length });
    await checkInputs();
  }
  assert.deepEqual(outputs[0], outputs[1]);
  console.log(JSON.stringify({ result: 'passed', candidateManifestSha256: candidateHash, hydraSourcePin: manifest.inputs.hydraSourcePin,
    issuerTreeSha256: manifest.inputs.issuerTreeSha256, overlayTreeSha256: manifest.inputs.nextgenOverlaySha256,
    buildScriptSha256: buildScriptHash, verifierSha256: scriptHash, toolSha256: toolHashes, output: outputs[0], builds: outputs.length,
    platform: `${process.platform}/${process.arch}`, networkDependencies: 'disabled', scope: 'same host and shared Go/Garble caches; not an independent build or hosted-version attestation' }));
} catch { console.error(`Hydra issuer rebuild check failed during ${phase}; process output suppressed.`); process.exitCode = 1; }
finally { if (temporary) await rm(temporary, { recursive: true, force: true }); }
