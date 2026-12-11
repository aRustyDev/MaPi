import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const [target, ...flags] = process.argv.slice(2);
assert.ok(target && (flags.length === 0 || (flags.length === 1 && flags[0] === '--login')),
  'Usage: node rust-whoami/build.mjs <new-output-directory> [--login]');
const login = flags.includes('--login');
const output = resolve(target);
const dependencies = resolve(process.env.MAPI_KRATOS_BENCHMARK_NODE_MODULES ?? join(here, '../../../../node_modules'));
const require = createRequire(join(dependencies, '../package.json'));
const { build } = require('esbuild');
const scratch = await mkdtemp(join(tmpdir(), 'kratos-whoami-rust-build-'));
try {
  await mkdir(output);
  const version = (program, args) => execFileSync(program, args, { encoding: 'utf8' }).trim();
  const compiler = process.env.RUSTC ?? 'rustc';
  const rustc = version(compiler, ['--version']);
  const cargo = version('cargo', ['--version']);
  const bindgen = version('wasm-bindgen', ['--version']);
  assert.equal(bindgen, 'wasm-bindgen 0.2.129', 'match the pinned wasm-bindgen crate');
  execFileSync('cargo', ['build', '--offline', '--locked', '--release', '--target', 'wasm32-unknown-unknown',
    '--manifest-path', join(here, 'Cargo.toml'), '--target-dir', scratch, ...(login ? ['--features', 'login'] : [])], { stdio: 'inherit' });
  execFileSync('wasm-bindgen', ['--target', 'web', '--out-name', 'whoami-bindgen', '--out-dir', scratch,
    join(scratch, 'wasm32-unknown-unknown/release/kratos_whoami.wasm')], { stdio: 'inherit' });
  await cp(join(scratch, 'whoami-bindgen.js'), join(scratch, 'whoami-bindgen.mjs'));
  await cp(join(here, 'worker.mjs'), join(scratch, 'worker.mjs'));
  if (login) await cp(join(here, 'login-worker.mjs'), join(scratch, 'login-worker.mjs'));
  await cp(join(here, 'session.sql'), join(output, 'session.sql'));
  await cp(join(scratch, 'whoami-bindgen_bg.wasm'), join(output, 'whoami.wasm'));
  await build({
    entryPoints: [join(scratch, login ? 'login-worker.mjs' : 'worker.mjs')], outfile: join(output, 'worker.mjs'),
    bundle: true, platform: 'node', format: 'esm', conditions: ['workerd'],
    external: ['cloudflare:*', 'pg-native', './whoami.wasm', './session.sql'],
    nodePaths: [dependencies],
    banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' },
  });
  const pg = JSON.parse(await readFile(join(dependencies, 'pg/package.json'), 'utf8')).version;
  const esbuild = JSON.parse(await readFile(join(dependencies, 'esbuild/package.json'), 'utf8')).version;
  await writeFile(join(output, 'build.json'), JSON.stringify({ rustc, cargo, bindgen, pg, esbuild, ...(login ? { login } : {}) }) + '\n');
} finally {
  await rm(scratch, { recursive: true, force: true });
}
