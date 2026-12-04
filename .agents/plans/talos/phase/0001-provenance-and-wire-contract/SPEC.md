# W-001 specification · Provenance and wire contract

C-001, C-002, F-001, F-002 · [#194](https://github.com/aRustyDev/MaPi/issues/194)

## W-001-A · Pin edition and build inputs

The selected private profile uses Talos OSS v26.2.0, the Go/Wasm overlay and SQLite-backed Durable Objects. #139, #141 and #145 distinguish qualification, adoption and delivery.

**Observable contract**

- Artifacts and the native oracle are attributable to one pin and reproducible recipe.
- The edition disposition states the allowed staging scope and distinguishes open production decisions.
- Record source, edition, adapter, build tools and hashes for each binary actually tested. Label the compact hosted bundle and experimental variants separately.

**Negative cases**

- A mutable tag alone, mismatched generated inputs, or an unrecorded optimizer step breaks provenance.
- Missing edition authority blocks any dependent hosted action.

**Example** The recorded decision permits private synthetic staging while the broader adoption tracker remains open.

Pin manifest, edition disposition and exact oracle recipe. [Stage plan and prompt](prompts/goal-a-pin-edition-and-build.md)

## W-001-B · Compare native and Worker contracts

The native CLI and generated SDK are the compatibility oracle. MaPi extends the private ingress and receipt contracts explicitly.

**Observable contract**

- Six canonical operation cases and negative transport variants have stable, explainable results with no rejected mutations.
- Evidence records fixture scope and distinguishes source contracts from MaPi extensions.
- Cover all six real SDK operations. With redirects off, record the native doubled-slash redirect and the Worker 404 with zero mutation. Show zero overlap and immediate post-revoke denial.

**Negative cases**

- An unexplained difference, implicit write redirect, leaked fixture credential or unpinned run fails the stage.

**Example** Read a verify response’s typed validity and internal error in addition to its HTTP status.

Contract matrix, build hashes and verification report. [Stage plan and prompt](prompts/goal-b-compare-native-and-wasm.md)
