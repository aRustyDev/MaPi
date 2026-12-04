// Test-only loading of a measured qualification pair into a fresh runtime.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { copyFile, readFile, readdir } from 'node:fs/promises';
import { isAbsolute, resolve } from 'node:path';
import { assertMatchingCandidate, treeDigest } from '../src/workers/hydra-issuer/candidate-manifest.mjs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export async function loadPrebuiltFixture(pair, manifestPath, destination) {
  if (![pair, manifestPath, destination].every(path => path && isAbsolute(path))) throw Error('absolute pair, manifest and destination required');
  const manifestBytes = await readFile(manifestPath), manifest = JSON.parse(manifestBytes), manifestHash = digest(manifestBytes);
  assertMatchingCandidate(manifest, manifest);
  assert.ok(manifest.inputs.qualificationPreparationSha256, 'gated qualification candidate required');
  assert.equal(process.version, manifest.toolchain.node, 'Node version mismatch');
  assert.equal(JSON.parse(await readFile('node_modules/wrangler/package.json')).version, manifest.toolchain.wrangler, 'Wrangler version mismatch');
  assert.equal(JSON.parse(await readFile('node_modules/workerd/package.json')).version, manifest.toolchain.workerd, 'workerd version mismatch');
  const paths = [['worker/generated/nextgen.wasm', 'Nextgen Wasm'], ['worker/generated/baseline.json', 'Nextgen baseline'], ['.mapi/hydra-issuer/issuer.wasm', 'Issuer Wasm'],
    ['src/workers/hydra-issuer/wrangler.app-isolated.jsonc', 'App config'], ['src/workers/hydra-issuer/wrangler.jsonc', 'Issuer config']];
  async function checkInputs() {
    assert.equal(digest(await readFile(manifestPath)), manifestHash, 'candidate manifest changed');
    assert.equal(await treeDigest(process.cwd(), ['src/workers/hydra-issuer', 'src/experiments/hydra-sqlite-do']), manifest.inputs.issuerTreeSha256, 'issuer source mismatch');
    assert.equal(await treeDigest(process.cwd(), ['worker']), manifest.inputs.ingressTreeSha256, 'app source mismatch');
    assert.equal(digest(await readFile('scripts/prepare-hydra-qualification.mjs')), manifest.inputs.qualificationPreparationSha256, 'qualification preparation mismatch');
    for (const [path, label] of paths) assert.equal(digest(await readFile(resolve(pair, path))), manifest.artifacts[label], `${label} mismatch`);
  }
  await checkInputs();
  const scripts = {}, modules = {};
  for (const [label, entry] of [['app', 'app.js'], ['issuer', 'worker.js']]) {
    const directory = resolve(pair, `bundle-${label}`), expected = manifest.packages[label].modules;
    const names = (await readdir(directory, { withFileTypes: true })).filter(x => x.isFile() && x.name !== 'README.md' && !x.name.endsWith('.map')).map(x => x.name).sort();
    assert.deepEqual(names, Object.keys(expected).sort(), `${label} module set mismatch`);
    assert.equal(names.filter(name => name.endsWith('.js')).join(','), entry, `${label} entrypoint mismatch`);
    modules[label] = [];
    for (const name of names) {
      assert.match(name, /^[a-zA-Z0-9_.-]+$/); assert.ok(name === entry || name.endsWith('.wasm'));
      assert.equal(digest(await readFile(resolve(directory, name))), expected[name], `${label} module mismatch`);
      const output = resolve(destination, name); await copyFile(resolve(directory, name), output, constants.COPYFILE_EXCL);
      assert.equal(digest(await readFile(output)), expected[name], `${label} copied module mismatch`);
      if (name === entry) scripts[label] = output;
      else modules[label].push({ type: 'CompiledWasm', path: output });
    }
  }
  async function checkFinal() {
    await checkInputs();
    for (const label of ['app', 'issuer']) for (const [name, expected] of Object.entries(manifest.packages[label].modules)) {
      assert.equal(digest(await readFile(resolve(pair, `bundle-${label}`, name))), expected, `${label} source module changed`);
      assert.equal(digest(await readFile(resolve(destination, name))), expected, `${label} loaded module changed`);
    }
  }
  return { manifest, manifestHash, scripts, modules, checkFinal };
}
