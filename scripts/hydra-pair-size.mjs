// Measure the explicitly selected isolated staging service pair without
// modifying generated user artifacts or performing a hosted deployment.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { isAbsolute, resolve } from 'node:path';
import { uploadHeadroom } from '../src/workers/hydra-issuer/upload-size.mjs';
import { sha256, treeDigest } from '../src/workers/hydra-issuer/candidate-manifest.mjs';

const root = process.cwd(), retained = process.env.MAPI_HYDRA_RETAIN_PAIR_DIR;
if (retained && (!isAbsolute(retained) || !process.env.MAPI_HYDRA_CANDIDATE_MANIFEST || resolve(retained) === root || root.startsWith(`${resolve(retained)}/`))) {
  throw new Error('Retained pair requires an absolute new directory outside the repository root and a candidate manifest path');
}
// A retained directory must not exist: never overwrite or delete caller data.
const dir = retained ? resolve(retained) : await mkdtemp(resolve(tmpdir(), 'mapi-hydra-pair-size-'));
if (retained) await mkdir(dir, { mode: 0o700 });
const digest = async path => createHash('sha256').update(await readFile(path)).digest('hex');
const manifest = {
  format: 'mapi-hydra-candidate-v1',
  // These are declared build inputs, not an attestation of a pre-existing issuer Wasm build.
  inputs: {
    hydraSourcePin: '0b84568fffccf151dc5e6c7955fdfb738555bf4b',
    nextgenSourcePin: 'b0b74cd4a198428ea9b82910c217259ffc62b65c',
    issuerTreeSha256: await treeDigest(root, ['src/workers/hydra-issuer', 'src/experiments/hydra-sqlite-do']),
    ingressTreeSha256: await treeDigest(root, ['worker']),
    nextgenOverlaySha256: await treeDigest(root, ['upstream/overlay']),
    nextgenPatchSha256: await sha256('upstream/audit-tracing.patch'),
    nextgenBuildScriptSha256: await sha256('scripts/build-nextgen-hydra-test.sh'),
    loginAssetBuildScriptSha256: await sha256('scripts/build-login-assets.mjs'),
    packageLockSha256: await sha256('package-lock.json'),
    servicePairBuildScriptSha256: await sha256('scripts/build-hydra-service-pair.mjs'),
    pairSizeScriptSha256: await sha256('scripts/hydra-pair-size.mjs'),
  },
  toolchain: {
    node: process.version,
    wrangler: JSON.parse(await readFile('node_modules/wrangler/package.json')).version,
    workerd: JSON.parse(await readFile('node_modules/workerd/package.json')).version,
    declaredGo: 'go1.26.9', declaredGarble: 'v0.17.0', declaredBinaryen: '133',
    compatibilityDate: '2026-11-18',
  },
  artifacts: {}, packages: {},
};
try {
  const built = spawnSync(process.execPath, ['scripts/build-hydra-service-pair.mjs', dir], { cwd: root, env: process.env, stdio: 'inherit', timeout: 300000 });
  if (built.status !== 0) throw new Error(`Isolated service-pair build failed: ${built.error?.message ?? built.status}`);
  const configDir = resolve(dir, 'src/workers/hydra-issuer');
  const issuerWasm = resolve(dir, '.mapi/hydra-issuer/issuer.wasm');
  const appConfig = resolve(configDir, 'wrangler.app-isolated.jsonc');
  const bootstrapConfig = resolve(configDir, 'wrangler.app-bootstrap.jsonc');
  const engineConfig = resolve(configDir, 'wrangler.jsonc');
  const emptyEnv = resolve(dir, 'empty.env'); await writeFile(emptyEnv, '');
  for (const [label, path] of [['Nextgen Wasm', resolve(dir, 'worker/generated/nextgen.wasm')], ['Nextgen baseline', resolve(dir, 'worker/generated/baseline.json')], ['Login asset', resolve(dir, 'worker/assets/zitadel-login.mjs')],
    ['Issuer Wasm', issuerWasm], ['App source', resolve(dir, 'worker/app.js')],
    ['Issuer source', resolve(configDir, 'worker.js')], ['App config', appConfig], ['Issuer config', engineConfig], ['Bootstrap config', bootstrapConfig]]) {
    manifest.artifacts[label] = await digest(path);
    console.log(`${label} SHA-256: ${manifest.artifacts[label]}`);
  }
  for (const [label, config] of [['issuer', engineConfig], ['app', appConfig], ['app-bootstrap', bootstrapConfig]]) {
    const result = spawnSync(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'deploy', '--config', config,
      '--env', 'staging', '--env-file', emptyEnv, '--dry-run', '--outdir', resolve(dir, `bundle-${label}`)], {
      cwd: root, encoding: 'utf8', timeout: 120000, maxBuffer: 4 * 1024 * 1024,
      env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: resolve(dir, `wrangler-${label}.log`), NO_COLOR: '1' },
    });
    const output = (result.stdout ?? '') + (result.stderr ?? '');
    console.log(`\n${label} staging dry run:`); process.stdout.write(output);
    if (result.status !== 0) throw new Error(`${label} dry run failed: ${result.error?.message ?? result.status}`);
    const size = uploadHeadroom(output);
    const gzip = /Total Upload:\s*[0-9.]+\s*KiB\s*\/\s*gzip:\s*([0-9.]+)\s*KiB/.exec(output);
    if (!gzip) throw new Error(`${label} dry run did not report gzip size`);
    const pkg = manifest.packages[label] = { reportedKiB: size.reportedKiB, gzipKiB: Number(gzip[1]), minimumHeadroomBytes: size.minimumHeadroomBytes, modules: {} };
    console.log(`${label} minimum 55 MiB headroom: ${size.minimumHeadroomBytes} bytes`);
    for (const entry of await readdir(resolve(dir, `bundle-${label}`), { withFileTypes: true })) {
      // README and source maps are dry-run sidecars, not uploaded by these configs.
      if (entry.isFile() && entry.name !== 'README.md' && !entry.name.endsWith('.map')) {
        pkg.modules[entry.name] = await digest(resolve(dir, `bundle-${label}`, entry.name));
        console.log(`${label} bundle ${entry.name} SHA-256: ${pkg.modules[entry.name]}`);
      }
    }
  }
  if (process.env.MAPI_HYDRA_CANDIDATE_MANIFEST) {
    if (manifest.inputs.issuerTreeSha256 !== await treeDigest(root, ['src/workers/hydra-issuer', 'src/experiments/hydra-sqlite-do']) ||
        manifest.inputs.ingressTreeSha256 !== await treeDigest(root, ['worker']) ||
        manifest.inputs.nextgenOverlaySha256 !== await treeDigest(root, ['upstream/overlay']) ||
        manifest.inputs.nextgenPatchSha256 !== await sha256('upstream/audit-tracing.patch') ||
        manifest.inputs.nextgenBuildScriptSha256 !== await sha256('scripts/build-nextgen-hydra-test.sh') ||
        manifest.inputs.loginAssetBuildScriptSha256 !== await sha256('scripts/build-login-assets.mjs') ||
        manifest.inputs.packageLockSha256 !== await sha256('package-lock.json') ||
        manifest.inputs.servicePairBuildScriptSha256 !== await sha256('scripts/build-hydra-service-pair.mjs') ||
        manifest.inputs.pairSizeScriptSha256 !== await sha256('scripts/hydra-pair-size.mjs')) {
      throw new Error('Source inputs changed during candidate capture; rerun the measurement');
    }
    await writeFile(resolve(process.env.MAPI_HYDRA_CANDIDATE_MANIFEST), `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx' });
    console.log('Candidate manifest written (local packaging evidence only).');
  }
} finally {
  if (retained) console.log('Retained pair directory; incomplete output requires caller inspection if the command failed.');
  else await rm(dir, { recursive: true, force: true });
}
