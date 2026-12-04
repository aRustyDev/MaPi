# H02 · Package and retain the service pair

**Scope:** Local build and Wrangler dry run. **Tracking:** C-001, W-001 · #190. **Dispatch:** Evidenced locally. Two clean Nextgen builds reproduced all three upload inventories using the rebuilt issuer, copied staging configs and the recorded empty-baseline epoch.

## Goal

Measure final issuer, Nextgen app and bootstrap uploads and retain a reproducible qualification packet.

## Non-goals

Deploying a package or using a package receipt as runtime or cloud provenance.

## Context and prerequisites

- [H01](goal-01-issuer-build.md) supplies issuer build receipt and ABI inventory.
- Candidate inputs: `scripts/build-hydra-service-pair.mjs`, `scripts/prepare-hydra-qualification.mjs`, `scripts/test-hydra-prebuilt-dry-run.mjs`; recipe `pair-size`
- Use the H01 issuer output, selected staging configs and origin, empty Nextgen baseline, pinned login asset and recorded baseline epoch 1796401702. The clean-pair receipt names the normalizer and digests.
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[Build checkpoint](../../../../../../docs/src/reports/hydra-mvp-build.md) · [Staging review and hosted app bootstrap](../../../../../../docs/src/reports/hydra-staging-review-local.md) · [Staging candidate manifest](../../../../../../docs/src/reports/hydra-staging-review-candidate.json) · [No-bundle dry-run receipt](../../../../../../docs/src/reports/hydra-staging-prebuilt-review.json) · [Cloudflare platform references](../../../refs/cloudflare.md)

[Clean pair receipt](../../../../../../docs/src/reports/hydra-clean-pair-rebuild.json) · [Rebuild method](../../../../../../docs/src/reports/hydra-staging-review-local.md#service-pair-package-rebuild)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Build pinned flow-enabled Nextgen and the login asset. Normalize the empty baseline with the recorded epoch, then generate separate no-bundle configs and manifest for the selected origin. Run the retained package and path/input guard tests and dry runs with explicit staging env.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the candidate manifest, protected retained pair and no-bundle size receipt from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

## Acceptance criteria

Match baseline, Wasm, login asset and every upload module for issuer, app and bootstrap across both builds. Each uncompressed upload must be below 56,320 KiB. Verify raw/gzip measurements, config hashes and retained packet accessibility. Record same-host caches, supplied issuer, copied configs and normalized timestamps.

## Failure criteria

Missing module/size metadata, any over-budget Worker, mutable source paths without rechecking, or package/bootstrap config drift. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

56,057.32 KiB is below 55 MiB, whose limit is 56,320 KiB. A stage reuses those figures only for the matching manifest.

## Stop point

Stop at the retained packet and local measurements. Record custody accurately: the review copy is workspace-local. A missing or changed module, epoch, config or asset blocks reuse of that candidate. See the [dispatch index](../../INDEX.md) for successors.

## Agent prompt

```text
Execute only H02 — Package and retain the service pair — from .agents/plans/hydra/phase/0100-package/prompts/goal-02-service-pair-package.md.
Dispatch: Evidenced locally. Two clean Nextgen builds reproduced all three upload inventories using the rebuilt issuer, copied staging configs and the recorded empty-baseline epoch.
Scope: Local build and Wrangler dry run. Measure final issuer, Nextgen app and bootstrap uploads and retain a reproducible qualification packet.
Out of scope: Deploying a package or using a package receipt as runtime or cloud provenance.
Prerequisites: H01. Candidate inputs: scripts/build-hydra-service-pair.mjs, scripts/prepare-hydra-qualification.mjs, scripts/test-hydra-prebuilt-dry-run.mjs; recipe pair-size. Use the H01 issuer output, selected staging configs and origin, empty Nextgen baseline, pinned login asset and recorded baseline epoch 1796401702. The clean-pair receipt names the normalizer and digests.
Tasks: Build pinned flow-enabled Nextgen and the login asset. Normalize the empty baseline with the recorded epoch, then generate separate no-bundle configs and manifest for the selected origin. Run the retained package and path/input guard tests and dry runs with explicit staging env.
Accept only if: Match baseline, Wasm, login asset and every upload module for issuer, app and bootstrap across both builds. Each uncompressed upload must be below 56,320 KiB. Verify raw/gzip measurements, config hashes and retained packet accessibility. Record same-host caches, supplied issuer, copied configs and normalized timestamps.
Fail or block if: Missing module/size metadata, any over-budget Worker, mutable source paths without rechecking, or package/bootstrap config drift. State any missing prerequisite or permission explicitly.
Stop at the retained packet and local measurements. Record custody accurately: the review copy is workspace-local. A missing or changed module, epoch, config or asset blocks reuse of that candidate.
```
