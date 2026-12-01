# C-003 · Go/Wasm Worker runtimes and Postgres transaction affinity

[Production milestone](../../milestone/04-production.md) · [Inventory entry](../../CAPABILITIES.md#c-003)

## Objective

Qualify approved Worker/Postgres workloads together.

## Implementation and prior evidence

Build on the [MVP plan](../02-mvp/c-003-wasm-and-postgres.md) for this item and the [source contract](../../docs/source-spec.md).

Run sustained and burst traffic on the exact artifact set and collect resource and connection measurements.

## Acceptance evidence

Record remaining headroom and hot-tenant influence. A measured fallback, if needed, repeats parity and isolation checks.

## Tracked work and blockers

Use the current component outcomes and the dependency order in the production issue index. Existing issues below remain the authority for their own gates.

Existing evidence and dependencies [#110](../../docs/existing-work.md#issue-110), [#128](../../docs/existing-work.md#issue-128), [#135](../../docs/existing-work.md#issue-135), [#164](../../docs/existing-work.md#issue-164).

Integrated production work [W-001](../../docs/github-issues.md#w-001), [W-002](../../docs/github-issues.md#w-002).

Other plans for this item [PoC](../00-poc/c-003-wasm-and-postgres.md) · [Prototype](../01-prototype/c-003-wasm-and-postgres.md) · [MVP](../02-mvp/c-003-wasm-and-postgres.md).
