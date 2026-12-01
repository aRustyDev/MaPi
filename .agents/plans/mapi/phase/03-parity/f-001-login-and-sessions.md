# F-001 · Official ZITADEL login and session journeys

[Compatibility and Ory adoption milestone](../../milestone/03-parity.md) · [Inventory entry](../../FEATURES.md#f-001)

## Objective

Close approved frontend journeys over the selected identity backend.

## Implementation and prior evidence

Build on the [MVP plan](../02-mvp/f-001-login-and-sessions.md) for this item and the [source contract](../../docs/source-spec.md).

Route the shipped journey matrix through the official component and the selected adapter. Reuse the native matrix to classify differences.

## Acceptance evidence

Compare errors, cookies, auth-attempt state, approval transitions and revoked-session behavior per journey, and retain explicit deferrals.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Scoped cookies, CSRF and authoritative session transitions**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#89](../../docs/existing-work.md#issue-89), [#90](../../docs/existing-work.md#issue-90), [#92](../../docs/existing-work.md#issue-92), [#108](../../docs/existing-work.md#issue-108), [#129](../../docs/existing-work.md#issue-129), [#143](../../docs/existing-work.md#issue-143), [#147](../../docs/existing-work.md#issue-147).

Other plans for this item [PoC](../00-poc/f-001-login-and-sessions.md) · [MVP](../02-mvp/f-001-login-and-sessions.md) · [Production](../04-production/f-001-login-and-sessions.md).
