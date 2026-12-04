// Prepare a review-only, no-bundle issuer bootstrap. This never deploys and
// cannot establish namespace freshness or that no private caller can invoke it.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { isAbsolute, resolve, sep } from 'node:path';
import { assertMatchingCandidate, sha256 } from '../src/workers/hydra-issuer/candidate-manifest.mjs';
import { uploadHeadroom } from '../src/workers/hydra-issuer/upload-size.mjs';

const [pair, manifestPath, prebuiltDir, outputArg] = process.argv.slice(2);
if (process.argv.length !== 6 || ![pair, manifestPath, prebuiltDir, outputArg].every(x => x && isAbsolute(x))) throw Error('absolute pair, manifest, prebuilt and new output paths required');
const source = await realpath(pair), prebuilt = await realpath(prebuiltDir), output = resolve(outputArg), root = process.cwd();
for (const path of [source, prebuilt, root]) if (output === path || output.startsWith(path + sep) && path !== root || path.startsWith(output + sep)) throw Error('output overlaps inputs or contains repository');
const manifestBytes = await readFile(manifestPath), manifest = JSON.parse(manifestBytes); assertMatchingCandidate(manifest, manifest);
const scriptHash = await sha256('scripts/prepare-hydra-closed-bootstrap.mjs');
assert.equal(process.version, manifest.toolchain.node, 'Node version mismatch');
assert.equal(JSON.parse(await readFile('node_modules/wrangler/package.json')).version, manifest.toolchain.wrangler, 'Wrangler version mismatch');
const candidateHash = await sha256(manifestPath), receiptPath = resolve(prebuilt, 'prebuilt-receipt.json');
const receiptHash = await sha256(receiptPath), receipt = JSON.parse(await readFile(receiptPath));
assert.equal(receipt.candidateManifestSha256, candidateHash, 'prebuilt receipt does not match candidate');
const sourcePath = resolve(prebuilt, 'issuer.jsonc'), sourceHash = await sha256(sourcePath);
assert.equal(sourceHash, receipt.configs.issuer, 'prebuilt issuer config mismatch');
const candidateConfigPath = resolve(source, 'src/workers/hydra-issuer/wrangler.jsonc');
assert.equal(await sha256(candidateConfigPath), manifest.artifacts['Issuer config']);
const config = JSON.parse(await readFile(sourcePath));
const expectedConfig = JSON.parse(await readFile(candidateConfigPath));
expectedConfig.main = resolve(source, 'bundle-issuer/worker.js'); expectedConfig.no_bundle = true;
assert.deepEqual(config, expectedConfig, 'prebuilt config differs from candidate');
assert.equal(config.no_bundle, true); assert.equal(config.main, resolve(source, 'bundle-issuer/worker.js'));
assert.equal(config.env.staging.vars.MAPI_HYDRA_CANDIDATE_ENABLED, '1');
assert.equal(config.env.staging.vars.MAPI_HYDRA_NEW_ISOLATED_NAMESPACE, '1');
assert.deepEqual(config.env.staging.migrations, [{ tag: 'v1', new_sqlite_classes: ['Issuer'] }]);
config.env.staging.vars.MAPI_HYDRA_CANDIDATE_ENABLED = '0';
config.env.staging.vars.MAPI_HYDRA_NEW_ISOLATED_NAMESPACE = '0';
await mkdir(output, { mode: 0o700 });
const actualOutput = await realpath(output);
for (const path of [source, prebuilt]) if (actualOutput === path || actualOutput.startsWith(path + sep) || path.startsWith(actualOutput + sep)) throw Error('resolved output overlaps input');
const configPath = resolve(output, 'issuer-closed.jsonc'), envPath = resolve(output, 'empty.env');
await writeFile(configPath, JSON.stringify(config), { flag: 'wx', mode: 0o600 });
await writeFile(envPath, '', { flag: 'wx', mode: 0o600 });
const outdir = resolve(output, 'bundle');
const run = spawnSync(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'deploy', '--config', configPath, '--env', 'staging', '--env-file', envPath, '--dry-run', '--outdir', outdir], {
  cwd: root, encoding: 'utf8', timeout: 120000, maxBuffer: 4 * 1024 * 1024,
  env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: resolve(output, 'wrangler.log'), NO_COLOR: '1' },
});
if (run.status !== 0) throw Error('closed issuer dry run failed; Wrangler output suppressed');
const size = uploadHeadroom((run.stdout ?? '') + (run.stderr ?? ''));
const expected = manifest.packages.issuer.modules;
const names = (await readdir(outdir, { withFileTypes: true })).filter(x => x.isFile() && x.name !== 'README.md' && !x.name.endsWith('.map')).map(x => x.name).sort();
assert.deepEqual(names, Object.keys(expected).sort(), 'closed issuer module set mismatch');
for (const name of names) {
  assert.equal(await sha256(resolve(source, 'bundle-issuer', name)), expected[name], 'retained module changed');
  assert.equal(await sha256(resolve(outdir, name)), expected[name], 'dry-run module changed');
}
assert.equal(await sha256(manifestPath), candidateHash, 'candidate changed during dry run');
assert.equal(await sha256(sourcePath), sourceHash, 'prebuilt issuer config changed during dry run');
assert.equal(await sha256(receiptPath), receiptHash, 'prebuilt receipt changed during dry run');
assert.equal(await sha256(candidateConfigPath), manifest.artifacts['Issuer config'], 'candidate issuer config changed during dry run');
assert.equal(await sha256('scripts/prepare-hydra-closed-bootstrap.mjs'), scriptHash, 'preparation script changed');
const result = { format: 'mapi-hydra-closed-bootstrap-v1', candidateManifestSha256: candidateHash, prebuiltReceiptSha256: receiptHash,
  issuerSourceConfigSha256: sourceHash, closedIssuerConfigSha256: await sha256(configPath), preparationScriptSha256: scriptHash,
  issuerReportedKiB: size.reportedKiB, minimumHeadroomBytes: size.minimumHeadroomBytes, modules: expected,
  scope: 'local dry run only; not a deployment, namespace-freshness proof, or old-event drain' };
await writeFile(resolve(output, 'closed-bootstrap-receipt.json'), `${JSON.stringify(result, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
console.log(JSON.stringify({ result: 'prepared', candidateManifestSha256: candidateHash, closedIssuerConfigSha256: result.closedIssuerConfigSha256,
  receiptSha256: await sha256(resolve(output, 'closed-bootstrap-receipt.json')), issuerReportedKiB: size.reportedKiB, minimumHeadroomBytes: size.minimumHeadroomBytes }));
