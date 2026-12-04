# F-002 Delegated grant creation and revocation in Keto Prototype

[F-002 inventory](../../FEATURES.md#f-002) · [Milestone hub](../../milestone/01-prototype.md)

## Delivery

Verify Keto Postgres transaction and freshness boundaries.

## Builds on

Start from [E-03](../../docs/assessment.md#e-03) · [E-08](../../docs/assessment.md#e-08). Prerequisite evidence includes adapter contract, postgres and target-owner fence.

## Implementation

1. Extend candidate failure tests around an asynchronous, transaction-pinned host interface over uncached Hyperdrive. Compare runtime and migration roles, abort/cancel handling, transaction rollback and confirmed SQL outcome across Worker restart. Verify the authority reads revision, policy and graph through one explicitly selected database snapshot or a validated equivalent.

## Acceptance evidence

- [W-003](../../docs/github-issues.md#w-003) Inject mixed-result writes, lost commit response, timeout, cancellation, and read-after-revoke. Pool reuse leaves no tenant or transaction context behind. Known abort rolls back the entire mutation. Resolve an unknown outcome using the proof transaction marker. Public grant receipts are covered by the hosted mutation work.
  - [Local SQLite private-handler cancellation evidence](../../../../../../docs/src/reports/keto-scoped-local.md#private-handler-cancellation-boundary) covers pre-dispatch abort and a committed lost reply; PostgreSQL cancellation and rollback remain open.
  - **Abort a mixed change batch**. Known abort leaves an unchanged graph and never acknowledges success. Ambiguous commit resolves to one signed-off terminal outcome without state or connection bleed
  - **Check again after committed revoke**. Every fresh check denies the revoked authority. The adjacent policy remains intact and invalid or stale state cannot yield an allow

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Issues and blockers

- [W-003](../../docs/github-issues.md#w-003). After [W-001](../../docs/github-issues.md#w-001) · [W-002](../../docs/github-issues.md#w-002). Existing references [#140](../../docs/existing-work.md#issue-140) · [#149](../../docs/existing-work.md#issue-149).

Open question. Ownership of slow commits across services. Hold the milestone gate for unresolved stale allow or acknowledgment provenance. Estimated size XL.

## Other milestones for this item

[MVP](../../phase/02-mvp/f-002-grant-mutation.md) · [Production](../../phase/03-production/f-002-grant-mutation.md)
