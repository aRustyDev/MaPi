# C-004 · Session authority, refresh release and revocation fencing

[Compatibility and Ory adoption milestone](../../milestone/03-parity.md) · [Inventory entry](../../CAPABILITIES.md#c-004)

## Objective

Qualify the approved Kratos session authority and browser adaptation.

## Implementation and prior evidence

Build on the [MVP plan](../02-mvp/c-004-session-and-grant-fencing.md) for this item and the [source contract](../../docs/source-spec.md).

Confirm real revocation originating at the selected session store propagates to MaPi. Exercise logged-out and restarted states.

## Acceptance evidence

A live check rejects revoked or unavailable sessions, current sessions remain scoped, and frontend cookie and error contracts pass.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **No credentials on denied release, durable settlement and adjacent-grant isolation**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#92](../../docs/existing-work.md#issue-92), [#128](../../docs/existing-work.md#issue-128), [#129](../../docs/existing-work.md#issue-129), [#133](../../docs/existing-work.md#issue-133), [#142](../../docs/existing-work.md#issue-142), [#143](../../docs/existing-work.md#issue-143), [#144](../../docs/existing-work.md#issue-144), [#147](../../docs/existing-work.md#issue-147).

Other plans for this item [PoC](../00-poc/c-004-session-and-grant-fencing.md) · [MVP](../02-mvp/c-004-session-and-grant-fencing.md) · [Production](../04-production/c-004-session-and-grant-fencing.md).
