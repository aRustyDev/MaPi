# F-001 Issue, rotate and revoke machine keys

[Talos · Prototype](../../milestone/01-prototype.md) · [Inventory](../../FEATURES.md#f-001)

## Delivery

Prove the lifecycle and storage boundary for the issue, rotate and revoke machine keys surface.

## Builds on

[Talos · PoC](../../phase/00-poc/f-001-issued-key-lifecycle.md)

Prerequisite work uses approved implementation and project-scoped writer.

## Implementation

1. Under the existing port, enforce scoped issuance replay and an atomic rotation. Implement the explicit MaPi duplicate-request rules and redacted recovery for a lost rotation response. Preserve one-time secret delivery.

## Acceptance evidence

- [W-002](../../docs/github-issues.md#w-002) Concurrent and post-commit response-loss cases leave at most one successful successor per rotation. Receipt metadata never returns the secret on replay. Fresh checks deny the old key after success and repeated revoke yields the documented terminal conflict.
  - **Lost issue response and request-ID ownership**. Stable same-owner replay returns the same ID and Location with no secret. Changed body and different same-project owner conflict without disclosure. The other project receives only its own record
  - **Concurrent rotation and reply loss**. Exactly one successor is active, its secret is emitted once, and old key verification denies. A repeated rotation returns a terminal error. No automatic second rotation occurs
  - **Ambiguous revoke versus a fresh duplicate**. The initial success is 204 when observed. A repeated revoke reports the pinned conflict and retained detail is revoked. Future verify denies

[Fixture details](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-002](../../docs/github-issues.md#w-002) Prove safe Talos issuance and rotation after ambiguous replies. Plan dependency [W-001](../../docs/github-issues.md#w-001). Existing issue gates [#145](https://github.com/aRustyDev/MaPi/issues/145).

Remaining question concerns ambiguous response recovery and old-key retirement.

## Other milestones

[Talos · PoC](../../phase/00-poc/f-001-issued-key-lifecycle.md) · [Talos · Production](../../phase/03-production/f-001-issued-key-lifecycle.md)
