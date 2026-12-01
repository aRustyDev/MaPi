# F-002 · Bearer OIDC and independent relying parties

[MVP milestone](../../milestone/02-mvp.md) · [Inventory entry](../../FEATURES.md#f-002)

## Objective

Qualify the selected bearer implementation for two hosted projects.

## Implementation and prior evidence

Build on the [PoC plan](../00-poc/f-002-bearer-issuer.md) for this item and the [source contract](../../docs/source-spec.md).

Apply the documented Hydra decision and repeat discovery, JWKS, code, refresh, revocation and logout with the official frontend and independent RPs.

## Acceptance evidence

Show mandatory S256, code/refresh reuse handling, key and issuer isolation, and a passing agreed profile. Distinguish managed live checks from offline token expiry.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Record #137, preserve S256 and prove hosted claims and revocation**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#39](../../docs/existing-work.md#issue-39), [#40](../../docs/existing-work.md#issue-40), [#41](../../docs/existing-work.md#issue-41), [#42](../../docs/existing-work.md#issue-42), [#43](../../docs/existing-work.md#issue-43), [#44](../../docs/existing-work.md#issue-44), [#45](../../docs/existing-work.md#issue-45), [#128](../../docs/existing-work.md#issue-128), [#132](../../docs/existing-work.md#issue-132), [#133](../../docs/existing-work.md#issue-133), [#134](../../docs/existing-work.md#issue-134), [#135](../../docs/existing-work.md#issue-135), [#137](../../docs/existing-work.md#issue-137), [#163](../../docs/existing-work.md#issue-163).

Other plans for this item [PoC](../00-poc/f-002-bearer-issuer.md) · [Production](../04-production/f-002-bearer-issuer.md).
