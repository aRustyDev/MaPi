# F-008 · Durable mutation audit, event history and retention

[Compatibility and Ory adoption milestone](../../milestone/03-parity.md) · [Inventory entry](../../FEATURES.md#f-008)

## Objective

Deliver scoped event history and selected retention, export and background work.

## Implementation and prior evidence

Build on the [Prototype plan](../01-prototype/f-008-audit-and-events.md) for this item and the [source contract](../../docs/source-spec.md).

Compare list and detail separately, then wire documented retention and selected delivery surfaces from the authoritative outbox.

## Acceptance evidence

Exercise filters, empty/foreign results and cursor ties, then rehearse restarts and duplicates without duplicate audit effect.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Atomic audit and current grants, no payload leakage, independently verifiable restore**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#59](../../docs/existing-work.md#issue-59), [#63](../../docs/existing-work.md#issue-63), [#64](../../docs/existing-work.md#issue-64), [#99](../../docs/existing-work.md#issue-99), [#100](../../docs/existing-work.md#issue-100), [#101](../../docs/existing-work.md#issue-101), [#102](../../docs/existing-work.md#issue-102), [#103](../../docs/existing-work.md#issue-103).

Other plans for this item [PoC](../00-poc/f-008-audit-and-events.md) · [Prototype](../01-prototype/f-008-audit-and-events.md) · [Production](../04-production/f-008-audit-and-events.md).
