# F-008 · Durable mutation audit, event history and retention

[PoC milestone](../../milestone/00-poc.md) · [Inventory entry](../../FEATURES.md#f-008)

## Objective

Establish that product mutation and audit share a commit.

## Implementation and prior evidence

Build on the [pinned evidence](../../docs/assessment.md) and [source specification](../../docs/source-spec.md).

Use the pinned native fixture and workerd baseline to compare successful and failing audited writes.

## Acceptance evidence

A failed audit write rolls back the mutation and a successful write has its attributable audit record.

## Tracked work and blockers

Retain historical baseline results. Ory production adoption is a later gate.

Existing evidence and dependencies [#25](../../docs/existing-work.md#issue-25).

Other plans for this item [Prototype](../01-prototype/f-008-audit-and-events.md) · [Compatibility and Ory adoption](../03-parity/f-008-audit-and-events.md) · [Production](../04-production/f-008-audit-and-events.md).
