# C-001 · Worker ingress, Static Assets and scoped routing

[Compatibility and Ory adoption milestone](../../milestone/03-parity.md) · [Inventory entry](../../CAPABILITIES.md#c-001)

## Objective

Compose public Console and API routes.

## Implementation and prior evidence

Build on the [MVP plan](../02-mvp/c-001-worker-ingress-and-assets.md) for this item and the [source contract](../../docs/source-spec.md).

Compare aliases, bootstrapping, CSP and probes against pinned clients and source.

## Acceptance evidence

Normal users reach the same workflow with expected headers, error cases and readiness observations. Admin mutations never bypass bound owner authorization.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Keep stable public origins, versioned routes and bound owner calls**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#61](../../docs/existing-work.md#issue-61), [#62](../../docs/existing-work.md#issue-62), [#104](../../docs/existing-work.md#issue-104), [#105](../../docs/existing-work.md#issue-105), [#106](../../docs/existing-work.md#issue-106), [#108](../../docs/existing-work.md#issue-108).

Other plans for this item [PoC](../00-poc/c-001-worker-ingress-and-assets.md) · [Prototype](../01-prototype/c-001-worker-ingress-and-assets.md) · [MVP](../02-mvp/c-001-worker-ingress-and-assets.md).
