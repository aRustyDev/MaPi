# C-001 Go/Wasm and transactional Postgres in Kratos Production

[Inventory row](../../CAPABILITIES.md#c-001) · [Milestone](../../milestone/03-production.md)

## Delivery

- Prove Kratos database failover preserves acknowledged security changes.

## Builds on

[Kratos MVP plan](../../phase/02-mvp/c-001-runtime-persistence.md) · [E-01](../../docs/assessment.md#e-01) · [E-03](../../docs/assessment.md#e-03) · [E-08](../../docs/assessment.md#e-08). Successful #144 evidence and #138 deployment.

## Implementation steps

1. Select a verified PostgreSQL failover class and a recovery fence for live identity decisions. Simulate loss of the primary after acknowledged password and session changes and verify independent receipts against the recovered database.

## Acceptance evidence

- [W-010](../../docs/github-issues.md#w-010). Restore a verified backup with its durable WAL tail or promote its eligible replica. The old credential, disabled identity and revoked sessions stay unusable. Meet zero acknowledged security changes lost and the proposed 60-minute RTO for the declared fault class, or keep the cohort fenced.
  - **Restore a post-backup password change and revoke**. The new password works, the old one and revoked or disabled state remain denied. Resume only within the verified fault model and after the recovery fence is cleared.

[Compatibility cases](../../docs/source-spec.md#compatibility-and-acceptance-cases)

## Issues and blockers

- [W-010](../../docs/github-issues.md#w-010) · after [W-009](../../docs/github-issues.md#w-009) · Existing related work [#138](https://github.com/aRustyDev/mapi/issues/138), [#142](https://github.com/aRustyDev/mapi/issues/142), [#188](https://github.com/aRustyDev/mapi/issues/188).

Open question. PG protocol, verifier, package and migration cost.

## Other milestones for this item

[Kratos PoC](../../phase/00-poc/c-001-runtime-persistence.md) · [Kratos Prototype](../../phase/01-prototype/c-001-runtime-persistence.md) · [Kratos MVP](../../phase/02-mvp/c-001-runtime-persistence.md)
