# F-004 · Tenant provisioning, origin routing and project isolation

[Prototype milestone](../../milestone/01-prototype.md) · [Inventory entry](../../FEATURES.md#f-004)

## Objective

Qualify project routing and the singleton-move gate.

## Implementation and prior evidence

Build on the [PoC plan](../00-poc/f-004-project-isolation.md) for this item and the [source contract](../../docs/source-spec.md).

Use a strongly consistent origin registry, then reconcile exact identities and move generations under an independently verified write fence.

## Acceptance evidence

Two projects stay independently routed during representative concurrent relocation. Fail-closed evidence, backup and separate authorization precede the real singleton.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Single authority, frozen generation, exact project and origin identity**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#13](../../docs/existing-work.md#issue-13), [#14](../../docs/existing-work.md#issue-14), [#15](../../docs/existing-work.md#issue-15), [#16](../../docs/existing-work.md#issue-16), [#17](../../docs/existing-work.md#issue-17), [#18](../../docs/existing-work.md#issue-18), [#20](../../docs/existing-work.md#issue-20), [#21](../../docs/existing-work.md#issue-21), [#22](../../docs/existing-work.md#issue-22), [#29](../../docs/existing-work.md#issue-29), [#33](../../docs/existing-work.md#issue-33), [#34](../../docs/existing-work.md#issue-34), [#154](../../docs/existing-work.md#issue-154).

Other plans for this item [PoC](../00-poc/f-004-project-isolation.md) · [MVP](../02-mvp/f-004-project-isolation.md) · [Compatibility and Ory adoption](../03-parity/f-004-project-isolation.md) · [Production](../04-production/f-004-project-isolation.md).
