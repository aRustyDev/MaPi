# C-003 · Go/Wasm Worker runtimes and Postgres transaction affinity

[MVP milestone](../../milestone/02-mvp.md) · [Inventory entry](../../CAPABILITIES.md#c-003)

## Objective

Qualify hosted Hydra and transaction behavior for the selected pilot.

## Implementation and prior evidence

Build on the [Prototype plan](../01-prototype/c-003-wasm-and-postgres.md) for this item and the [source contract](../../docs/source-spec.md).

Pin the approved engine and proof scope, then verify transaction affinity and separate migration/runtime roles.

## Acceptance evidence

Hosted commit, rollback and cancellation are shown on the actual handler. Classify logical SQL cycles separately from physical database rounds.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Approved edition, pinned builds, migrations and authoritative database reads**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#49](../../docs/existing-work.md#issue-49), [#132](../../docs/existing-work.md#issue-132), [#133](../../docs/existing-work.md#issue-133), [#135](../../docs/existing-work.md#issue-135), [#137](../../docs/existing-work.md#issue-137), [#161](../../docs/existing-work.md#issue-161), [#162](../../docs/existing-work.md#issue-162), [#163](../../docs/existing-work.md#issue-163), [#164](../../docs/existing-work.md#issue-164).

Other plans for this item [PoC](../00-poc/c-003-wasm-and-postgres.md) · [Prototype](../01-prototype/c-003-wasm-and-postgres.md) · [Production](../04-production/c-003-wasm-and-postgres.md).
