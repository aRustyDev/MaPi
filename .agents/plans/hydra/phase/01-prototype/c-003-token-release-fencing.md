# C-003 Durable mint release, settlement and cleanup in Hydra Phase 1

[Inventory row](../../CAPABILITIES.md#c-003) · [Milestone](../../milestone/01-prototype.md)

## Delivery

Qualify receipt ownership, final release and idempotent per-grant cleanup on the private candidate.

## Builds on

[Prior phase](../00-poc/c-003-token-release-fencing.md). Hydra receipt transaction and independent DO epoch.

## Steps

1. Add a repeatable CI check that compares the Hydra source/edition, MaPi patch digest, Go and Binaryen toolchain, compatibility date, final Wasm digest, engine and ingress manifests and full upload size against the candidate evidence. Distinguish a replacement artifact from a reproduction of the previously deployed build. Existing integration and operational qualification remain on their issues.

## Acceptance evidence

The [local post-commit authority fault report](../../../../../docs/reports/hydra/postcommit-authority-local.md) links simulated unavailable and exception cases for code and refresh to their exact committed receipts, fences and completed cleanup. Hosted and actual provider-replacement evidence remain open.

- [W-001](../../docs/github-issues.md#w-001) A matching synthetic candidate report passes. Changing only the patch digest, full graph size or engine/ingress version causes an explicit, deterministic verification failure. A replacement starts a new evidence set. Keep runtime identifiers that expose account context out of public artifacts.

The [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) specifies setup, action and expected results. Relevant uncertainty remains **Lost receipt, rollback, stale alarm and grant isolation**.

## Tracked work and blockers

Roadmap items [W-001](../../docs/github-issues.md#w-001). Existing owners and prerequisites [#133](../../docs/existing-work.md#issue-133).

## Other milestones for this item

[Phase 0](../00-poc/c-003-token-release-fencing.md) · [Phase 2](../02-mvp/c-003-token-release-fencing.md)
