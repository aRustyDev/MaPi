# C-001 · Worker ingress, Static Assets and scoped routing

[Prototype milestone](../../milestone/01-prototype.md) · [Inventory entry](../../CAPABILITIES.md#c-001)

## Objective

Prove asset and ingress separation.

## Implementation and prior evidence

Build on the [PoC plan](../00-poc/c-001-worker-ingress-and-assets.md) for this item and the [source contract](../../docs/source-spec.md).

Serve assets through the Worker binding and address one owner per validated origin.

## Acceptance evidence

A browser can load official assets while two origin-scoped owner workloads stay isolated.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Keep stable public origins, versioned routes and bound owner calls**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#29](../../docs/existing-work.md#issue-29), [#30](../../docs/existing-work.md#issue-30), [#31](../../docs/existing-work.md#issue-31), [#33](../../docs/existing-work.md#issue-33).

Other plans for this item [PoC](../00-poc/c-001-worker-ingress-and-assets.md) · [MVP](../02-mvp/c-001-worker-ingress-and-assets.md) · [Compatibility and Ory adoption](../03-parity/c-001-worker-ingress-and-assets.md).
