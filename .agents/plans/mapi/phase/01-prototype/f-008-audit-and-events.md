# F-008 · Durable mutation audit, event history and retention

[Prototype milestone](../../milestone/01-prototype.md) · [Inventory entry](../../FEATURES.md#f-008)

## Objective

Qualify bounded historical audit reconciliation through owner movement.

## Implementation and prior evidence

Build on the [PoC plan](../00-poc/f-008-audit-and-events.md) for this item and the [source contract](../../docs/source-spec.md).

Compare preserved event history, scope and cursor/proof boundaries on a final-candidate migration fixture.

## Acceptance evidence

Event bytes and identity digests reconcile by project while foreign audit is excluded.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Atomic audit and current grants, no payload leakage, independently verifiable restore**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#14](../../docs/existing-work.md#issue-14), [#15](../../docs/existing-work.md#issue-15), [#19](../../docs/existing-work.md#issue-19).

Other plans for this item [PoC](../00-poc/f-008-audit-and-events.md) · [Compatibility and Ory adoption](../03-parity/f-008-audit-and-events.md) · [Production](../04-production/f-008-audit-and-events.md).
