# C-013 · Reproducible candidate, pins and deployment provenance

[Prototype milestone](../../milestone/01-prototype.md) · [Inventory entry](../../CAPABILITIES.md#c-013)

## Objective

Bind final Phase 1 measurements to the actual deploying artifact.

## Implementation and prior evidence

Build on the [PoC plan](../00-poc/c-013-artifact-provenance.md) for this item and the [source contract](../../docs/source-spec.md).

Record sanitized Worker, origin, caller and writer inventory under verified provenance.

## Acceptance evidence

The selected candidate is the measured build. Any unresolved inventory or writer provenance keeps the gate closed.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Pin versions, hashes and source to every test before releasing**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#4](../../docs/existing-work.md#issue-4), [#22](../../docs/existing-work.md#issue-22), [#31](../../docs/existing-work.md#issue-31), [#154](../../docs/existing-work.md#issue-154).

Other plans for this item [PoC](../00-poc/c-013-artifact-provenance.md) · [MVP](../02-mvp/c-013-artifact-provenance.md) · [Production](../04-production/c-013-artifact-provenance.md).
