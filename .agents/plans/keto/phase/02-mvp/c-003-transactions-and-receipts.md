# C-003 Postgres transactions, freshness and receipts in Keto MVP

[C-003 inventory](../../CAPABILITIES.md#c-003) · [Milestone hub](../../milestone/02-mvp.md)

## Delivery

Resolve ambiguous delegated-grant writes with scoped receipts.

## Builds on

Build on the [Prototype plan](../01-prototype/c-003-transactions-and-receipts.md). For the selected private SQLite profile, qualify receipts and the commit guard on the scoped owner and its retained SQLite store. For the alternate PostgreSQL profile, retain the uncached Hyperdrive and migration-role criteria. [Approved profile](../../../../../docs/src/adrs/keto/private-staging.md) · [Owner SPEC](workers/project-authority-mvp.md)

## Implementation

1. Add or verify scoped mutation keys, terminal receipts and reconciliation for createGrant and deleteGrant. The authoritative project owner must fence each write at commit, and ambiguous retries must query or resume an existing operation. Protect product state and the audit effect across interruptions.

## Acceptance evidence

- [W-005](../../docs/github-issues.md#w-005) Lose an acknowledged reply, retry the same key, change the body, and reuse the key as an unrelated owner. Verify one terminal result, one grant or revoke and exactly one success audit when committed. Pause an admitted operation before the commit check and prove a later revoke prevents mutation and audit.
  - **Revoke during an admitted Admin write**. Absent CSRF rejects before mutation. The revoked operation has no committed product change and no success audit
  - **Lose and retry a MaPi grant reply**. Same-scope replay returns the original result and produces exactly one success audit. Changed payload conflicts. Other owner never receives the original result

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Issues and blockers

- [W-005](../../docs/github-issues.md#w-005). After [W-003](../../docs/github-issues.md#w-003) · [W-004](../../docs/github-issues.md#w-004). Existing references [#67](../../docs/existing-work.md#issue-67) · [#72](../../docs/existing-work.md#issue-72) · [#129](../../docs/existing-work.md#issue-129) · [#148](../../docs/existing-work.md#issue-148).

Hold the affected candidate for transaction leakage or an outcome its original receipt cannot reconcile. Apply bridge pinning and pool-isolation gates to the alternate PostgreSQL profile. Estimated size XL.

## Other milestones for this item

[Prototype](../01-prototype/c-003-transactions-and-receipts.md) · [Production](../03-production/c-003-transactions-and-receipts.md)
