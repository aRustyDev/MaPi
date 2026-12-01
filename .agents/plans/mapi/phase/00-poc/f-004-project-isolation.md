# F-004 · Tenant provisioning, origin routing and project isolation

[PoC milestone](../../milestone/00-poc.md) · [Inventory entry](../../FEATURES.md#f-004)

## Objective

Reproduce isolated project provisioning and the baseline owner.

## Implementation and prior evidence

Build on the [pinned evidence](../../docs/assessment.md) and [source specification](../../docs/source-spec.md).

Provision a synthetic project on a clean pinned build, capturing the schema and hosted version.

## Acceptance evidence

The empty DB initializes and creates the expected owner and audit records. Scope stays confined to the isolated fixture.

## Tracked work and blockers

Retain historical baseline results. Ory production adoption is a later gate.

Existing evidence and dependencies [#23](../../docs/existing-work.md#issue-23), [#26](../../docs/existing-work.md#issue-26).

Other plans for this item [Prototype](../01-prototype/f-004-project-isolation.md) · [MVP](../02-mvp/f-004-project-isolation.md) · [Compatibility and Ory adoption](../03-parity/f-004-project-isolation.md) · [Production](../04-production/f-004-project-isolation.md).
