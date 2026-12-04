// Build a self-contained, reviewable service-pair tree without replacing the
// user's ignored Worker artifacts. No deployment or secret provisioning.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, readdir } from 'node:fs/promises';
import { isAbsolute, resolve } from 'node:path';

const requested = process.argv[2];
if (!requested || !isAbsolute(requested) || process.argv.length !== 3) throw new Error('usage: node scripts/build-hydra-service-pair.mjs ABSOLUTE_EMPTY_OUTPUT_DIRECTORY');
const root = process.cwd(), output = resolve(requested);
if (output === root || root.startsWith(`${output}/`)) throw new Error('output must not contain the repository root');
await mkdir(output, { recursive: true, mode: 0o700 });
if ((await readdir(output)).length) throw new Error('output directory must be empty');
const built = spawnSync('bash', ['scripts/build-nextgen-hydra-test.sh', output], { cwd: root, env: process.env, stdio: 'inherit', timeout: 240000 });
if (built.status !== 0) throw new Error(`Nextgen build failed: ${built.error?.message ?? built.status}`);
async function copyFiles(source, destination, suffix) {
  await mkdir(destination, { recursive: true });
  for (const item of await readdir(source, { withFileTypes: true })) {
    if (item.isFile() && item.name.endsWith(suffix)) await copyFile(resolve(source, item.name), resolve(destination, item.name));
  }
}
await copyFiles('worker', resolve(output, 'worker'), '.js');
const issuerDir = resolve(output, 'src/workers/hydra-issuer');
await copyFiles('src/workers/hydra-issuer', issuerDir, '.js');
for (const config of ['wrangler.jsonc', 'wrangler.app-isolated.jsonc', 'wrangler.app-bootstrap.jsonc']) {
  await copyFile(resolve('src/workers/hydra-issuer', config), resolve(issuerDir, config));
}
const experimentDir = resolve(output, 'src/experiments/hydra-sqlite-do');
await mkdir(experimentDir, { recursive: true });
for (const name of ['schema.json', 'wasi.js', 'sql.js']) await copyFile(resolve('src/experiments/hydra-sqlite-do', name), resolve(experimentDir, name));
const issuer = resolve(output, '.mapi/hydra-issuer/issuer.wasm');
await mkdir(resolve(output, '.mapi/hydra-issuer'), { recursive: true });
await copyFile(resolve(process.env.MAPI_HYDRA_ISSUER_WASM ?? '.mapi/hydra-issuer/issuer.wasm'), issuer);
const hash = async path => createHash('sha256').update(await readFile(path)).digest('hex');
for (const [label, path] of [['Nextgen Wasm', resolve(output, 'worker/generated/nextgen.wasm')], ['Nextgen baseline', resolve(output, 'worker/generated/baseline.json')], ['Login asset', resolve(output, 'worker/assets/zitadel-login.mjs')], ['Issuer Wasm', issuer]]) {
  console.log(`${label} SHA-256: ${await hash(path)}`);
}
console.log('Prepared isolated service-pair tree; no deployment occurred.');
