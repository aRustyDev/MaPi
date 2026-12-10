# C-002 Private ingress and authoritative session adapter in Hydra Phase 1

[Inventory row](../../CAPABILITIES.md#c-002) · [Milestone](../../milestone/01-prototype.md)

## Delivery

Require stable issuer routing, strong private binding and authoritative project/session revalidation.

## Builds on

[E-04](../../docs/assessment.md#e-04) · [E-07](../../docs/assessment.md#e-07) · [E-08](../../docs/assessment.md#e-08). Project registry, service bindings and Nextgen-compatible authentication.

## Steps

1. Add a repeatable CI check that compares the Hydra source/edition, MaPi patch digest, Go and Binaryen toolchain, compatibility date, final Wasm digest, engine and ingress manifests and full upload size against the candidate evidence. Distinguish a replacement artifact from a reproduction of the previously deployed build. Existing integration and operational qualification remain on their issues.

## Acceptance evidence

The [local logout report](../../../../../docs/reports/hydra/logout-release-local.md) exercises real Nextgen session revocation after a final active authority result. Hosted and external provider-replacement evidence remain open.

- [W-001](../../docs/github-issues.md#w-001) A matching synthetic candidate report passes. Changing only the patch digest, full graph size or engine/ingress version causes an explicit, deterministic verification failure. A replacement starts a new evidence set. Keep runtime identifiers that expose account context out of public artifacts.

The [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) specifies setup, action and expected results. Relevant uncertainty remains **Outage behavior, route aliases and freeze semantics**.

## Tracked work and blockers

Roadmap items [W-001](../../docs/github-issues.md#w-001). Existing owners and prerequisites [#132](../../docs/existing-work.md#issue-132) · [#133](../../docs/existing-work.md#issue-133).

## Other milestones for this item

[Phase 2](../02-mvp/c-002-private-binding-and-session-authority.md)
