# F-003 · Accounts, registration, recovery classification and passkeys

[Compatibility and Ory adoption milestone](../../milestone/03-parity.md) · [Inventory entry](../../FEATURES.md#f-003)

## Objective

Ship the approved account and session journeys through the ZITADEL frontend.

## Implementation and prior evidence

Build on the [pinned evidence](../../docs/assessment.md) and [source specification](../../docs/source-spec.md).

Compare pinned registration, users, password state, self-service and passkey behavior. Use hosted Kratos only for approved flows after its gate.

## Acceptance evidence

Test one-time invitation and challenge handling, exact RP ID and origin, session proof for upgrades and visible state after account changes. Label draft or intentionally different behavior.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Explicit Kratos decision and observable frontend lifecycle fixtures**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#51](../../docs/existing-work.md#issue-51), [#52](../../docs/existing-work.md#issue-52), [#88](../../docs/existing-work.md#issue-88), [#89](../../docs/existing-work.md#issue-89), [#90](../../docs/existing-work.md#issue-90), [#91](../../docs/existing-work.md#issue-91), [#92](../../docs/existing-work.md#issue-92), [#93](../../docs/existing-work.md#issue-93), [#129](../../docs/existing-work.md#issue-129), [#138](../../docs/existing-work.md#issue-138), [#142](../../docs/existing-work.md#issue-142), [#143](../../docs/existing-work.md#issue-143), [#144](../../docs/existing-work.md#issue-144), [#147](../../docs/existing-work.md#issue-147).

## Composed evidence

Use [#216](https://github.com/aRustyDev/MaPi/issues/216) · [#224](https://github.com/aRustyDev/MaPi/issues/224) · [#225](https://github.com/aRustyDev/MaPi/issues/225) in this phase’s acceptance evidence. Check the [application dependency register](../../docs/workstream-dependencies.md) for the producer, consumer and scope of each gate.
