# C-003 Postgres transactions, freshness and receipts in Keto Prototype

[C-003 inventory](../../CAPABILITIES.md#c-003) · [Milestone hub](../../milestone/01-prototype.md)

## Delivery

For the approved SQLite profile, use the project decision's scoped SQLite transaction, durable marker, freshness and cancellation cases. The Hyperdrive, connection and pool criteria on this page describe the alternate PostgreSQL profile. [Selected-profile gate mapping](../../../../../docs/src/adrs/keto/private-staging.md#prototype-gate-mapping) · [Owner SPEC](workers/project-authority-prototype.md)

## Builds on

Start from [E-03](../../docs/assessment.md#e-03) · [E-06](../../docs/assessment.md#e-06). For SQLite, record the private binding, owner class and migration, exact graph scope and policy. For the PostgreSQL comparison, record uncached Hyperdrive and distinct runtime and migration roles.

## Implementation

1. For SQLite, pin the graph to the owning object and exercise mixed-write rollback, cancellation before admission, lost response after admission, durable marker replay after restart, and the first fresh check after revoke.
2. For the PostgreSQL comparison, extend the failure tests across the transaction-pinned host interface and uncached Hyperdrive. Qualify runtime versus migration roles, snapshot consistency, abort/cancel handling, confirmed outcome and pool cleanup across retries.

## Acceptance evidence

- [W-003](../../docs/github-issues.md#w-003) Apply mixed-result writes, lost response, timeout, cancellation and read-after-revoke to the selected SQLite owner. Resolve an uncertain outcome with the durable marker committed in the same owning transaction. For PostgreSQL also verify that pool reuse carries no tenant or transaction context. Public grant receipts are covered by the hosted mutation work.
  - **Abort a mixed change batch**. Known abort leaves an unchanged graph and never acknowledges success. Ambiguous commit resolves to one signed-off terminal outcome without state or connection bleed
  - **Check again after committed revoke**. Every fresh check denies the revoked authority. The adjacent policy remains intact and invalid or stale state cannot yield an allow

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Issues and blockers

- [W-003](../../docs/github-issues.md#w-003). After [W-001](../../docs/github-issues.md#w-001) · [W-002](../../docs/github-issues.md#w-002). Existing references [#140](../../docs/existing-work.md#issue-140) · [#149](../../docs/existing-work.md#issue-149).

Open question. Bridge pinning and durable operation completion. Hold the milestone gate for pool or transaction leakage and ambiguous outcomes. Estimated size XL.

## Other milestones for this item

[MVP](../02-mvp/c-003-transactions-and-receipts.md) · [Production](../03-production/c-003-transactions-and-receipts.md)
