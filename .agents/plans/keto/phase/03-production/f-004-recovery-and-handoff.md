# F-004 Grant recovery and authority handoff in Keto Production

[F-004 inventory](../../FEATURES.md#f-004) · [Milestone hub](../../milestone/03-production.md)

## Delivery

Rehearse scoped primary-loss recovery and revocation safety for the candidate backend. Rehearse planned grant authority switch and reconciled rollback separately. Publish the Keto component release evidence and handoff.

## Builds on

Start from [E-06](../../docs/assessment.md#e-06) · [E-08](../../docs/assessment.md#e-08). Prerequisite evidence includes approved candidate and independent state evidence.

## Implementation

1. Qualify the candidate durability mechanism using an older base and independently witnessed acknowledgments. Make the active primary unavailable before local fencing, exclude the old generation and verify the terminal accepted point before restore and approved reopening. [Loss-first evidence](../../adrs/0001-acknowledged-writes-and-primary-loss.md#gate-loss-before-fencing)
2. Shadow only the reviewed Admin graph subset on the selected staging candidate. Backfill at a known generation, stop new writes, reconcile admitted intents, drain old writers and verify the active authority before promotion. Reapply later Keto changes to the selected rollback authority before reopening there.
3. Package the selected ref, edition, policy and schema digests, compatibility matrix, test identities and artifacts, recovery result, upgrade/patch owner and measured capacity. Record remaining compatibility gaps and link the existing assembled application trackers as consumers.

## Acceptance evidence

- [W-008](../../docs/github-issues.md#w-008) Restore every acknowledged operation for the scoped failure case and prove current checks honor the revoke. Verify exact imported ownership and receipts, record recovery against the proposed 60-minute RTO and keep authority fenced if the required durable chain or newly acknowledged state cannot be proven.
  - **Restore a post-backup revoke and grant**. Zero acknowledged changes lost within approved fault scope. The revoke still denies and the independent grant allows. Receipt and audit identifiers match and measured RTO meets the gate
- [W-009](../../docs/github-issues.md#w-009) Compare graph and scoped decisions and test legacy/stale writers, retry ownership and a revoked grant before and after the switch. State and audit agree after both directions. Unresolved disagreements leave grants fenced.
  - **Pause and roll back a grant authority generation**. New and waiting writes receive retryable failure. Admitted work has one terminal outcome. Stale generation rejects, no revoked credential resumes automatically, and the reconciled history remains available to authorized readers
- [W-010](../../docs/github-issues.md#w-010) The component package is reproducible, names evidence and reviewers, and lists any held gates. It identifies the precise supported delegation profile and the boundary for the future application roadmap.

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Issues and blockers

- [W-008](../../docs/github-issues.md#w-008). After [W-003](../../docs/github-issues.md#w-003) · [W-007](../../docs/github-issues.md#w-007). Existing references [#140](../../docs/existing-work.md#issue-140) · [#148](../../docs/existing-work.md#issue-148) · [#188](../../docs/existing-work.md#issue-188).
- [W-009](../../docs/github-issues.md#w-009). After [W-007](../../docs/github-issues.md#w-007) · [W-008](../../docs/github-issues.md#w-008). Existing references [#67](../../docs/existing-work.md#issue-67) · [#130](../../docs/existing-work.md#issue-130) · [#188](../../docs/existing-work.md#issue-188) · [#189](../../docs/existing-work.md#issue-189).
- [W-010](../../docs/github-issues.md#w-010). After [W-008](../../docs/github-issues.md#w-008) · [W-009](../../docs/github-issues.md#w-009). Existing references [#130](../../docs/existing-work.md#issue-130) · [#150](../../docs/existing-work.md#issue-150) · [#185](../../docs/existing-work.md#issue-185) · [#187](../../docs/existing-work.md#issue-187) · [#188](../../docs/existing-work.md#issue-188) · [#189](../../docs/existing-work.md#issue-189).

Open question. Provider failure domain and exact rollback compatibility. Hold the milestone gate for primary loss proof and safe reversal. Estimated size XL.
