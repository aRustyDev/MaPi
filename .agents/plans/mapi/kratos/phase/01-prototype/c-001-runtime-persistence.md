# C-001 Go/Wasm and transactional Postgres in Kratos Prototype

[Inventory row](../../CAPABILITIES.md#c-001) · [Milestone](../../milestone/01-prototype.md)

## Delivery

- Define and verify the Kratos identity ownership and schema contract.

## Builds on

[Kratos PoC plan](../../phase/00-poc/c-001-runtime-persistence.md) · [E-01](../../docs/assessment.md#e-01) · [E-03](../../docs/assessment.md#e-03) · [E-08](../../docs/assessment.md#e-08). Successful #144 evidence and #138 deployment.

## Implementation steps

1. Make a verified MaPi project route derive one Kratos network/database ownership scope and a versioned identity schema. Specify a stable mapping from MaPi identity to Kratos identity and persist versioned mutation keys with each committable scoped administrative operation.

## Acceptance evidence

- [W-003](../../docs/github-issues.md#w-003). Compare two projects with the same external identifiers, repeat one mapping operation after an ambiguous response, and verify stable owner, conflict behavior and cardinality from direct scoped inspection.
  - **Retry a scoped operator mutation**. The matching scoped retry returns the original identity and one receipt. Different body conflicts, other owners receive independent outcomes and no cross-project identity.
  - **Reject the invalid identity schema**. Return the classified schema error and leave identities and ownership mappings unchanged.

[Compatibility cases](../../docs/source-spec.md#compatibility-and-acceptance-cases)

## Issues and blockers

- [W-003](../../docs/github-issues.md#w-003) · after [W-001](../../docs/github-issues.md#w-001), [W-002](../../docs/github-issues.md#w-002) · Existing related work [#129](https://github.com/aRustyDev/mapi/issues/129), [#138](https://github.com/aRustyDev/mapi/issues/138), [#147](https://github.com/aRustyDev/mapi/issues/147).

Open question. PG protocol, verifier, package and migration cost.

## Other milestones for this item

[Kratos PoC](../../phase/00-poc/c-001-runtime-persistence.md) · [Kratos MVP](../../phase/02-mvp/c-001-runtime-persistence.md) · [Kratos Production](../../phase/03-production/c-001-runtime-persistence.md)
