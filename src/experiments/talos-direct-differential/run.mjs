// Synthetic-only local experiment. Never deploy this fixture or artifact.
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { tmpdir } from 'node:os';

const root = resolve('.');
const experiment = resolve('src/experiments/talos-direct-differential');
const baseline = resolve('.mapi/talos-poc');
const upstream = resolve(process.env.TALOS_SOURCE || '.mapi/talos-upstream');
const pin = '7fd7c2131500c3ce09006672e2aef66f9a96d9c3';
const preimages = [
  'internal/service/public.go', 'internal/verifier/verifier.go',
  'internal/crypto/routing.go', 'internal/clientip/clientip.go',
  'internal/server/http/gateway.go', 'internal/server/http/admin_adapter.go',
  'internal/boot/handler.go', 'internal/registry/factory.go',
  'pkg/api/talos/v2alpha1/talos.pb.gw.go',
];
const temp = await mkdtemp(resolve(tmpdir(), 'talos-direct-diff-'));
const tree = resolve(temp, 'tree');
const work = resolve(tree, '.mapi/talos-poc');
const patch = (file, name) => execFileSync('patch', ['--silent', '--fuzz=0', file, resolve(experiment, name)], { stdio: 'inherit' });
try {
  await mkdir(work, { recursive: true });
  await cp(resolve(baseline, 'source'), resolve(work, 'source'), { recursive: true });
  execFileSync('git', ['-C', upstream, 'cat-file', '-e', `${pin}^{commit}`]);
  for (const path of preimages) {
    const pinned = execFileSync('git', ['-C', upstream, 'show', `${pin}:${path}`]);
    const generated = await readFile(resolve(work, 'source', path));
    if (!pinned.equals(generated)) throw Error(`Generated upstream preimage differs: ${path}`);
  }
  const overlay = await readFile(resolve(root, 'src/workers/talos/overlay/cmd/talos-wasm/main.go'));
  if (!overlay.equals(await readFile(resolve(work, 'source/cmd/talos-wasm/main.go')))) throw Error('Generated Wasm entry differs from overlay');
  await cp(resolve(baseline, 'logrus'), resolve(work, 'logrus'), { recursive: true });
  await cp(resolve(baseline, 'schema.json'), resolve(work, 'schema.json'));
  await cp(resolve(root, 'src/workers/talos'), resolve(tree, 'src/workers/talos'), { recursive: true });
  await mkdir(resolve(tree, 'worker'), { recursive: true });
  await cp(resolve(root, 'worker/sql.js'), resolve(tree, 'worker/sql.js'));
  await cp(resolve(root, 'src/experiments/talos-poc'), resolve(tree, 'src/experiments/talos-poc'), { recursive: true });
  patch(resolve(work, 'source/cmd/talos-wasm/main.go'), 'main.patch');
  patch(resolve(tree, 'src/workers/talos/runtime.mjs'), 'runtime.patch');
  patch(resolve(tree, 'src/experiments/talos-poc/worker.mjs'), 'worker.patch');
  execFileSync('go', ['build', '-trimpath', '-ldflags=-s -w', '-buildmode=c-shared', '-o', resolve(work, 'talos.wasm'), './cmd/talos-wasm'], {
    cwd: resolve(work, 'source'), stdio: 'inherit', env: { ...process.env, GOWORK: 'off', GOTOOLCHAIN: process.env.TALOS_GO_TOOLCHAIN || 'go1.26.9', GOOS: 'wasip1', GOARCH: 'wasm', CGO_ENABLED: '0' },
  });
  const config = resolve(tree, 'src/experiments/talos-poc/wrangler.jsonc');
  const original = await readFile(resolve(root, 'src/experiments/talos-poc/verify.mjs'), 'utf8');
  const marker = "  const machineKey = (await post(workerBase, issued, machinePayload, tokenA)).body;";
  const cutoff = '  assert.deepEqual(await machineVerify(machineKey.secret, tokenB), unavailable);';
  const begin = original.indexOf(marker), end = original.indexOf(cutoff, begin);
  const cleanup = original.slice(original.lastIndexOf('} finally {'));
  if (begin < 0 || end < 0 || !cleanup.startsWith('} finally {')) throw Error('Pinned local harness changed');
  const cases = await readFile(resolve(experiment, 'cases.txt'), 'utf8');
  const runner = original.slice(0, begin + marker.length) + '\n' + cases + cleanup;
  const qualified = runner.replace("'src/experiments/talos-poc/wrangler.jsonc'", JSON.stringify(config));
  if (qualified === runner) throw Error('Harness config marker missing');
  const script = resolve(temp, 'run.mjs');
  await writeFile(script, qualified);
  execFileSync(process.execPath, [script], { cwd: root, stdio: 'inherit', env: { ...process.env, WRANGLER_SEND_METRICS: 'false', XDG_CONFIG_HOME: temp } });
} finally {
  await rm(temp, { recursive: true, force: true });
}
