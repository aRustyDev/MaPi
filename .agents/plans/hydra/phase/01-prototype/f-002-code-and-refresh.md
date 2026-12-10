# F-002 Authorization-code and refresh grants in Hydra Phase 1

[Inventory row](../../FEATURES.md#f-002) · [Milestone](../../milestone/01-prototype.md)

## Delivery

Qualify strict rotation and the two-store release check with the production-intended session adapter.

## Builds on

[Prior phase](../00-poc/f-002-code-and-refresh.md). Pinned Hydra transactions and live session checks.

## Steps

1. Add a repeatable CI check that compares the Hydra source/edition, MaPi patch digest, Go and Binaryen toolchain, compatibility date, final Wasm digest, engine and ingress manifests and full upload size against the candidate evidence. Distinguish a replacement artifact from a reproduction of the previously deployed build. Existing integration and operational qualification remain on their issues.

## Acceptance evidence

The [local replay report](../../../../../docs/reports/hydra/refresh-replay-local.md) records both deterministic release orderings, durable attempt checks, and the unresolved availability profile decision for the current candidate. It does not establish hosted qualification.

- [W-001](../../docs/github-issues.md#w-001) A matching synthetic candidate report passes. Changing only the patch digest, full graph size or engine/ingress version causes an explicit, deterministic verification failure. A replacement starts a new evidence set. Keep runtime identifiers that expose account context out of public artifacts.

The [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) specifies setup, action and expected results. Relevant uncertainty remains **Concurrent rotation and ambiguous settlement on release candidate**.

## Tracked work and blockers

Roadmap items [W-001](../../docs/github-issues.md#w-001). Existing owners and prerequisites [#132](../../docs/existing-work.md#issue-132) · [#133](../../docs/existing-work.md#issue-133).

## Other milestones for this item

[Phase 0](../00-poc/f-002-code-and-refresh.md) · [Phase 2](../02-mvp/f-002-code-and-refresh.md)
