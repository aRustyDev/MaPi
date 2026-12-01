# C-011 · Fenced migration, independent recovery and reopening

[Prototype milestone](../../milestone/01-prototype.md) · [Inventory entry](../../CAPABILITIES.md#c-011)

## Objective

Prove independent custody, mutation fencing and authoritative reopening.

## Implementation and prior evidence

Build on the [PoC plan](../00-poc/c-011-recovery-and-ownership.md) for this item and the [source contract](../../docs/source-spec.md).

Validate a move-bound backup/archive, freeze and resume in an isolated representative rehearsal.

## Acceptance evidence

Hold when old writers, trusted evidence, or complete safe restore is unresolved. A real singleton cutover needs separate authorization.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Each committed result accounted for across the approved failure model**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#15](../../docs/existing-work.md#issue-15), [#16](../../docs/existing-work.md#issue-16), [#17](../../docs/existing-work.md#issue-17), [#18](../../docs/existing-work.md#issue-18), [#19](../../docs/existing-work.md#issue-19), [#20](../../docs/existing-work.md#issue-20), [#21](../../docs/existing-work.md#issue-21), [#22](../../docs/existing-work.md#issue-22), [#154](../../docs/existing-work.md#issue-154).

Other plans for this item [PoC](../00-poc/c-011-recovery-and-ownership.md) · [MVP](../02-mvp/c-011-recovery-and-ownership.md) · [Production](../04-production/c-011-recovery-and-ownership.md).
