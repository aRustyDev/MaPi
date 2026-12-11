#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../../.." && pwd)"
if [[ "$(wasm-bindgen --version)" != 'wasm-bindgen 0.2.129' ]]; then
  echo 'Use wasm-bindgen CLI 0.2.129 for the locked Rust evaluator build.' >&2
  exit 1
fi
output="$root/.mapi/keto-sqlite-do"
export CARGO_TARGET_DIR="$output/rust-admin-target"
export RUSTC="$(rustup which --toolchain 1.100.0 rustc)"
export RUSTDOC="$(rustup which --toolchain 1.100.0 rustdoc)"
rustup run 1.100.0 cargo build --locked --release --target wasm32-unknown-unknown --manifest-path "$here/Cargo.toml" "$@"
wasm-bindgen --target web --no-typescript --out-dir "$output/rust-admin" \
  "$CARGO_TARGET_DIR/wasm32-unknown-unknown/release/keto_admin_evaluator.wasm"
