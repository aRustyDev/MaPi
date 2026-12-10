# F-002 Delegated grant creation and revocation in Keto Production

[F-002 inventory](../../FEATURES.md#f-002) · [Milestone hub](../../milestone/03-production.md)

## Delivery

Verify grant and revoke acknowledgments after loss before fencing on the candidate durability mechanism. Verify receipt replay again after planned authority reversal. [W-008 rehearsal](../../delivery-roadmap/issue-tasks.md#task-k29)

## Builds on

Build on the [MVP plan](../02-mvp/f-002-grant-mutation.md). Prerequisite evidence includes adapter contract, postgres and target-owner fence.

## Implementation

1. Qualify the chosen provider failover or independent redo mechanism against the declared recovery classes. Take a backup, acknowledge newer scoped grant and revoke operations, record receipts outside the failed system and replace the primary. Compare Policy, SQL, owner control, audit and replay state.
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

Open question. Ownership of slow commits across services. Hold the milestone gate for unresolved stale allow or acknowledgment provenance. Estimated size XL.

## Other milestones for this item

[Prototype](../01-prototype/f-002-grant-mutation.md) · [MVP](../02-mvp/f-002-grant-mutation.md)
