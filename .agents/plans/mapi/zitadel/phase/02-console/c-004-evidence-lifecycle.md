# C-004 Fault coverage, telemetry and release reversibility

[Inventory](../../CAPABILITIES.md#c-004) · [Milestone](../../milestone/02-console.md)

## Delivery

Add seeded visibility, pagination and grant readback cases to the scoped Console suite.

## Builds on

Use the [prior phase](../../phase/01-login/c-004-evidence-lifecycle.md). Exact artifacts and synthetic fixtures.

## Implementation steps

1. Verify the rendered users list, pagination, empty lists, detail and field visibility through the scoped Console client. Use backend-authoritative lists and details and demonstrate isolation during an active project change. Keep broader Nextgen management operations in historical scope unless commissioned.
2. Drive add, list and remove administrator through the real Console and the first Keto-backed Admin slice. Resolve ambiguous replies through scoped authoritative readback. Show direct and team-derived grants correctly and prevent stale decisions from re-enabling actions.

## Acceptance evidence

- [W-008](../../docs/github-issues.md#w-008) Qualify scoped Console user lists and detail screens. Exactly A rows appear once. Empty query succeeds without phantom items. A zero-child user remains visible. Foreign detail and foreign cursor fail without disclosing records. Base users render with a continuation. The denied fields remain absent and the next page stays in unexpanded mode.
- [W-009](../../docs/github-issues.md#w-009) Qualify ZITADEL Console delegated-admin journeys. One grant and one backend outcome on lost reply. Inherited permission remains when still supported. Final removed privilege denies next operation and UI drop follows authority result.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-008](../../docs/github-issues.md#w-008) Qualify scoped Console user lists and detail screens. Waits on [W-006](../../docs/github-issues.md#w-006) · [W-007](../../docs/github-issues.md#w-007). Use selected scoped user read endpoints and approved Keto decisions. Existing Nextgen read mocks alone cannot satisfy this gate. [#146](https://github.com/aRustyDev/MaPi/issues/146) · [#150](https://github.com/aRustyDev/MaPi/issues/150)
- [W-009](../../docs/github-issues.md#w-009) Qualify ZITADEL Console delegated-admin journeys. Waits on [W-007](../../docs/github-issues.md#w-007) · [W-008](../../docs/github-issues.md#w-008). Wait for the first scoped Keto Admin operations and its authorization gate. [#146](https://github.com/aRustyDev/MaPi/issues/146) · [#148](https://github.com/aRustyDev/MaPi/issues/148) · [#150](https://github.com/aRustyDev/MaPi/issues/150)

**Open question** Hosted observability and rollback compatibility. **Delivery gate** Reconcile authoritative reads before manual sign-off.

## Related milestones

[Evidence and frontend contract](../../phase/00-baseline/c-004-evidence-lifecycle.md) · [Hosted login and account experience](../../phase/01-login/c-004-evidence-lifecycle.md) · [Frontend release and handoff](../../phase/03-release/c-004-evidence-lifecycle.md)
