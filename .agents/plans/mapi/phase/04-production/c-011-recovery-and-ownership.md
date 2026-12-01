# C-011 · Fenced migration, independent recovery and reopening

[Production milestone](../../milestone/04-production.md) · [Inventory entry](../../CAPABILITIES.md#c-011)

## Objective

Prove combined composed-state rollback and reopening.

## Implementation and prior evidence

Build on the [MVP plan](../02-mvp/c-011-recovery-and-ownership.md) for this item and the [source contract](../../docs/source-spec.md).

Define domain-specific RPO/RTO and run the independent-receipt primary-loss drill where a post-backup acknowledgment is promised.

## Acceptance evidence

Account for scoped identity, grant and credential effects plus audit and downstream session state before reopening.

## Tracked work and blockers

Use the current component outcomes and the dependency order in the production issue index. Existing issues below remain the authority for their own gates.

Existing evidence and dependencies [#18](../../docs/existing-work.md#issue-18), [#21](../../docs/existing-work.md#issue-21), [#48](../../docs/existing-work.md#issue-48), [#75](../../docs/existing-work.md#issue-75), [#135](../../docs/existing-work.md#issue-135), [#154](../../docs/existing-work.md#issue-154), [#165](../../docs/existing-work.md#issue-165), [#167](../../docs/existing-work.md#issue-167), [#168](../../docs/existing-work.md#issue-168), [#170](../../docs/existing-work.md#issue-170).

Integrated production work [W-003](../../docs/github-issues.md#w-003), [W-005](../../docs/github-issues.md#w-005).

Other plans for this item [PoC](../00-poc/c-011-recovery-and-ownership.md) · [Prototype](../01-prototype/c-011-recovery-and-ownership.md) · [MVP](../02-mvp/c-011-recovery-and-ownership.md).

## Composed evidence

Use [#170](https://github.com/aRustyDev/MaPi/issues/170) · [#200](https://github.com/aRustyDev/MaPi/issues/200) · [#209](https://github.com/aRustyDev/MaPi/issues/209) · [#229](https://github.com/aRustyDev/MaPi/issues/229) · [#235](https://github.com/aRustyDev/MaPi/issues/235) in this phase’s acceptance evidence. Check the [application dependency register](../../docs/workstream-dependencies.md) for the producer, consumer and scope of each gate.
