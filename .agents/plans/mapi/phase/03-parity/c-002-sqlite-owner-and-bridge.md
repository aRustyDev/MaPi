# C-002 · Project owner, exact SQLite and transaction bridge

[Compatibility and Ory adoption milestone](../../milestone/03-parity.md) · [Inventory entry](../../CAPABILITIES.md#c-002)

## Objective

Connect scoped owner commits to delegated state.

## Implementation and prior evidence

Build on the [Prototype plan](../01-prototype/c-002-sqlite-owner-and-bridge.md) for this item and the [source contract](../../docs/source-spec.md).

Exercise claim and deletion flows across independent owners under authoritative checks.

## Acceptance evidence

Revocation or movement cannot reauthorize a stale writer. No foreign user, grant or audit state enters a tenant-filtered restore.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Atomic owner changes, namespaced ownership and bounded relocated data**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#67](../../docs/existing-work.md#issue-67), [#75](../../docs/existing-work.md#issue-75), [#76](../../docs/existing-work.md#issue-76).

Other plans for this item [PoC](../00-poc/c-002-sqlite-owner-and-bridge.md) · [Prototype](../01-prototype/c-002-sqlite-owner-and-bridge.md) · [Production](../04-production/c-002-sqlite-owner-and-bridge.md).
