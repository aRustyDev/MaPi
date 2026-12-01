# C-005 · Issuer keys, credentials and independent custody

[MVP milestone](../../milestone/02-mvp.md) · [Inventory entry](../../CAPABILITIES.md#c-005)

## Objective

Qualify issuer keys and custody for the isolated pilot.

## Implementation and prior evidence

Build on the [pinned evidence](../../docs/assessment.md) and [source specification](../../docs/source-spec.md).

Exercise signing, JWKS overlap and rotation with independent clients.

## Acceptance evidence

Wrong issuer or key is rejected, authorized rollover preserves expected verification, and operators can act on emergency revocation.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Versioned custody, audited rollover and current fence checks**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#39](../../docs/existing-work.md#issue-39), [#44](../../docs/existing-work.md#issue-44), [#45](../../docs/existing-work.md#issue-45), [#48](../../docs/existing-work.md#issue-48), [#134](../../docs/existing-work.md#issue-134).

Other plans for this item [Compatibility and Ory adoption](../03-parity/c-005-credentials-and-keys.md) · [Production](../04-production/c-005-credentials-and-keys.md).
