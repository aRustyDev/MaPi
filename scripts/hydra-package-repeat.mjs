// Rebuild the same staging-config Wrangler dry-run packages from identical
// supplied inputs in two separate temporary roots; no network upload occurs.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, resolve } from 'node:path';
import { compareInventories, packageInventory } from './hydra-package-inventory.mjs';
import { sha256, treeDigest } from '../src/workers/hydra-issuer/candidate-manifest.mjs';
import { uploadHeadroom } from '../src/workers/hydra-issuer/upload-size.mjs';

const root = process.cwd();
const input = process.env.MAPI_HYDRA_TEST_INPUT_DIR;
if (!input) throw new Error('Set MAPI_HYDRA_TEST_INPUT_DIR to a directory containing worker/generated/nextgen.wasm and baseline.json');
const wasm = resolve(input, 'worker/generated/nextgen.wasm');
const baseline = resolve(input, 'worker/generated/baseline.json');
const issuerWasm = resolve(process.env.MAPI_HYDRA_ISSUER_WASM ?? '.mapi/hydra-issuer/issuer.wasm');
const sourceHash = async () => ({
  issuerTree: await treeDigest(root, ['src/workers/hydra-issuer', 'src/experiments/hydra-sqlite-do']),
  appTree: await treeDigest(root, ['worker']),
  issuerWasm: await sha256(issuerWasm), nextgenWasm: await sha256(wasm), baseline: await sha256(baseline),
  harness: await sha256('scripts/hydra-package-repeat.mjs'), inventory: await sha256('scripts/hydra-package-inventory.mjs'),
});
const initial = await sourceHash();
const dirs = await Promise.all([mkdtemp(resolve(tmpdir(), 'mapi-package-one-')), mkdtemp(resolve(tmpdir(), 'mapi-package-two-'))]);
console.log(`Input SHA-256: ${JSON.stringify(initial)}`);
console.log('Supplied Wasm hashes are compared as inputs; this check does not prove which source built them.');

async function prepare(dir) {
  const generated = resolve(dir, 'worker/generated');
  const configDir = resolve(dir, 'src/workers/hydra-issuer');
  const experimentDir = resolve(dir, 'src/experiments/hydra-sqlite-do');
  const issuerDir = resolve(dir, '.mapi/hydra-issuer');
  await Promise.all([generated, configDir, experimentDir, issuerDir].map(path => mkdir(path, { recursive: true })));
  for (const entry of await readdir('worker', { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith('.js')) await copyFile(resolve('worker', entry.name), resolve(dir, 'worker', entry.name));
  }
  for (const entry of await readdir('src/workers/hydra-issuer', { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith('.js')) await copyFile(resolve('src/workers/hydra-issuer', entry.name), resolve(configDir, entry.name));
  }
  for (const name of ['schema.json', 'wasi.js', 'sql.js']) await copyFile(resolve('src/experiments/hydra-sqlite-do', name), resolve(experimentDir, name));
  await Promise.all([
    copyFile(wasm, resolve(generated, 'nextgen.wasm')), copyFile(baseline, resolve(generated, 'baseline.json')),
    copyFile(issuerWasm, resolve(issuerDir, 'issuer.wasm')), writeFile(resolve(dir, 'empty.env'), ''),
  ]);
  for (const name of ['wrangler.jsonc', 'wrangler.app-isolated.jsonc', 'wrangler.app-bootstrap.jsonc']) {
    const config = JSON.parse(await readFile(resolve('src/workers/hydra-issuer', name), 'utf8'));
    if (config.upload_source_maps || config.env?.staging?.upload_source_maps) throw new Error('Source-map upload must be accounted for by the inventory');
    await copyFile(resolve('src/workers/hydra-issuer', name), resolve(configDir, name));
  }
}

async function packageWorker(dir, label, config) {
  const outdir = resolve(dir, `bundle-${label}`);
  const result = spawnSync(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'deploy',
    '--config', resolve(dir, 'src/workers/hydra-issuer', config), '--env', 'staging',
    '--env-file', resolve(dir, 'empty.env'), '--dry-run', '--outdir', outdir], {
    cwd: root, encoding: 'utf8', timeout: 120000, maxBuffer: 4 * 1024 * 1024,
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: resolve(dir, `${label}.log`), NO_COLOR: '1' },
  });
  const output = (result.stdout ?? '') + (result.stderr ?? '');
  if (result.status !== 0) throw new Error(`${label} dry run failed: ${result.error?.message ?? result.status}\n${output}`);
  const sidecars = {};
  for (const name of await readdir(outdir)) {
    if (name === 'README.md' || name.endsWith('.map')) sidecars[name] = await sha256(resolve(outdir, name));
  }
  return { size: uploadHeadroom(output), modules: await packageInventory(outdir), sidecars };
}

try {
  await Promise.all(dirs.map(prepare));
  let matched = true;
  for (const [label, config] of [['issuer', 'wrangler.jsonc'], ['app', 'wrangler.app-isolated.jsonc'], ['app-bootstrap', 'wrangler.app-bootstrap.jsonc']]) {
    const [left, right] = await Promise.all(dirs.map(dir => packageWorker(dir, label, config)));
    const comparison = compareInventories(left.modules, right.modules);
    const sidecars = compareInventories(left.sidecars, right.sidecars);
    const sameSize = JSON.stringify(left.size) === JSON.stringify(right.size);
    console.log(`${label}: ${comparison.matches && sameSize ? 'MATCH' : 'MISMATCH'}; size ${JSON.stringify(left.size)}; modules ${JSON.stringify(left.modules)}`);
    console.log(`${label}: dry-run sidecars ${sidecars.matches ? 'match' : 'differ'}; differing names ${JSON.stringify(sidecars.differences)}`);
    for (const name of sidecars.differences.filter(name => left.sidecars[name] && right.sidecars[name])) {
      const [a, b] = await Promise.all(dirs.map(dir => readFile(resolve(dir, `bundle-${label}`, name), 'utf8')));
      console.log(`${label} ${name}: temp directory names embedded in first=${a.includes(basename(dirs[0]))}, second=${b.includes(basename(dirs[1]))}`);
    }
    if (!comparison.matches || !sameSize) {
      matched = false;
      console.log(`${label} differing module names: ${JSON.stringify(comparison.differences)}; second size ${JSON.stringify(right.size)}; second modules ${JSON.stringify(right.modules)}`);
      for (const name of comparison.differences.filter(name => name.endsWith('.js') && left.modules[name] && right.modules[name])) {
        const [a, b] = await Promise.all(dirs.map(dir => readFile(resolve(dir, `bundle-${label}`, name), 'utf8')));
        const aLines = a.split('\n'), bLines = b.split('\n'); let differingLines = 0, pathLines = 0;
        for (let i = 0; i < Math.max(aLines.length, bLines.length); i++) {
          if (aLines[i] !== bLines[i]) { differingLines++; if (aLines[i]?.includes(dirs[0]) || bLines[i]?.includes(dirs[1]) || aLines[i]?.includes('mapi-package-one-') || bLines[i]?.includes('mapi-package-two-')) pathLines++; }
        }
        console.log(`${label} ${name}: ${differingLines} differing lines; ${pathLines} contain the temporary directory name`);
      }
    }
  }
  assert.deepEqual(await sourceHash(), initial, 'source or fixture inputs changed during package comparison');
  if (!matched) throw new Error('Wrangler dry-run upload packages differ');
  console.log('Identical supplied inputs produced matching Wrangler dry-run module inventories and sizes in separate paths.');
} finally { await Promise.all(dirs.map(dir => rm(dir, { recursive: true, force: true }))); }
