// Prepare a separate, reviewable qualification candidate from a retained pair.
// This performs only local dry runs; it never deploys or provisions secrets.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { isAbsolute, resolve, sep } from 'node:path';
import { assertMatchingCandidate, sha256, treeDigest } from '../src/workers/hydra-issuer/candidate-manifest.mjs';
import { uploadHeadroom } from '../src/workers/hydra-issuer/upload-size.mjs';

const [sourceArg, manifestArg, outputArg, origin] = process.argv.slice(2);
if (process.argv.length !== 6 || ![sourceArg, manifestArg, outputArg].every(x => x && isAbsolute(x))) throw new Error('usage: node scripts/prepare-hydra-qualification.mjs ABSOLUTE_PAIR ABSOLUTE_MANIFEST NEW_ABSOLUTE_OUTPUT HTTPS_ORIGIN');
const url = new URL(origin);
if (url.protocol !== 'https:' || url.origin !== origin || url.username || url.password || url.pathname !== '/' || url.search || url.hash || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw new Error('qualification origin must be canonical non-loopback HTTPS');
const root = process.cwd(), source = await realpath(sourceArg), output = resolve(outputArg);
if (output === root || root.startsWith(output + sep) || output === source || source.startsWith(output + sep) || output.startsWith(source + sep)) throw new Error('output overlaps source or contains repository');
const bytes = await readFile(manifestArg), manifest = JSON.parse(bytes);
assertMatchingCandidate(manifest, manifest);
assert.equal(process.version, manifest.toolchain.node, 'Node version mismatch');
assert.equal(JSON.parse(await readFile('node_modules/wrangler/package.json')).version, manifest.toolchain.wrangler, 'Wrangler version mismatch');
assert.equal(JSON.parse(await readFile('node_modules/workerd/package.json')).version, manifest.toolchain.workerd, 'workerd version mismatch');
const hex = data => createHash('sha256').update(data).digest('hex');
const initial = {
  issuer: await treeDigest(root, ['src/workers/hydra-issuer', 'src/experiments/hydra-sqlite-do']),
  app: await treeDigest(root, ['worker']),
  prepare: await sha256('scripts/prepare-hydra-qualification.mjs'),
};
assert.equal(initial.issuer, manifest.inputs.issuerTreeSha256, 'issuer source mismatch');
assert.equal(initial.app, manifest.inputs.ingressTreeSha256, 'app source mismatch');
async function checkBuildInputs() {
  for (const [field, path] of [['nextgenOverlaySha256', null], ['nextgenPatchSha256', 'upstream/audit-tracing.patch'], ['nextgenBuildScriptSha256', 'scripts/build-nextgen-hydra-test.sh'], ['loginAssetBuildScriptSha256', 'scripts/build-login-assets.mjs'], ['packageLockSha256', 'package-lock.json'], ['servicePairBuildScriptSha256', 'scripts/build-hydra-service-pair.mjs'], ['pairSizeScriptSha256', 'scripts/hydra-pair-size.mjs']]) {
    assert.equal(manifest.inputs[field], path ? await sha256(path) : await treeDigest(root, ['upstream/overlay']), `${field} mismatch`);
  }
}
await checkBuildInputs();
for (const path of ['worker', 'src/workers/hydra-issuer']) {
  const names = async base => (await readdir(resolve(base, path), { withFileTypes: true })).filter(x => x.isFile() && x.name.endsWith('.js')).map(x => x.name).sort();
  const expected = await names(root); assert.deepEqual(await names(source), expected, `${path} source set mismatch`);
  for (const name of expected) assert.equal(await sha256(resolve(source, path, name)), await sha256(resolve(root, path, name)), `${path} source mismatch`);
}
for (const name of ['schema.json', 'wasi.js', 'sql.js']) {
  const path = `src/experiments/hydra-sqlite-do/${name}`;
  assert.equal(await sha256(resolve(source, path)), await sha256(path), `${path} mismatch`);
}
const files = [['Nextgen Wasm', 'worker/generated/nextgen.wasm'], ['Nextgen baseline', 'worker/generated/baseline.json'], ['Login asset', 'worker/assets/zitadel-login.mjs'],
  ['Issuer Wasm', '.mapi/hydra-issuer/issuer.wasm'], ['App source', 'worker/app.js'], ['Issuer source', 'src/workers/hydra-issuer/worker.js'],
  ['App config', 'src/workers/hydra-issuer/wrangler.app-isolated.jsonc'], ['Issuer config', 'src/workers/hydra-issuer/wrangler.jsonc'], ['Bootstrap config', 'src/workers/hydra-issuer/wrangler.app-bootstrap.jsonc']];
for (const [label, path] of files) assert.equal(await sha256(resolve(source, path)), manifest.artifacts[label], `${label} mismatch`);
for (const label of ['issuer', 'app', 'app-bootstrap']) {
  const dir = resolve(source, `bundle-${label}`), names = (await readdir(dir, { withFileTypes: true })).filter(x => x.isFile() && x.name !== 'README.md' && !x.name.endsWith('.map')).map(x => x.name).sort();
  assert.deepEqual(names, Object.keys(manifest.packages[label].modules).sort(), `${label} module set mismatch`);
  for (const name of names) assert.equal(await sha256(resolve(dir, name)), manifest.packages[label].modules[name], `${label} module mismatch`);
}
// Refuse symlinks in the copied tree so no destination file can alias caller data.
async function noLinks(path) {
  for (const item of await readdir(path, { withFileTypes: true })) {
    if (item.isSymbolicLink() || (!item.isFile() && !item.isDirectory())) throw new Error('unsupported pair entry');
    if (item.isDirectory()) await noLinks(resolve(path, item.name));
  }
}
for (const path of ['worker', 'src', '.mapi']) await noLinks(resolve(source, path));
await mkdir(output, { mode: 0o700 });
const actualOutput = await realpath(output);
if (actualOutput === source || actualOutput.startsWith(source + sep) || source.startsWith(actualOutput + sep) || root === actualOutput || root.startsWith(actualOutput + sep)) throw new Error('resolved output overlaps source or contains repository');
for (const path of ['worker', 'src', '.mapi']) await cp(resolve(source, path), resolve(output, path), { recursive: true, errorOnExist: true });
const configDir = resolve(output, 'src/workers/hydra-issuer');
for (const [filename, label] of [['wrangler.app-isolated.jsonc', 'App config'], ['wrangler.jsonc', 'Issuer config'], ['wrangler.app-bootstrap.jsonc', 'Bootstrap config']]) {
  const path = resolve(configDir, filename), config = JSON.parse(await readFile(path));
  if (label === 'Issuer config') {
    assert.equal(config.env.staging.vars.MAPI_HYDRA_CANDIDATE_ENABLED, '0');
    config.env.staging.vars.MAPI_HYDRA_CANDIDATE_ENABLED = '1';
  } else {
    assert.equal(config.env.staging.vars.MAPI_HYDRA_ENABLED, '0');
    config.env.staging.vars.MAPI_APP_ORIGIN = origin;
    if (label === 'App config') config.env.staging.vars.MAPI_HYDRA_ENABLED = '1';
  }
  await writeFile(path, `${JSON.stringify(config, null, 2)}\n`);
  manifest.artifacts[label] = await sha256(path);
}
manifest.inputs.baseCandidateManifestSha256 = hex(bytes);
manifest.inputs.qualificationPreparationSha256 = initial.prepare;
manifest.inputs.qualificationOrigin = origin;
const emptyEnv = resolve(output, 'empty.env'); await writeFile(emptyEnv, '', { flag: 'wx' });
for (const [label, name] of [['issuer', 'wrangler.jsonc'], ['app', 'wrangler.app-isolated.jsonc'], ['app-bootstrap', 'wrangler.app-bootstrap.jsonc']]) {
  const bundle = resolve(output, `bundle-${label}`);
  const result = spawnSync(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'deploy', '--config', resolve(configDir, name), '--env', 'staging', '--env-file', emptyEnv, '--dry-run', '--outdir', bundle], {
    cwd: root, encoding: 'utf8', timeout: 120000, maxBuffer: 4 * 1024 * 1024,
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: resolve(output, `wrangler-${label}.log`), NO_COLOR: '1' },
  });
  if (result.status !== 0) throw new Error(`${label} dry run failed`);
  const text = (result.stdout ?? '') + (result.stderr ?? ''), size = uploadHeadroom(text);
  const gzip = /Total Upload:\s*[0-9.]+\s*KiB\s*\/\s*gzip:\s*([0-9.]+)\s*KiB/.exec(text);
  if (!gzip) throw new Error(`${label} dry run missing size`);
  const names = (await readdir(bundle, { withFileTypes: true })).filter(x => x.isFile() && x.name !== 'README.md' && !x.name.endsWith('.map')).map(x => x.name).sort();
  const expected = manifest.packages[label].modules;
  assert.deepEqual(names, Object.keys(expected).sort(), `${label} rebuilt module set differs`);
  for (const name of names) assert.equal(await sha256(resolve(bundle, name)), expected[name], `${label} rebuilt module differs`);
  manifest.packages[label] = { reportedKiB: size.reportedKiB, gzipKiB: Number(gzip[1]), minimumHeadroomBytes: size.minimumHeadroomBytes, modules: expected };
  console.log(`${label}: ${size.reportedKiB} KiB, minimum headroom ${size.minimumHeadroomBytes} bytes; modules match base`);
}
assert.equal(await treeDigest(root, ['src/workers/hydra-issuer', 'src/experiments/hydra-sqlite-do']), initial.issuer, 'issuer source changed during preparation');
assert.equal(await treeDigest(root, ['worker']), initial.app, 'app source changed during preparation');
assert.equal(await sha256('scripts/prepare-hydra-qualification.mjs'), initial.prepare, 'preparation script changed');
await checkBuildInputs();
for (const [label, path] of files) assert.equal(await sha256(resolve(output, path)), manifest.artifacts[label], `${label} changed during preparation`);
assertMatchingCandidate(manifest, manifest);
await writeFile(resolve(output, 'candidate.json'), `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
console.log(`Prepared local qualification candidate; manifest SHA-256 ${await sha256(resolve(output, 'candidate.json'))}. No deployment occurred.`);
