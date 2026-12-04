# Local Talos Go heap profile

This local-only experiment asks how much of the observed per-object WebAssembly linear buffer is reported as allocated Go heap and whether reported allocations, heap reservations, or GC counts change during 200 sequential verifications per project. It uses two synthetic projects, SQLite Durable Objects, the same issued-key services and Binaryen 133 optimization as the Talos Worker. The only Go addition is an export that calls `runtime.ReadMemStats` and returns seven scalar values; it does not change the issued-key code, Go GC threshold, or production build. The fixture initializes each object, issues keys, verifies, rotates and revokes them, and samples initialization and warm stages. HeapAlloc includes garbage awaiting collection; sampling can perturb allocation and GC. Go heap values are not isolate-wide memory or a direct measurement of reclaimable Wasm pages.

**Never deploy this artifact or fixture.** The diagnostic build uses a private temporary source tree and writes only under `.mapi/talos-heap-profile/`; the local fixture aliases the runtime to a private source tree containing the diagnostic Wasm and schema. The normal `.mapi/talos-poc/` build and deployment artifact paths are not changed. It requires macOS arm64, Node 24+, Go 1.26.9, dependencies installed, `ps`, an existing Git checkout of pinned Talos source and the verified official Binaryen 133 macOS arm64 archive. The build checks the archive SHA-256, reconstructs the pinned source using the ordinary build, adds the local-only export to generated source, recompiles and optimizes. It writes an ignored manifest containing hashes and the fixture refuses an artifact that does not match the manifest.

```sh
TALOS_SOURCE=/absolute/path/to/talos-git \
TALOS_BINARYEN_ARCHIVE=/absolute/path/to/binaryen-version_133-arm64-macos.tar.gz \
node src/experiments/talos-heap-profile/build.mjs
node src/experiments/talos-heap-profile/run.mjs
```

Both servers and storage are local and synthetic. The run emits only hashes, counts, memory scalars, elapsed time and process-tree RSS; temporary persistence is removed. RSS may double-count shared pages and is not Cloudflare isolate telemetry. This sequential local diagnostic does not establish hosted capacity, memory limits, concurrency safety, or a GC tuning recommendation.

[Local results and limitations](../../../docs/src/reports/talos-local-memory-profile.md#instrumented-go-heap-snapshots)
