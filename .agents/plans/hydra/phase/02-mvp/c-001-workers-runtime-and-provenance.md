# C-001 Hydra Wasm runtime and provenance in Hydra Phase 2

[Inventory row](../../CAPABILITIES.md#c-001) · [Milestone](../../milestone/02-mvp.md)

## Delivery

Fit the complete SQLite-backed Worker release bundle and bind protocol and runtime results to its exact candidate identity. [Build and size work](sqlite-issuer.md#1-deployable-size-and-provenance)

## Builds on

[Prior phase](../01-prototype/c-001-workers-runtime-and-provenance.md) supplies the provenance gate. The [local PoC](../../../../../docs/reports/hydra/sqlite-do-poc.md) supplies the WASI and SQLite bridge.

## Steps

1. Persist the selected public endpoint/method and grant matrix, approved discovery claims, explicit exclusions and observable response contracts as versioned test fixtures. Wire the current hosted RP, race and recovery evidence into a reusable release check. #133 and #134 retain ownership of qualification runs and the profile decision.

## Acceptance evidence

- [W-002](../../docs/github-issues.md#w-002) The release check catches synthetic route, discovery, scope, status and conformance-claim drift. Each requirement names an exact evidence case, candidate identity and owning implementation issue. Missing evidence blocks the affected claim.

The [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) specifies setup, action and expected results. Relevant uncertainty remains **Artifact reproducibility, full upload and isolation budgets**.

## Tracked work and blockers

Roadmap items [W-002](../../docs/github-issues.md#w-002). Existing owners and prerequisites [#134](../../docs/existing-work.md#issue-134) · [#161](../../docs/existing-work.md#issue-161) · [#162](../../docs/existing-work.md#issue-162).

Direct roadmap blockers [W-001](../../docs/github-issues.md#w-001).

## Other milestones for this item

[Phase 0](../00-poc/c-001-workers-runtime-and-provenance.md) · [Phase 1](../01-prototype/c-001-workers-runtime-and-provenance.md) · [Phase 3](../03-production/c-001-workers-runtime-and-provenance.md)
