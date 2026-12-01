# C-002 · Project owner, exact SQLite and transaction bridge

[Prototype milestone](../../milestone/01-prototype.md) · [Inventory entry](../../CAPABILITIES.md#c-002)

## Objective

Qualify bounded SQLite and authoritative movement.

## Implementation and prior evidence

Build on the [PoC plan](../00-poc/c-002-sqlite-owner-and-bridge.md) for this item and the [source contract](../../docs/source-spec.md).

Exercise exact typed/large values, transaction/lock equivalence, full preflight and writer drain on representative data.

## Acceptance evidence

Reconcile source and target bytes/digests and reject stale writer and unsupported-state commits. Match caveats to the tested artifact.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Atomic owner changes, namespaced ownership and bounded relocated data**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#8](../../docs/existing-work.md#issue-8), [#9](../../docs/existing-work.md#issue-9), [#10](../../docs/existing-work.md#issue-10), [#11](../../docs/existing-work.md#issue-11), [#12](../../docs/existing-work.md#issue-12), [#13](../../docs/existing-work.md#issue-13), [#14](../../docs/existing-work.md#issue-14), [#15](../../docs/existing-work.md#issue-15), [#16](../../docs/existing-work.md#issue-16), [#17](../../docs/existing-work.md#issue-17), [#18](../../docs/existing-work.md#issue-18), [#20](../../docs/existing-work.md#issue-20), [#22](../../docs/existing-work.md#issue-22), [#29](../../docs/existing-work.md#issue-29), [#32](../../docs/existing-work.md#issue-32), [#34](../../docs/existing-work.md#issue-34).

Other plans for this item [PoC](../00-poc/c-002-sqlite-owner-and-bridge.md) · [Compatibility and Ory adoption](../03-parity/c-002-sqlite-owner-and-bridge.md) · [Production](../04-production/c-002-sqlite-owner-and-bridge.md).
