# Hydra signed issuer Rust/Wasm fixture

This experiment exercises a post-consent code exchange, refresh and canonical GET UserInfo in loopback workerd. Rust implements the claims profile, S256 verification, receipt hashing and the final owner decision. The host uses Web Crypto with distinct ephemeral RSA keys for access and ID tokens, separate SQLite objects for issuer scopes and a separate Session fixture. Issuer SQLite co-commits the credential spend or rotation and its original attempt. The host releases the buffered response only after the second Session read and a synchronous owner settlement.

The runner seeds synthetic consent and has fixture controls for enrollment, Session responses and transaction barriers. Its `/fixtures` control route and JWK bindings are for the isolated test harness. The experiment has no deployment configuration. [Qualification report](../../../docs/src/reports/hydra-rust-issuer-first-tranche.md)

## Run

Use Node with the repository's locked Miniflare and workerd packages, Rust with the `wasm32-unknown-unknown` target and `wasm-bindgen-cli` 0.2.129. From the repository root after installing locked Node and Cargo dependencies:

```sh
node src/experiments/hydra-rust-issuer/qualify.mjs
```

Set `MAPI_HYDRA_NODE_MODULES` to an existing locked Node dependency directory when the worktree shares a read-only install. The runner checks the installed versions against the repository package lock. It selects the rustup compiler by default. Set `RUSTC` if another compiler owns the installed Wasm target. Its actual version and the module digests appear in the printed report. If macOS reports `libLLVM.dylib` missing, select the associated Rust sysroot library directory for that command with `DYLD_LIBRARY_PATH`.

The runner uses a new process-owned temporary directory, ephemeral RSA keys, two reserved example issuer hostnames inside Miniflare and a loopback listener. It records outcome groups, compatibility date, compiler and runtime versions and the bytes and SHA-256 of the loaded modules. It stops workerd and verifies removal of the temporary directory. The first-tranche runner produces correctness and packaging evidence.
