import { execFileSync } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../../../', import.meta.url));
const crate = resolve(repo, 'src/experiments/talos-rust-verifier/rust');
const output = resolve(repo, '.mapi/talos-rust-verifier');
const cargo = process.env.TALOS_CARGO ?? 'cargo';
const env = { ...process.env, CARGO_TARGET_DIR: resolve(output, 'target') };

function run(executable, args) {
  execFileSync(executable, args, { cwd: repo, env, stdio: 'inherit' });
}

await mkdir(output, { recursive: true });
if (execFileSync('wasm-bindgen', ['--version'], { encoding: 'utf8' }).trim() !== 'wasm-bindgen 0.2.129') {
  throw new Error('Talos verifier requires wasm-bindgen-cli 0.2.129');
}
run(cargo, ['build', '--offline', '--locked', '--release', '--target', 'wasm32-unknown-unknown',
  '--manifest-path', resolve(crate, 'Cargo.toml')]);
run('wasm-bindgen', ['--target', 'web', '--no-typescript', '--out-dir', output, '--out-name', 'verifier',
  resolve(env.CARGO_TARGET_DIR, 'wasm32-unknown-unknown/release/talos_rust_verifier.wasm')]);
