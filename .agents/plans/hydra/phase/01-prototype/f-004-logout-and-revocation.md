# F-004 Logout and grant-scoped revocation in Hydra Phase 1

[Inventory row](../../FEATURES.md#f-004) · [Milestone](../../milestone/01-prototype.md)

## Delivery

Exercise actual Nextgen sign-out and authoritative token response fencing on the selected build.

## Builds on

[Prior phase](../00-poc/f-004-logout-and-revocation.md). Grant-session binding and private cleanup.

## Steps

1. Add a repeatable CI check that compares the Hydra source/edition, MaPi patch digest, Go and Binaryen toolchain, compatibility date, final Wasm digest, engine and ingress manifests and full upload size against the candidate evidence. Distinguish a replacement artifact from a reproduction of the previously deployed build. Existing integration and operational qualification remain on their issues.

## Acceptance evidence

The [local revocation report](../../../../../docs/reports/hydra/revocation-local.md) records transactional scope, restart evidence and the 128-grant result for its candidate. The [successor report](../../../../../docs/reports/hydra/refresh-replay-local.md) records current revocation error responses and both deterministic refresh replay orderings. [Local logout evidence](../../../../../docs/reports/hydra/logout-release-local.md) exercises real Nextgen form and SDK-style revocation routes after the final authority check. These results do not close the hosted milestone.

- [W-001](../../docs/github-issues.md#w-001) A matching synthetic candidate report passes. Changing only the patch digest, full graph size or engine/ingress version causes an explicit, deterministic verification failure. A replacement starts a new evidence set. Keep runtime identifiers that expose account context out of public artifacts.

The [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) specifies setup, action and expected results. Relevant uncertainty remains **Fences and cleanup after cutover, narrow revocation in OSS**.

## Tracked work and blockers

Roadmap items [W-001](../../docs/github-issues.md#w-001). Existing owners and prerequisites [#132](../../docs/existing-work.md#issue-132) · [#133](../../docs/existing-work.md#issue-133).

## Other milestones for this item

[Phase 0](../00-poc/f-004-logout-and-revocation.md) · [Phase 2](../02-mvp/f-004-logout-and-revocation.md) · [Phase 3](../03-production/f-004-logout-and-revocation.md)
