# C-003 SQLite transactions, freshness and receipts in Keto Prototype

[C-003 inventory](../../CAPABILITIES.md#c-003) · [Milestone hub](../../milestone/01-prototype.md)

## Delivery

Verify atomic tuple writes and authoritative reads from the selected SQLite graph owner. The [storage decision](https://github.com/aRustyDev/MaPi/blob/main/docs/src/decisions/keto-private-staging.md) maps the former Hyperdrive requirements to this profile and preserves the alternate PostgreSQL profile.

## Builds on

Start from [E-03](../../docs/assessment.md#e-03) · [E-06](../../docs/assessment.md#e-06). Pin the SQLite class migration and private service binding, then verify trusted tenant and project graph routing.

## Implementation

1. Exercise abort and cancellation, transaction rollback, and outcomes recovered from the scoped receipt across workerd restart. Keep indexed reads and the transaction in the same SQLite graph object. Acknowledge mutations after storage sync.

## Acceptance evidence

- [W-003](../../docs/github-issues.md#w-003) Inject mixed-result writes, lost commit response, timeout, cancellation, and read-after-revoke. An independent object with overlapping identifiers remains isolated. A known pre-dispatch abort leaves both tuples and marker unchanged. Resolve a lost acknowledgment using the receipt committed with the batch. Product grant receipts are covered by the hosted Admin mutation work.
  - **Abort a mixed change batch**. Known abort leaves an unchanged graph and never acknowledges success. Ambiguous commit resolves to one durable outcome without scope bleed
  - **Check again after committed revoke**. Every fresh check denies the revoked authority. The adjacent policy remains intact and invalid or stale state cannot yield an allow

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Issues and blockers

- [W-003](../../docs/github-issues.md#w-003). After [W-001](../../docs/github-issues.md#w-001) · [W-002](../../docs/github-issues.md#w-002). Existing references [#140](../../docs/existing-work.md#issue-140) · [#149](../../docs/existing-work.md#issue-149).

The [qualification report](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/keto-prototype-qualification.md) records the exact candidate, the hosted receipt run and the local failure tests.

## Other milestones for this item

[MVP](../../phase/02-mvp/c-003-transactions-and-receipts.md) · [Production](../../phase/03-production/c-003-transactions-and-receipts.md)
