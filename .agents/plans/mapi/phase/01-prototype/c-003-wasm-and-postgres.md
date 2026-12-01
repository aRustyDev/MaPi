# C-003 · Go/Wasm Worker runtimes and Postgres transaction affinity

[Prototype milestone](../../milestone/01-prototype.md) · [Inventory entry](../../CAPABILITIES.md#c-003)

## Objective

Prove candidate runtime capacity and exact bridge semantics.

## Implementation and prior evidence

Build on the [PoC plan](../00-poc/c-003-wasm-and-postgres.md) for this item and the [source contract](../../docs/source-spec.md).

Capture hosted revision/caller/build identity and run the original and mixed-load fixtures.

## Acceptance evidence

Apply the existing Phase 1 budgets or a written exact-candidate exception. Record cold, cancellation, measured memory and remaining issues.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Approved edition, pinned builds, migrations and authoritative database reads**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#1](../../docs/existing-work.md#issue-1), [#4](../../docs/existing-work.md#issue-4), [#5](../../docs/existing-work.md#issue-5), [#8](../../docs/existing-work.md#issue-8), [#9](../../docs/existing-work.md#issue-9), [#22](../../docs/existing-work.md#issue-22), [#31](../../docs/existing-work.md#issue-31).

Other plans for this item [PoC](../00-poc/c-003-wasm-and-postgres.md) · [MVP](../02-mvp/c-003-wasm-and-postgres.md) · [Production](../04-production/c-003-wasm-and-postgres.md).
