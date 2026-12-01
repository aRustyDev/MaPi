# C-007 · Tenant-scoped permission adapter and commit authority

[Production milestone](../../milestone/04-production.md) · [Inventory entry](../../CAPABILITIES.md#c-007)

## Objective

Validate cross-store grants and policy under promotion and restore.

## Implementation and prior evidence

Build on the [Compatibility and Ory adoption plan](../03-parity/c-007-tenant-permission-adapter.md) for this item and the [source contract](../../docs/source-spec.md).

Relate the approved permission source and restore ordering to scope and live tests.

## Acceptance evidence

Restored policy cannot reauthorize revoked grants or move data across owners.

## Tracked work and blockers

Use the current component outcomes and the dependency order in the production issue index. Existing issues below remain the authority for their own gates.

Existing evidence and dependencies [#75](../../docs/existing-work.md#issue-75), [#130](../../docs/existing-work.md#issue-130), [#148](../../docs/existing-work.md#issue-148), [#150](../../docs/existing-work.md#issue-150).

Integrated production work [W-001](../../docs/github-issues.md#w-001), [W-003](../../docs/github-issues.md#w-003).

Other plans for this item [Compatibility and Ory adoption](../03-parity/c-007-tenant-permission-adapter.md).
