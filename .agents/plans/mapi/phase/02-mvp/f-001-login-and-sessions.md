# F-001 · Official ZITADEL login and session journeys

[MVP milestone](../../milestone/02-mvp.md) · [Inventory entry](../../FEATURES.md#f-001)

## Objective

Qualify the official login for the hosted pilot.

## Implementation and prior evidence

Build on the [PoC plan](../00-poc/f-001-login-and-sessions.md) for this item and the [source contract](../../docs/source-spec.md).

Run the pinned browser component through start, read, submit and exchange, then probe, CSRF and logout from an independent HTTPS RP.

## Acceptance evidence

Verify one-time exchange, session lifetime and immediate managed-session rejection after logout or revocation. Cover mobile and keyboard.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Scoped cookies, CSRF and authoritative session transitions**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#35](../../docs/existing-work.md#issue-35), [#36](../../docs/existing-work.md#issue-36), [#44](../../docs/existing-work.md#issue-44), [#47](../../docs/existing-work.md#issue-47).

Other plans for this item [PoC](../00-poc/f-001-login-and-sessions.md) · [Compatibility and Ory adoption](../03-parity/f-001-login-and-sessions.md) · [Production](../04-production/f-001-login-and-sessions.md).

## Composed evidence

Use [#191](https://github.com/aRustyDev/MaPi/issues/191) · [#219](https://github.com/aRustyDev/MaPi/issues/219) · [#220](https://github.com/aRustyDev/MaPi/issues/220) · [#222](https://github.com/aRustyDev/MaPi/issues/222) in this phase’s acceptance evidence. Check the [application dependency register](../../docs/workstream-dependencies.md) for the producer, consumer and scope of each gate.
