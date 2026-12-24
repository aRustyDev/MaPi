# Talos Rust/Wasm verifier experiment

Compare a Rust issued-key verifier with the pinned Talos Go/Wasm Authority. Both arms call the same named SQLite Durable Object using the same synthetic credentials and rows. The existing Authority issues, rotates, revokes and settles receipts. The Rust arm validates the wire proof, active state, expiry, IP restriction, actor and scopes, then invokes the existing live generation check.

The fixture runs only on loopback. Keep its configuration out of deployments. Each run creates a temporary SQLite directory and uses synthetic credentials. It closes the workerd process and verifies removal of the fixture directory in a cleanup handler.

## Reproduce

Use Node 24+, the repository lockfile, Go 1.26.9, Rust 1.99 with `wasm32-unknown-unknown`, and wasm-bindgen-cli 0.2.129. The canonical Talos build fetches the pinned source and Go dependencies. Fetch the Rust dependencies once before the offline build.

```sh
npm ci
node src/experiments/talos-poc/build.mjs
cargo fetch --locked --manifest-path src/experiments/talos-rust-verifier/rust/Cargo.toml
node src/experiments/talos-rust-verifier/build.mjs
node src/experiments/talos-rust-verifier/verify.mjs
```

If multiple Rust installations exist, set `RUSTC` and `TALOS_CARGO` to binaries from the toolchain that has the Wasm target. On the qualification host, running the build under `rustup run 1.99.0` also exposed the matching LLVM library to the linker.

Run the independent stock/upstream contract and the Authority lifecycle settlement regressions with the same Go artifact.

```sh
node src/experiments/talos-poc/verify.mjs
node src/workers/talos/fence-test.mjs
```

After the parity matrix passes, add `--bench` to the new verify command in a quiet local window. Three matched pairs alternate arm order. Every trial restarts workerd, uses the same previously committed synthetic key, and reads 96 warmed requests at concurrency four. The first-use interval begins after HTTP readiness and covers the first verify request. Code loading that precedes readiness stays outside that interval. CPU and sampled RSS cover the local process tree. Linear memory is observed after the workload. Both arms bundle the same modules, so the timing comparison covers the two verification paths and their host glue within one fixture.

See the [qualification report](../../../docs/src/reports/talos-rust-verifier.md) for exact pins, scope and open gates.
