# C-012 · Talos lifecycle and optional selected-route IAP

[Compatibility and Ory adoption milestone](../../milestone/03-parity.md) · [Inventory entry](../../CAPABILITIES.md#c-012)

## Objective

Qualify API-key storage and optional IAP edge behavior.

## Implementation and prior evidence

Build on the [pinned evidence](../../docs/assessment.md) and [source specification](../../docs/source-spec.md).

Use the approved edition and verify selected allow/deny paths with and without Oathkeeper.

## Acceptance evidence

Key lifecycle and tenant isolation pass, protocol-native routes retain their checks, and unapproved routes remain outside scope.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **No cross-tenant or revoked-key allow, retained no-IAP baseline**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#131](../../docs/existing-work.md#issue-131), [#139](../../docs/existing-work.md#issue-139), [#141](../../docs/existing-work.md#issue-141), [#145](../../docs/existing-work.md#issue-145), [#152](../../docs/existing-work.md#issue-152), [#153](../../docs/existing-work.md#issue-153).

Other plans for this item [Production](../04-production/c-012-api-key-and-iap-boundary.md).
