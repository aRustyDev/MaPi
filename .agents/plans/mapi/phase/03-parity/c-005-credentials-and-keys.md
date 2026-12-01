# C-005 · Issuer keys, credentials and independent custody

[Compatibility and Ory adoption milestone](../../milestone/03-parity.md) · [Inventory entry](../../CAPABILITIES.md#c-005)

## Objective

Choose custody and storage for selected components.

## Implementation and prior evidence

Build on the [MVP plan](../02-mvp/c-005-credentials-and-keys.md) for this item and the [source contract](../../docs/source-spec.md).

Record per-project secret and verifier ownership, recovery access and supported redeployment.

## Acceptance evidence

Approved policy exposes no secret in logs and separates ordinary access from custody and migration roles.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Versioned custody, audited rollover and current fence checks**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#81](../../docs/existing-work.md#issue-81), [#131](../../docs/existing-work.md#issue-131), [#139](../../docs/existing-work.md#issue-139), [#141](../../docs/existing-work.md#issue-141), [#152](../../docs/existing-work.md#issue-152), [#165](../../docs/existing-work.md#issue-165), [#166](../../docs/existing-work.md#issue-166).

Other plans for this item [MVP](../02-mvp/c-005-credentials-and-keys.md) · [Production](../04-production/c-005-credentials-and-keys.md).
