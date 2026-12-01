# C-003 Postgres transactions, freshness and receipts in Keto Prototype

[C-003 inventory](../../CAPABILITIES.md#c-003) · [Milestone hub](../../milestone/01-prototype.md)

## Delivery

Verify Keto Postgres transaction and freshness boundaries.

## Builds on

Start from [E-03](../../docs/assessment.md#e-03) · [E-06](../../docs/assessment.md#e-06). Prerequisite evidence includes hyperdrive without query cache, migration role.

## Implementation

1. Extend candidate failure tests around an asynchronous, transaction-pinned host interface over uncached Hyperdrive. Compare runtime and migration roles, abort/cancel handling, transaction rollback and confirmed SQL outcome across Worker restart. Verify the authority reads revision, policy and graph through one explicitly selected database snapshot or a validated equivalent.

## Acceptance evidence

- [W-003](../../docs/github-issues.md#w-003) Inject mixed-result writes, lost commit response, timeout, cancellation, and read-after-revoke. Pool reuse leaves no tenant or transaction context behind. Known abort rolls back the entire mutation. Resolve an unknown outcome using the proof transaction marker. Public grant receipts are covered by the hosted mutation work.
  - **Abort a mixed change batch**. Known abort leaves an unchanged graph and never acknowledges success. Ambiguous commit resolves to one signed-off terminal outcome without state or connection bleed
  - **Check again after committed revoke**. Every fresh check denies the revoked authority. The adjacent policy remains intact and invalid or stale state cannot yield an allow

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Issues and blockers

- [W-003](../../docs/github-issues.md#w-003). After [W-001](../../docs/github-issues.md#w-001) · [W-002](../../docs/github-issues.md#w-002). Existing references [#140](../../docs/existing-work.md#issue-140) · [#149](../../docs/existing-work.md#issue-149).

Open question. Bridge pinning and durable operation completion. Hold the milestone gate for pool or transaction leakage and ambiguous outcomes. Estimated size XL.

## Other milestones for this item

[MVP](../../phase/02-mvp/c-003-transactions-and-receipts.md) · [Production](../../phase/03-production/c-003-transactions-and-receipts.md)
