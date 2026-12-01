# C-004 · Session authority, refresh release and revocation fencing

[Production milestone](../../milestone/04-production.md) · [Inventory entry](../../CAPABILITIES.md#c-004)

## Objective

Preserve token and session fencing through recovery and promotion.

## Implementation and prior evidence

Build on the [Compatibility and Ory adoption plan](../03-parity/c-004-session-and-grant-fencing.md) for this item and the [source contract](../../docs/source-spec.md).

Verify continuity and invalidation using integrated hold, rollback and restore rehearsals.

## Acceptance evidence

Offline JWT expiry is documented and managed live access denies stale sessions. Reopening is supported by independent evidence.

## Tracked work and blockers

Use the current component outcomes and the dependency order in the production issue index. Existing issues below remain the authority for their own gates.

Existing evidence and dependencies [#133](../../docs/existing-work.md#issue-133), [#134](../../docs/existing-work.md#issue-134), [#142](../../docs/existing-work.md#issue-142), [#170](../../docs/existing-work.md#issue-170).

Integrated production work [W-002](../../docs/github-issues.md#w-002), [W-003](../../docs/github-issues.md#w-003).

Other plans for this item [PoC](../00-poc/c-004-session-and-grant-fencing.md) · [MVP](../02-mvp/c-004-session-and-grant-fencing.md) · [Compatibility and Ory adoption](../03-parity/c-004-session-and-grant-fencing.md).
