# C-006 Credential continuity, recovery and authority transfer in Kratos MVP

[Inventory row](../../CAPABILITIES.md#c-006) · [Milestone](../../milestone/02-mvp.md)

## Delivery

- Qualify one-time verification and account recovery behavior.

## Builds on

[E-05](../../docs/assessment.md#e-05) · [E-08](../../docs/assessment.md#e-08) · [E-09](../../docs/assessment.md#e-09). Exact candidate, fail-closed control and replay proof.

## Implementation steps

1. Cover the approved browser email code flows via Kratos and the frontend adapter. Preserve one-time token transitions, expiry, uniform external response for unknown recipients, and the restricted post-recovery settings session.

## Acceptance evidence

- [W-007](../../docs/github-issues.md#w-007). Record exact flow/state transitions for valid, consumed, expired and foreign context and measure whether public responses distinguish known and unknown addresses. Confirm expired recovery cannot change credentials.
  - **Redeem verification code once**. The authorized address changes once. Replay, wrong scope and expiry cause no second transition.
  - **Recover without turning the flow into a reusable login**. Public outcomes meet the approved enumeration policy. Only the valid flow grants restricted settings, expired/replayed codes cannot replace credentials, and old-session behavior matches the lifecycle contract.

[Compatibility cases](../../docs/source-spec.md#compatibility-and-acceptance-cases)

## Issues and blockers

- [W-007](../../docs/github-issues.md#w-007) · after [W-005](../../docs/github-issues.md#w-005), [W-006](../../docs/github-issues.md#w-006) · Existing related work [#143](https://github.com/aRustyDev/mapi/issues/143), [#147](https://github.com/aRustyDev/mapi/issues/147).

Open question. Eligible WAL, cohort invalidation and RTO.

## Other milestones for this item

[Kratos Production](../../phase/03-production/c-006-recovery-cutover.md)
