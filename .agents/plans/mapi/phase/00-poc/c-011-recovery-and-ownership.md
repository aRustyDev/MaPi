# C-011 · Fenced migration, independent recovery and reopening

[PoC milestone](../../milestone/00-poc.md) · [Inventory entry](../../CAPABILITIES.md#c-011)

## Objective

Establish the observed isolated recovery scope.

## Implementation and prior evidence

Build on the [pinned evidence](../../docs/assessment.md) and [source specification](../../docs/source-spec.md).

Compare baseline bookmark restore, epoch rotation and scoped handoff/session invalidation.

## Acceptance evidence

Record how post-bookmark writes behave. Preserve older evidence without asserting primary-loss durability.

## Tracked work and blockers

Retain historical baseline results. Ory production adoption is a later gate.

Existing evidence and dependencies [#25](../../docs/existing-work.md#issue-25), [#27](../../docs/existing-work.md#issue-27).

Other plans for this item [Prototype](../01-prototype/c-011-recovery-and-ownership.md) · [MVP](../02-mvp/c-011-recovery-and-ownership.md) · [Production](../04-production/c-011-recovery-and-ownership.md).
