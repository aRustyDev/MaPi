# F-001 Official login and RP return

[Inventory](../../FEATURES.md#f-001) · [Milestone](../../milestone/03-release.md)

## Delivery

Capture passing login, failure and accessibility evidence against the promoted component and adapter.

## Builds on

Use the [prior phase](../../phase/01-login/f-001-official-login.md). Pinned web component and backend handoff interface.

## Implementation steps

1. Run the supported native/browser differential and accessibility suites against one hosted synthetic candidate. Record asset and adapter hashes, backend decision versions, p95s, request counts, isolation, expected negative outcomes, CSP and redaction. Scope thresholds to the measured frontend and publish candidate-specific exceptions.

## Acceptance evidence

- [W-011](../../docs/github-issues.md#w-011) Qualify one exact ZITADEL frontend release candidate. Attach the named comparison, artifact digest and disposition to the issue.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-011](../../docs/github-issues.md#w-011) Qualify one exact ZITADEL frontend release candidate. Waits on [W-005](../../docs/github-issues.md#w-005) · [W-006](../../docs/github-issues.md#w-006) · [W-008](../../docs/github-issues.md#w-008) · [W-009](../../docs/github-issues.md#w-009). Collect composed acceptance on the selected deployed dependency builds. Reuse existing suites where their artifact and observations match. [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#148](https://github.com/aRustyDev/MaPi/issues/148)

**Open question** Login challenge and renderable error equivalence. **Delivery gate** Hosted adapter and issuer acceptance.

## Related milestones

[Evidence and frontend contract](../../phase/00-baseline/f-001-official-login.md) · [Hosted login and account experience](../../phase/01-login/f-001-official-login.md)
