# H01 · Reproduce the fixture-free issuer build

**Scope:** Local build. **Tracking:** C-001, W-001 · #128, #190. **Dispatch:** Evidenced locally. Two clean source archives rebuilt the retained issuer Wasm byte for byte on one host using shared caches.

## Goal

Produce two byte-identical clean-archive Hydra v26.2.0 issuer Wasm builds with complete input fingerprints.

## Non-goals

Changing protocol behavior, Nextgen, or hosted configuration.

## Context and prerequisites

- [H00](../../0000-feasibility/prompts/goal-00-adoption-evidence.md) supplies adoption evidence map.
- Build entrypoints: `src/workers/hydra-issuer/build.sh`; owning recipes `build`, `abi-check`, `smoke`, `test-candidate-manifest`
- Use the retained manifest, pinned upstream commit and overlay, the recorded Go, Garble and Binaryen versions, and the same-host rebuild checker. Reuse the two recorded runs when the digests still match.
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[Build checkpoint](../../../../../../docs/src/reports/hydra-mvp-build.md) · [Issuer build and checks](../../../../../../src/workers/hydra-issuer/.justfile) · [Existing issue ownership](../../../../mapi/hydra/docs/existing-work.md)

[Issuer rebuilds](../../../../../../docs/src/reports/hydra-staging-review-local.md#issuer-wasm-rebuild) · [Build and ABI evidence](../../../../../../docs/src/reports/hydra-mvp-build.md)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Start with the pinned clean source, overlay and build recipe. Build in two distinct output directories. Inspect Wasm ABI, import capabilities and included release handlers; run the exact module smoke.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the issuer build receipt and ABI inventory from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

Inspect the build script's output options before building. Use separate clean source and output areas, preserve the pinned tree and overlay in both runs, and compare both digests against the selected candidate artifact. A reproducible result with a different digest is a replacement candidate and causes downstream checks to be reconciled under H02.

## Acceptance criteria

Both clean archives must produce the recorded pre-optimization hash and the packaged issuer Wasm hash. Link ABI/import checks and a workerd smoke to the matching bytes. Record shared host and caches as the reproducibility boundary.

## Failure criteria

Different bytes, missing source/tool provenance, unsupported imports, fixture operations in the release graph, or replacing a measured module without a new manifest. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

The two recorded builds matched the packaged Wasm SHA-256 starting eb027e75. Both used the same host and caches.

## Stop point

Stop at the local build and ABI receipt. A changed digest opens a new candidate. Keep independent builder attestation and hosted deployment identity as separate claims. See the [dispatch index](../../INDEX.md) for successors.

## Agent prompt

```text
Execute only H01 — Reproduce the fixture-free issuer build — from .agents/plans/hydra/phase/0100-package/prompts/goal-01-issuer-build.md.
Dispatch: Evidenced locally. Two clean source archives rebuilt the retained issuer Wasm byte for byte on one host using shared caches.
Scope: Local build. Produce two byte-identical clean-archive Hydra v26.2.0 issuer Wasm builds with complete input fingerprints.
Out of scope: Changing protocol behavior, Nextgen, or hosted configuration.
Prerequisites: H00. Build entrypoints: src/workers/hydra-issuer/build.sh; owning recipes build, abi-check, smoke, test-candidate-manifest. Use the retained manifest, pinned upstream commit and overlay, the recorded Go, Garble and Binaryen versions, and the same-host rebuild checker. Reuse the two recorded runs when the digests still match.
Tasks: Start with the pinned clean source, overlay and build recipe. Build in two distinct output directories. Inspect Wasm ABI, import capabilities and included release handlers; run the exact module smoke.
Accept only if: Both clean archives must produce the recorded pre-optimization hash and the packaged issuer Wasm hash. Link ABI/import checks and a workerd smoke to the matching bytes. Record shared host and caches as the reproducibility boundary.
Fail or block if: Different bytes, missing source/tool provenance, unsupported imports, fixture operations in the release graph, or replacing a measured module without a new manifest. State any missing prerequisite or permission explicitly.
Stop at the local build and ABI receipt. A changed digest opens a new candidate. Keep independent builder attestation and hosted deployment identity as separate claims.
```
