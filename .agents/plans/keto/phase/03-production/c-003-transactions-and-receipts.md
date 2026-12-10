# C-003 Transactions, freshness and receipts in Keto Production

[C-003 inventory](../../CAPABILITIES.md#c-003) · [Milestone hub](../../milestone/03-production.md)

## Delivery

Rehearse primary-loss recovery, revocation safety and the reconciled authority switch for the adopted production backend. W-008 retains its existing issue title and criterion. [Recovery profile and approval](../../docs/recovery.md) · [ADR 0001](../../adrs/0001-acknowledged-writes-and-primary-loss.md)

## Builds on

Build on the [MVP plan](../02-mvp/c-003-transactions-and-receipts.md). Pin the production backend and accepted-history mechanism. Qualify uncached Hyperdrive and migration privileges when PostgreSQL is selected.

## Implementation

1. Qualify independent journal settlement or synchronous replication of the entire protected transaction. Witness newer grant and revoke acknowledgments, lose the primary before local fencing, then verify the terminal accepted point and reconcile owner, receipt, policy and audit state from the older backup. [Profile-specific acceptance](spec.md#acceptance)
2. Shadow only the reviewed Admin graph subset on the selected staging candidate. Backfill at a known generation, stop new writes, reconcile admitted intents, drain old writers and verify the active authority before promotion. Reapply later Keto changes to the selected rollback authority before reopening there.

## Acceptance evidence

- [W-008](../../docs/github-issues.md#w-008) Restore every acknowledged operation for the scoped failure case and prove current checks honor the revoke. Verify exact imported ownership and receipts, record recovery against the proposed 60-minute RTO and keep authority fenced if the required durable chain or newly acknowledged state cannot be proven.
  - **Restore a post-backup revoke and grant**. Zero acknowledged changes lost within approved fault scope. The revoke still denies and the independent grant allows. Receipt and audit identifiers match and measured RTO meets the gate
- [W-009](../../docs/github-issues.md#w-009) Compare graph and scoped decisions and test legacy/stale writers, retry ownership and a revoked grant before and after the switch. State and audit agree after both directions. Unresolved disagreements leave grants fenced.
  - **Pause and roll back a grant authority generation**. New and waiting writes receive retryable failure. Admitted work has one terminal outcome. Stale generation rejects, no revoked credential resumes automatically, and the reconciled history remains available to authorized readers

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Issues and blockers

- [W-008](../../docs/github-issues.md#w-008). After [W-003](../../docs/github-issues.md#w-003) · [W-007](../../docs/github-issues.md#w-007). Existing references [#140](../../docs/existing-work.md#issue-140) · [#148](../../docs/existing-work.md#issue-148) · [#188](../../docs/existing-work.md#issue-188).
- [W-009](../../docs/github-issues.md#w-009). After [W-007](../../docs/github-issues.md#w-007) · [W-008](../../docs/github-issues.md#w-008). Existing references [#67](../../docs/existing-work.md#issue-67) · [#130](../../docs/existing-work.md#issue-130) · [#188](../../docs/existing-work.md#issue-188) · [#189](../../docs/existing-work.md#issue-189).

Hold the candidate for an unverified durable chain, conflicting owner records or a surviving old writer. Qualify bridge pinning and pool isolation when the selected profile uses a PostgreSQL bridge. Estimated size XL.

## Other milestones for this item

[Prototype](../01-prototype/c-003-transactions-and-receipts.md) · [MVP](../02-mvp/c-003-transactions-and-receipts.md)
