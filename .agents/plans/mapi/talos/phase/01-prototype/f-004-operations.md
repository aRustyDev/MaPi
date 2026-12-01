# F-004 Expiry, last-used and operator controls

[Talos · Prototype](../../milestone/01-prototype.md) · [Inventory](../../FEATURES.md#f-004)

## Delivery

Prove the lifecycle and storage boundary for the expiry, last-used and operator controls surface.

## Builds on

[E6](../../docs/assessment.md#e6) · [E7](../../docs/assessment.md#e7) · [E8](../../docs/assessment.md#e8)

Prerequisite work uses per-project generation and scoped operator access.

## Implementation

1. Keep expiry checks on the synchronous verify path. Bound last-used updates and expiry sweeps, scope maintenance to a project and generation, and prevent stale wake-ups from rewriting lifecycle status.

## Acceptance evidence

- [W-004](../../docs/github-issues.md#w-004) At the expiry boundary, verification denies before any sweep. A delayed last-used write after revoke and object restart leaves the key terminal and never creates a missing record.
  - **Verify across expiry and delayed flush**. Expiry denies independently of sweep. Revoked key stays terminal. Old work updates no status or foreign project

[Fixture details](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-004](../../docs/github-issues.md#w-004) Prove Talos expiry and last-used maintenance stay outside authorization. Plan dependency [W-002](../../docs/github-issues.md#w-002), [W-003](../../docs/github-issues.md#w-003). Existing issue gates [#145](https://github.com/aRustyDev/MaPi/issues/145).

Remaining question concerns maintenance cost and validated reopen criteria.

## Other milestones

[Talos · MVP](../../phase/02-mvp/f-004-operations.md) · [Talos · Production](../../phase/03-production/f-004-operations.md)
