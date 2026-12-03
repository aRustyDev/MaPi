# Talos Go/Wasm local experiment

The hypothesis is that the Talos v26.2.0 OSS issued-key handlers can run in a Go WASI reactor using one SQLite-backed Durable Object per synthetic project and preserve direct verification after rotation and revocation. The Worker runs only with local test credentials and exposes the selected issued-key lifecycle and inventory operations.

Prerequisites are Node 24+, repository dependencies from `npm ci`, Go 1.26.9, `just`, and network access for the pinned Talos source and uncached Go modules. The source checkout defaults to `.mapi/talos-upstream`. To reuse a local checkout with the pinned commit, set `TALOS_SOURCE` to its absolute path. The build copies that commit into isolated generated directories in `.mapi/talos-poc`.

From the repository root run:

```sh
just -f src/experiments/talos-poc/.justfile verify
```

The test starts two upstream OSS servers and one local workerd instance on loopback. It generates short-lived synthetic secrets and removes their temporary files afterward. A successful run prints two generated SDK passes followed by the native and Worker lifecycle pass. To build alone, use the `build` recipe. For an already installed Go 1.26.9 binary, set `TALOS_GO_TOOLCHAIN=local` and place that binary first on `PATH`.

The comparison exercises issue, idempotent issue retry, verification, rotation, immediate revoke denial, cross-project isolation, an injected rotation failure and persistence across a workerd restart. [Results and gaps](../../../docs/src/reports/talos-local-poc.md)
