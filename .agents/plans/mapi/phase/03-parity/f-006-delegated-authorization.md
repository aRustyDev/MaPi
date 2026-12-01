# F-006 · Delegated authorization and project/team ownership

[Compatibility and Ory adoption milestone](../../milestone/03-parity.md) · [Inventory entry](../../FEATURES.md#f-006)

## Objective

Qualify the tenant-scoped permission adapter and reviewed Keto path.

## Implementation and prior evidence

Build on the [pinned evidence](../../docs/assessment.md) and [source specification](../../docs/source-spec.md).

Compare native claims, grant writes, lists and search, then run the approved adapter against the pinned hosted candidate.

## Acceptance evidence

Assert current-authority commit, stale-grant denial, no cross-tenant listing, safe revoke and restart, and unchanged adjacent owner behavior.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Authoritative scoped decisions, revoke/isolate and reconcile across owners**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#57](../../docs/existing-work.md#issue-57), [#66](../../docs/existing-work.md#issue-66), [#67](../../docs/existing-work.md#issue-67), [#69](../../docs/existing-work.md#issue-69), [#70](../../docs/existing-work.md#issue-70), [#71](../../docs/existing-work.md#issue-71), [#72](../../docs/existing-work.md#issue-72), [#73](../../docs/existing-work.md#issue-73), [#75](../../docs/existing-work.md#issue-75), [#76](../../docs/existing-work.md#issue-76), [#130](../../docs/existing-work.md#issue-130), [#140](../../docs/existing-work.md#issue-140), [#146](../../docs/existing-work.md#issue-146), [#148](../../docs/existing-work.md#issue-148), [#149](../../docs/existing-work.md#issue-149), [#150](../../docs/existing-work.md#issue-150).

Other plans for this item [Production](../04-production/f-006-delegated-authorization.md).

## Composed evidence

Use [#205](https://github.com/aRustyDev/MaPi/issues/205) · [#206](https://github.com/aRustyDev/MaPi/issues/206) · [#207](https://github.com/aRustyDev/MaPi/issues/207) · [#233](https://github.com/aRustyDev/MaPi/issues/233) in this phase’s acceptance evidence. Check the [application dependency register](../../docs/workstream-dependencies.md) for the producer, consumer and scope of each gate.
