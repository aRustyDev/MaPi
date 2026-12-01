# C-012 · Talos lifecycle and optional selected-route IAP

[Production milestone](../../milestone/04-production.md) · [Inventory entry](../../CAPABILITIES.md#c-012)

## Objective

Integrate the selected API-key boundary into release and recovery.

## Implementation and prior evidence

Build on the [Compatibility and Ory adoption plan](../03-parity/c-012-api-key-and-iap-boundary.md) for this item and the [source contract](../../docs/source-spec.md).

Pin the exact selected storage, route ownership and recovery behavior.

## Acceptance evidence

Verify scoped keys after rollback and document revoked/reissued keys and any operator hold.

## Tracked work and blockers

Use the current component outcomes and the dependency order in the production issue index. Existing issues below remain the authority for their own gates.

Existing evidence and dependencies [#131](../../docs/existing-work.md#issue-131), [#141](../../docs/existing-work.md#issue-141), [#152](../../docs/existing-work.md#issue-152).

Integrated production work [W-001](../../docs/github-issues.md#w-001), [W-003](../../docs/github-issues.md#w-003).

Other plans for this item [Compatibility and Ory adoption](../03-parity/c-012-api-key-and-iap-boundary.md).
