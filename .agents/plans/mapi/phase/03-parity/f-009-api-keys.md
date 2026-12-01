# F-009 · Scoped API-key administration and verification

[Compatibility and Ory adoption milestone](../../milestone/03-parity.md) · [Inventory entry](../../FEATURES.md#f-009)

## Objective

Qualify the supported Talos storage edition and API key lifecycle.

## Implementation and prior evidence

Build on the [pinned evidence](../../docs/assessment.md) and [source specification](../../docs/source-spec.md).

Complete edition decision and test scoped creation, validation, listing, rotation and revocation through approved ingress.

## Acceptance evidence

One tenant cannot enumerate or use another tenant's key. Revoked keys and unavailable policy are denied. Prove recovery and avoid secrets in logs.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Recorded decision #141 and explicit lifecycle/conformance outcomes**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#131](../../docs/existing-work.md#issue-131), [#139](../../docs/existing-work.md#issue-139), [#141](../../docs/existing-work.md#issue-141), [#145](../../docs/existing-work.md#issue-145), [#152](../../docs/existing-work.md#issue-152).

Other plans for this item [Production](../04-production/f-009-api-keys.md).

## Composed evidence

Use [#194](https://github.com/aRustyDev/MaPi/issues/194) · [#198](https://github.com/aRustyDev/MaPi/issues/198) · [#205](https://github.com/aRustyDev/MaPi/issues/205) · [#230](https://github.com/aRustyDev/MaPi/issues/230) in this phase’s acceptance evidence. Check the [application dependency register](../../docs/workstream-dependencies.md) for the producer, consumer and scope of each gate.
