// Local-only diagnostic build in an isolated checkout. Never deploy this artifact.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const pin = 'ad66da82ac13f163e424b1643f16c6dfcccc98b5966296b43e52d3cab04f84a8';
const profile = resolve('.mapi/talos-heap-profile');
if (process.platform !== 'darwin' || process.arch !== 'arm64') throw Error('Requires macOS arm64');
if (!process.env.TALOS_SOURCE || !process.env.TALOS_BINARYEN_ARCHIVE) throw Error('Set pinned TALOS_SOURCE and TALOS_BINARYEN_ARCHIVE');
const archive = await readFile(resolve(process.env.TALOS_BINARYEN_ARCHIVE));
if (createHash('sha256').update(archive).digest('hex') !== pin) throw Error('Binaryen archive mismatch');
// Build in a private source tree: the normal deployment artifact path in the
// caller's checkout is never touched by this diagnostic.
await mkdir(profile, { recursive: true });
const temp = await mkdtemp(resolve(profile, 'build-'));
try {
  const tree = resolve(temp, 'tree'), work = resolve(tree, '.mapi/talos-poc');
  await mkdir(resolve(tree, 'src/experiments'), { recursive: true });
  await mkdir(resolve(tree, 'src/workers/talos'), { recursive: true });
  await cp('src/experiments/talos-poc', resolve(tree, 'src/experiments/talos-poc'), { recursive: true });
  await cp('src/workers/talos/overlay', resolve(tree, 'src/workers/talos/overlay'), { recursive: true });
  const env = { ...process.env, TALOS_SOURCE: resolve(process.env.TALOS_SOURCE) };
  delete env.TALOS_BINARYEN_ARCHIVE;
  execFileSync(process.execPath, ['src/experiments/talos-poc/build.mjs'], { cwd: tree, env, stdio: 'inherit' });
  await cp('src/experiments/talos-heap-profile/profile_wasip1.go', resolve(work, 'source/cmd/talos-wasm/profile_wasip1.go'));
  const raw = resolve(temp, 'raw.wasm'), out = resolve(temp, 'profile.wasm');
  execFileSync('go', ['build', '-trimpath', '-ldflags=-s -w', '-buildmode=c-shared', '-o', raw, './cmd/talos-wasm'], { cwd: resolve(work, 'source'), env: { ...env, GOWORK: 'off', GOTOOLCHAIN: env.TALOS_GO_TOOLCHAIN || 'go1.26.9', GOOS: 'wasip1', GOARCH: 'wasm', CGO_ENABLED: '0' }, stdio: 'inherit' });
  const verified = resolve(temp, 'binaryen.tar.gz');
  await writeFile(verified, archive);
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('DYLD_') && !key.startsWith('LD_')));
  execFileSync('/usr/bin/tar', ['-xzf', verified, '-C', temp], { env: clean });
  const opt = resolve(temp, 'binaryen-version_133/bin/wasm-opt');
  if (execFileSync(opt, ['--version'], { env: clean, encoding: 'utf8' }).trim() !== 'wasm-opt version 133 (version_133)') throw Error('Binaryen version mismatch');
  execFileSync(opt, ['-Oz', '--enable-bulk-memory', '--enable-nontrapping-float-to-int', raw, '-o', out], { env: clean, stdio: 'inherit' });
  const rawBytes = await readFile(raw), bytes = await readFile(out);
  if (!WebAssembly.validate(bytes)) throw Error('Invalid profile Wasm');
  const module = new WebAssembly.Module(bytes);
  if (!WebAssembly.Module.exports(module).some(x => x.name === 'mapi_profile_heap' && x.kind === 'function')) throw Error('Profile export missing');
  const hash = data => createHash('sha256').update(data).digest('hex');
  const fixtureTree = resolve(profile, 'tree');
  await mkdir(resolve(fixtureTree, 'src/workers'), { recursive: true });
  await mkdir(resolve(fixtureTree, 'worker'), { recursive: true });
  await mkdir(resolve(fixtureTree, '.mapi/talos-poc'), { recursive: true });
  await cp('src/workers/talos', resolve(fixtureTree, 'src/workers/talos'), { recursive: true });
  await cp('worker/sql.js', resolve(fixtureTree, 'worker/sql.js'));
  await cp(resolve(work, 'schema.json'), resolve(fixtureTree, '.mapi/talos-poc/schema.json'));
  await rename(out, resolve(fixtureTree, '.mapi/talos-poc/talos.wasm'));
  await writeFile(resolve(profile, 'heap-profile.json'), JSON.stringify({ rawSha256: hash(rawBytes), wasmSha256: hash(bytes), wasmBytes: bytes.length, diagnosticOnly: true }));
  console.log('Built instrumented local-only Talos profile artifact');
} finally { await rm(temp, { recursive: true, force: true }); }
