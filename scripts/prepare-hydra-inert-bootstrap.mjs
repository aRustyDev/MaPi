// Local dry run only. The generated config is a proposal, not permission to
// deploy or evidence that a namespace is new or a prior version cannot write.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { isAbsolute, resolve, sep } from 'node:path';
import { assertMatchingCandidate, sha256 } from '../src/workers/hydra-issuer/candidate-manifest.mjs';
import { uploadHeadroom } from '../src/workers/hydra-issuer/upload-size.mjs';

const [pairArg, manifestPath, outputArg] = process.argv.slice(2);
if (process.argv.length !== 5 || ![pairArg, manifestPath, outputArg].every(x => x && isAbsolute(x))) throw Error('absolute pair, manifest and new output paths required');
const pair = await realpath(pairArg), output = resolve(outputArg), root = process.cwd();
for (const path of [pair, root]) if (output === path || (path !== root && output.startsWith(path + sep)) || path.startsWith(output + sep)) throw Error('output overlaps inputs or contains repository');
const manifest = JSON.parse(await readFile(manifestPath)); assertMatchingCandidate(manifest, manifest);
const candidateHash = await sha256(manifestPath), configPath = resolve(pair, 'src/workers/hydra-issuer/wrangler.jsonc');
assert.equal(await sha256(configPath), manifest.artifacts['Issuer config'], 'candidate config mismatch');
assert.equal(process.version, manifest.toolchain.node, 'Node version mismatch');
assert.equal(JSON.parse(await readFile('node_modules/wrangler/package.json')).version, manifest.toolchain.wrangler, 'Wrangler version mismatch');
const source = JSON.parse(await readFile(configPath)), stage = source.env.staging;
assert.equal(source.compatibility_date, manifest.toolchain.compatibilityDate);
assert.equal(stage.workers_dev, false);
assert.deepEqual(stage.durable_objects, { bindings: [{ name: 'ISSUER', class_name: 'Issuer' }] });
assert.deepEqual(stage.migrations, [{ tag: 'v1', new_sqlite_classes: ['Issuer'] }]);
assert.equal(stage.vars.MAPI_HYDRA_CANDIDATE_ENABLED, '1');
assert.equal(stage.vars.MAPI_HYDRA_NEW_ISOLATED_NAMESPACE, '1');
const modulePath = resolve('scripts/hydra-inert-issuer-bootstrap.mjs'), moduleBytes = await readFile(modulePath), moduleHash = await sha256(modulePath);
const scriptHash = await sha256('scripts/prepare-hydra-inert-bootstrap.mjs');
await mkdir(output, { mode: 0o700 });
const actualOutput = await realpath(output);
if (actualOutput === pair || actualOutput.startsWith(pair + sep) || pair.startsWith(actualOutput + sep)) throw Error('resolved output overlaps inputs');
const localModule = resolve(output, 'issuer-inert.mjs'), outConfig = resolve(output, 'issuer-inert.jsonc'), emptyEnv = resolve(output, 'empty.env');
const binding = { durable_objects: stage.durable_objects, migrations: stage.migrations, workers_dev: false, preview_urls: false };
const config = { name: source.name, account_id: source.account_id, main: localModule, compatibility_date: source.compatibility_date,
  no_bundle: true, ...binding, env: { staging: { name: stage.name, ...binding } } };
await writeFile(localModule, moduleBytes, { flag: 'wx', mode: 0o600 });
await writeFile(outConfig, `${JSON.stringify(config, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
await writeFile(emptyEnv, '', { flag: 'wx', mode: 0o600 });
const outdir = resolve(output, 'bundle');
const run = spawnSync(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'deploy', '--config', outConfig, '--env', 'staging', '--env-file', emptyEnv, '--dry-run', '--outdir', outdir], {
  cwd: root, encoding: 'utf8', timeout: 120000, maxBuffer: 4 * 1024 * 1024,
  env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: resolve(output, 'wrangler.log'), NO_COLOR: '1' },
});
if (run.status !== 0) throw Error('inert bootstrap dry run failed; Wrangler output suppressed');
const size = uploadHeadroom((run.stdout ?? '') + (run.stderr ?? ''));
const names = (await readdir(outdir, { withFileTypes: true })).filter(x => x.isFile() && x.name !== 'README.md' && !x.name.endsWith('.map')).map(x => x.name).sort();
assert.deepEqual(names, ['issuer-inert.mjs']); assert.equal(await sha256(resolve(outdir, names[0])), moduleHash);
assert.equal(await sha256(localModule), moduleHash); assert.equal(await sha256(modulePath), moduleHash);
assert.equal(await sha256(manifestPath), candidateHash); assert.equal(await sha256(configPath), manifest.artifacts['Issuer config']);
assert.equal(await sha256('scripts/prepare-hydra-inert-bootstrap.mjs'), scriptHash);
const result = { format: 'mapi-hydra-inert-bootstrap-v1', candidateManifestSha256: candidateHash,
  issuerCandidateConfigSha256: manifest.artifacts['Issuer config'], inertModuleSha256: moduleHash,
  inertConfigSha256: await sha256(outConfig), preparationScriptSha256: scriptHash, reportedKiB: size.reportedKiB,
  scope: 'local dry run only; not deployment, namespace history, old-event proof, or review' };
const receipt = resolve(output, 'inert-bootstrap-receipt.json');
await writeFile(receipt, `${JSON.stringify(result, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
console.log(JSON.stringify({ result: 'prepared', ...result, receiptSha256: await sha256(receipt) }));
