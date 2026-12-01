# C-005 Recovery and current-authority fencing in Keto MVP

[C-005 inventory](../../CAPABILITIES.md#c-005) · [Milestone hub](../../milestone/02-mvp.md)

## Delivery

Resolve ambiguous delegated-grant writes with scoped receipts.

## Builds on

Start from [E-03](../../docs/assessment.md#e-03) · [E-06](../../docs/assessment.md#e-06) · [E-08](../../docs/assessment.md#e-08). Prerequisite evidence includes rpo/rto gate, one writer and target project owner.

## Implementation

1. Add or verify scoped mutation keys, terminal receipts and reconciliation for createGrant and deleteGrant. The authoritative project owner must fence each write at commit, and ambiguous retries must query or resume an existing operation. Protect product state and the audit effect across interruptions.

## Acceptance evidence

- [W-005](../../docs/github-issues.md#w-005) Lose an acknowledged reply, retry the same key, change the body, and reuse the key as an unrelated owner. Verify one terminal result, one grant or revoke and exactly one success audit when committed. Pause an admitted operation before the commit check and prove a later revoke prevents mutation and audit.
  - **Revoke during an admitted Admin write**. Absent CSRF rejects before mutation. The revoked operation has no committed product change and no success audit
  - **Lose and retry a MaPi grant reply**. Same-scope replay returns the original result and produces exactly one success audit. Changed payload conflicts. Other owner never receives the original result

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Issues and blockers

- [W-005](../../docs/github-issues.md#w-005). After [W-003](../../docs/github-issues.md#w-003) · [W-004](../../docs/github-issues.md#w-004). Existing references [#67](../../docs/existing-work.md#issue-67) · [#72](../../docs/existing-work.md#issue-72) · [#129](../../docs/existing-work.md#issue-129) · [#148](../../docs/existing-work.md#issue-148).

Open question. Independent WAL, revoke receipt and compensating guard. Hold the milestone gate for unverified revocation or surviving old writer. Estimated size XL.

## Other milestones for this item

[Production](../../phase/03-production/c-005-recovery-authority.md)
