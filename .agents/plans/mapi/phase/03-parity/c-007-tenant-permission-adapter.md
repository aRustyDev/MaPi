# C-007 · Tenant-scoped permission adapter and commit authority

[Compatibility and Ory adoption milestone](../../milestone/03-parity.md) · [Inventory entry](../../CAPABILITIES.md#c-007)

## Objective

Qualify authoritative policy decisions and scoped changes.

## Implementation and prior evidence

Build on the [pinned evidence](../../docs/assessment.md) and [source specification](../../docs/source-spec.md).

Compare existing native grants and selected Keto/Admin/token paths, including revoked/stale decisions.

## Acceptance evidence

Cross-tenant lists and credential scope remain isolated, writes check current authority, and policy outages deny protected operations.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Tenant isolation and authoritative grant decisions at writes**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#66](../../docs/existing-work.md#issue-66), [#67](../../docs/existing-work.md#issue-67), [#69](../../docs/existing-work.md#issue-69), [#70](../../docs/existing-work.md#issue-70), [#71](../../docs/existing-work.md#issue-71), [#72](../../docs/existing-work.md#issue-72), [#73](../../docs/existing-work.md#issue-73), [#75](../../docs/existing-work.md#issue-75), [#76](../../docs/existing-work.md#issue-76), [#130](../../docs/existing-work.md#issue-130), [#140](../../docs/existing-work.md#issue-140), [#146](../../docs/existing-work.md#issue-146), [#148](../../docs/existing-work.md#issue-148), [#149](../../docs/existing-work.md#issue-149), [#150](../../docs/existing-work.md#issue-150), [#151](../../docs/existing-work.md#issue-151), [#152](../../docs/existing-work.md#issue-152), [#153](../../docs/existing-work.md#issue-153).

Other plans for this item [Production](../04-production/c-007-tenant-permission-adapter.md).
