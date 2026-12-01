# F-001 Identity, schema and owner mapping in Kratos Prototype

[Inventory row](../../FEATURES.md#f-001) · [Milestone](../../milestone/01-prototype.md)

## Delivery

- Define and verify the Kratos identity ownership and schema contract.

## Builds on

[E-04](../../docs/assessment.md#e-04) · [E-08](../../docs/assessment.md#e-08). Verified route-to-network ownership and one-writer handover.

## Implementation steps

1. Make a verified MaPi project route derive one Kratos network/database ownership scope and a versioned identity schema. Specify a stable mapping from MaPi identity to Kratos identity and persist versioned mutation keys with each committable scoped administrative operation.

## Acceptance evidence

- [W-003](../../docs/github-issues.md#w-003). Compare two projects with the same external identifiers, repeat one mapping operation after an ambiguous response, and verify stable owner, conflict behavior and cardinality from direct scoped inspection.
  - **Retry a scoped operator mutation**. The matching scoped retry returns the original identity and one receipt. Different body conflicts, other owners receive independent outcomes and no cross-project identity.
  - **Reject the invalid identity schema**. Return the classified schema error and leave identities and ownership mappings unchanged.

[Compatibility cases](../../docs/source-spec.md#compatibility-and-acceptance-cases)

## Issues and blockers

- [W-003](../../docs/github-issues.md#w-003) · after [W-001](../../docs/github-issues.md#w-001), [W-002](../../docs/github-issues.md#w-002) · Existing related work [#129](https://github.com/aRustyDev/mapi/issues/129), [#138](https://github.com/aRustyDev/mapi/issues/138), [#147](https://github.com/aRustyDev/mapi/issues/147).

Open question. Existing identity namespace and hash import policy.

## Other milestones for this item

[Kratos MVP](../../phase/02-mvp/f-001-identities.md) · [Kratos Production](../../phase/03-production/f-001-identities.md)
