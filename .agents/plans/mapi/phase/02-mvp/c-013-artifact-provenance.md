# C-013 · Reproducible candidate, pins and deployment provenance

[MVP milestone](../../milestone/02-mvp.md) · [Inventory entry](../../CAPABILITIES.md#c-013)

## Objective

Record exact hosted pilot provenance.

## Implementation and prior evidence

Build on the [Prototype plan](../01-prototype/c-013-artifact-provenance.md) for this item and the [source contract](../../docs/source-spec.md).

For each selected runtime collect build hashes, deployment identifiers and effective versions before rerun.

## Acceptance evidence

Results, configs and release conditions point to the same observed artifact.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Pin versions, hashes and source to every test before releasing**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#49](../../docs/existing-work.md#issue-49), [#50](../../docs/existing-work.md#issue-50), [#132](../../docs/existing-work.md#issue-132), [#135](../../docs/existing-work.md#issue-135), [#163](../../docs/existing-work.md#issue-163), [#164](../../docs/existing-work.md#issue-164).

Other plans for this item [PoC](../00-poc/c-013-artifact-provenance.md) · [Prototype](../01-prototype/c-013-artifact-provenance.md) · [Production](../04-production/c-013-artifact-provenance.md).
