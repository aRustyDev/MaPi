# F-006 Delegated administrator experience

[Inventory](../../FEATURES.md#f-006) · [Milestone](../../milestone/02-console.md)

## Delivery

Qualify rendered administrator list, add and remove behavior against the scoped Keto-backed Admin operations.

## Builds on

Start from the [pinned references and compared proofs](../../docs/assessment.md#verified-evidence). Keto adapter and scoped Admin operations.

## Implementation steps

1. Drive add, list and remove administrator through the real Console and the first Keto-backed Admin slice. Resolve ambiguous replies through scoped authoritative readback. Show direct and team-derived grants correctly and prevent stale decisions from re-enabling actions.

## Acceptance evidence

- [W-009](../../docs/github-issues.md#w-009) Qualify ZITADEL Console delegated-admin journeys. One grant and one backend outcome on lost reply. Inherited permission remains when still supported. Final removed privilege denies next operation and UI drop follows authority result.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-009](../../docs/github-issues.md#w-009) Qualify ZITADEL Console delegated-admin journeys. Waits on [W-007](../../docs/github-issues.md#w-007) · [W-008](../../docs/github-issues.md#w-008). Wait for the first scoped Keto Admin operations and its authorization gate. [#146](https://github.com/aRustyDev/MaPi/issues/146) · [#148](https://github.com/aRustyDev/MaPi/issues/148) · [#150](https://github.com/aRustyDev/MaPi/issues/150)

**Open question** Direct versus inherited grants and pending writes. **Delivery gate** Hosted integrity before UI success.

## Related milestones

[Frontend release and handoff](../../phase/03-release/f-006-console-administration.md)
