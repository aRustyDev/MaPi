# C-005 · Issuer keys, credentials and independent custody

[Production milestone](../../milestone/04-production.md) · [Inventory entry](../../CAPABILITIES.md#c-005)

## Objective

Reconcile valid and revoked credentials after approved recovery.

## Implementation and prior evidence

Build on the [Compatibility and Ory adoption plan](../03-parity/c-005-credentials-and-keys.md) for this item and the [source contract](../../docs/source-spec.md).

Exercise post-backup key change or credential mutation against independent evidence.

## Acceptance evidence

Recover only the promised state, keep revocations effective, and disposition any credentials requiring reissue before reopening.

## Tracked work and blockers

Use the current component outcomes and the dependency order in the production issue index. Existing issues below remain the authority for their own gates.

Existing evidence and dependencies [#45](../../docs/existing-work.md#issue-45), [#135](../../docs/existing-work.md#issue-135), [#165](../../docs/existing-work.md#issue-165), [#167](../../docs/existing-work.md#issue-167), [#170](../../docs/existing-work.md#issue-170).

Integrated production work [W-003](../../docs/github-issues.md#w-003).

Other plans for this item [MVP](../02-mvp/c-005-credentials-and-keys.md) · [Compatibility and Ory adoption](../03-parity/c-005-credentials-and-keys.md).
