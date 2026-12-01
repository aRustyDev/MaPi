# C-004 · Session authority, refresh release and revocation fencing

[MVP milestone](../../milestone/02-mvp.md) · [Inventory entry](../../CAPABILITIES.md#c-004)

## Objective

Qualify token release and session authority on the pilot.

## Implementation and prior evidence

Build on the [PoC plan](../00-poc/c-004-session-and-grant-fencing.md) for this item and the [source contract](../../docs/source-spec.md).

Use deterministic barriers around store commit and release, plus restart and ambiguous-outcome checks.

## Acceptance evidence

A losing release returns no tokens, permitted grants survive adjacent cleanup, and replay/restart cannot duplicate durable mint outcomes.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **No credentials on denied release, durable settlement and adjacent-grant isolation**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#36](../../docs/existing-work.md#issue-36), [#39](../../docs/existing-work.md#issue-39), [#40](../../docs/existing-work.md#issue-40), [#44](../../docs/existing-work.md#issue-44), [#132](../../docs/existing-work.md#issue-132), [#133](../../docs/existing-work.md#issue-133), [#134](../../docs/existing-work.md#issue-134).

Other plans for this item [PoC](../00-poc/c-004-session-and-grant-fencing.md) · [Compatibility and Ory adoption](../03-parity/c-004-session-and-grant-fencing.md) · [Production](../04-production/c-004-session-and-grant-fencing.md).
