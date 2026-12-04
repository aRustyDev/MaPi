// Assemble only the signed qualification evidence and manifest-selected files.
// The resulting directory is suitable for a same-run artifact, after review.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, lstat, mkdir, readFile, rm } from 'node:fs/promises';
import { constants } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const files = ['worker/generated/nextgen.wasm', 'worker/generated/baseline.json', 'worker/assets/zitadel-login.mjs',
  '.mapi/hydra-issuer/issuer.wasm', 'worker/app.js', 'src/workers/hydra-issuer/worker.js',
  'src/workers/hydra-issuer/wrangler.app-isolated.jsonc', 'src/workers/hydra-issuer/wrangler.jsonc',
  'src/workers/hydra-issuer/wrangler.app-bootstrap.jsonc'];
const keys = (value, expected) => {
  assert.ok(value && typeof value === 'object' && !Array.isArray(value));
  assert.deepEqual(Object.keys(value).sort(), [...expected].sort());
};
const digest = value => assert.match(value, /^[a-f0-9]{64}$/);

export function bundlePaths(manifest, selection, receipt, policy) {
  keys(manifest, ['format', 'inputs', 'toolchain', 'artifacts', 'packages']);
  assert.equal(manifest.format, 'mapi-hydra-candidate-v1');
  const inputDigests = ['issuerTreeSha256', 'ingressTreeSha256', 'nextgenOverlaySha256', 'nextgenPatchSha256',
    'nextgenBuildScriptSha256', 'loginAssetBuildScriptSha256', 'packageLockSha256', 'servicePairBuildScriptSha256',
    'pairSizeScriptSha256', 'baseCandidateManifestSha256', 'qualificationPreparationSha256'];
  keys(manifest.inputs, ['hydraSourcePin', 'nextgenSourcePin', ...inputDigests, 'qualificationOrigin']);
  for (const key of inputDigests) digest(manifest.inputs[key]);
  for (const key of ['hydraSourcePin', 'nextgenSourcePin']) assert.match(manifest.inputs[key], /^[a-f0-9]{40}$/);
  const origin = new URL(manifest.inputs.qualificationOrigin);
  assert.equal(origin.protocol, 'https:'); assert.equal(origin.origin, manifest.inputs.qualificationOrigin);
  keys(manifest.toolchain, ['node', 'wrangler', 'workerd', 'declaredGo', 'declaredGarble', 'declaredBinaryen', 'compatibilityDate']);
  for (const value of Object.values(manifest.toolchain)) assert.match(value, /^(?:v|go)?[0-9]+(?:[.\-][0-9]+)*$/);
  keys(manifest.artifacts, ['Nextgen Wasm', 'Nextgen baseline', 'Login asset', 'Issuer Wasm', 'App source', 'Issuer source', 'App config', 'Issuer config', 'Bootstrap config']);
  for (const value of Object.values(manifest.artifacts)) digest(value);
  keys(manifest.packages, ['issuer', 'app', 'app-bootstrap']);
  const paths = [...files];
  for (const label of ['issuer', 'app', 'app-bootstrap']) {
    const p = manifest.packages[label]; keys(p, ['reportedKiB', 'gzipKiB', 'minimumHeadroomBytes', 'modules']);
    for (const k of ['reportedKiB', 'gzipKiB', 'minimumHeadroomBytes']) assert.ok(Number.isFinite(p[k]) && p[k] >= 0);
    assert.ok(p.modules && typeof p.modules === 'object' && !Array.isArray(p.modules));
    const names = Object.keys(p.modules);
    assert.equal(names.length, 2);
    assert.ok(names.includes(label === 'issuer' ? 'worker.js' : 'app.js'));
    assert.equal(names.filter(name => new RegExp(`^[a-f0-9]{40}-${label === 'issuer' ? 'issuer' : 'nextgen'}\\.wasm$`).test(name)).length, 1);
    for (const name of names) { digest(p.modules[name]); paths.push(`bundle-${label}/${name}`); }
  }
  keys(selection, ['format', 'candidateManifestSha256', 'wrapperSha256', 'runnerSha256', 'snapshotSha256', 'verificationInputsSha256', 'verifierSha256', 'identitySha256']);
  keys(receipt, ['result', 'candidateManifestSha256', 'wrapperSha256', 'runnerSha256', 'snapshotSha256', 'verificationInputsSha256', 'identitySha256', 'concurrentRefresh', 'largeGrantRevocation', 'scope']);
  keys(policy, ['format', 'gateSha256', 'selectionKeySpkiBase64', 'receiptKeySpkiBase64']);
  return paths;
}

async function regularWithoutSymlinks(path) {
  const absolute = resolve(path); let part = sep;
  for (const name of absolute.split(sep).filter(Boolean)) {
    part = join(part, name);
    const stat = await lstat(part);
    assert.ok(!stat.isSymbolicLink());
    if (part === absolute) assert.ok(stat.isFile()); else assert.ok(stat.isDirectory());
  }
}

function verify(args) {
  const child = spawnSync(process.execPath, ['scripts/verify-signed-hydra-evidence.mjs', ...args], {
    encoding: 'utf8', timeout: 120000, env: { PATH: process.env.PATH, MAPI_HYDRA_TRUST_POLICY_SHA256: process.env.MAPI_HYDRA_TRUST_POLICY_SHA256 },
  });
  assert.equal(child.status, 0, 'signed evidence verification failed');
}

export async function prepare(args) {
  assert.equal(args.length, 8); assert.ok(args.every(x => x && isAbsolute(x)));
  const [pair, candidate, selection, selectionSig, receipt, receiptSig, policy, output] = args.map(x => resolve(x));
  const withinPair = relative(pair, output);
  assert.ok(withinPair.startsWith(`..${sep}`) || withinPair === '..' || isAbsolute(withinPair), 'output must be outside retained pair');
  const sources = [candidate, selection, selectionSig, receipt, receiptSig, policy];
  await Promise.all(sources.map(regularWithoutSymlinks));
  verify([pair, ...sources]);
  const metadata = await Promise.all([candidate, selection, receipt, policy].map(path => readFile(path)));
  const paths = bundlePaths(...metadata.map(bytes => JSON.parse(bytes)));
  for (const path of paths) await regularWithoutSymlinks(join(pair, path));
  // mkdir fails for an existing output; only a directory created here is removed.
  await mkdir(output, { mode: 0o700 });
  try {
    const names = ['candidate.json', 'selection.json', 'selection.sig', 'receipt.json', 'receipt.sig', 'policy.json'];
    for (let i = 0; i < sources.length; i++) await copyFile(sources[i], join(output, names[i]), constants.COPYFILE_EXCL);
    for (const path of paths) {
      const dest = join(output, 'pair', path); await mkdir(dirname(dest), { recursive: true, mode: 0o700 });
      await copyFile(join(pair, path), dest, constants.COPYFILE_EXCL);
    }
    // Reject changes between metadata validation and copy, and reverify staged bytes.
    for (let i = 0; i < metadata.length; i++) {
      const name = ['candidate.json', 'selection.json', 'receipt.json', 'policy.json'][i];
      assert.deepEqual(await readFile(join(output, name)), metadata[i]);
    }
    verify([join(output, 'pair'), ...names.map(name => join(output, name))]);
  } catch (error) { await rm(output, { recursive: true, force: true }); throw error; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { await prepare(process.argv.slice(2)); console.log('Curated Hydra evidence bundle verified.'); }
  catch { console.error('Hydra evidence bundle preparation failed; details suppressed.'); process.exitCode = 1; }
}
