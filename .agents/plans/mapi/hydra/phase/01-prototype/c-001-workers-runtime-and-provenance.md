# C-001 Hydra Wasm and hosted PostgreSQL in Hydra Phase 1

[Inventory row](../../CAPABILITIES.md#c-001) · [Milestone](../../milestone/01-prototype.md)

## Delivery

Record the exact patch, tools, component digests and accepted runtime proof in a fail-closed CI check.

## Builds on

[Prior phase](../../phase/00-poc/c-001-workers-runtime-and-provenance.md). Supported pin, Go bridge and hosted database roles.

## Steps

1. Add a repeatable CI check that compares the Hydra source/edition, MaPi patch digest, Go and Binaryen toolchain, compatibility date, final Wasm digest, engine and ingress manifests and full upload size against the candidate evidence. Distinguish a replacement artifact from a reproduction of the previously deployed build. Existing integration and operational qualification remain on their issues.

## Acceptance evidence

- [W-001](../../docs/github-issues.md#w-001) A matching synthetic candidate report passes. Changing only the patch digest, full graph size or engine/ingress version causes an explicit, deterministic verification failure. A replacement starts a new evidence set. Keep runtime identifiers that expose account context out of public artifacts.

The [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) specifies setup, action and expected results. Relevant uncertainty remains **Artifact reproducibility, full upload and isolation budgets**.

## Tracked work and blockers

Roadmap items [W-001](../../docs/github-issues.md#w-001). Existing owners and prerequisites [#132](../../docs/existing-work.md#issue-132) · [#163](../../docs/existing-work.md#issue-163) · [#164](../../docs/existing-work.md#issue-164).

## Other milestones for this item

[Phase 0](../../phase/00-poc/c-001-workers-runtime-and-provenance.md) · [Phase 2](../../phase/02-mvp/c-001-workers-runtime-and-provenance.md) · [Phase 3](../../phase/03-production/c-001-workers-runtime-and-provenance.md)
