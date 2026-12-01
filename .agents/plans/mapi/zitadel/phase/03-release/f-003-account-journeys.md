# F-003 Selected account journeys

[Inventory](../../FEATURES.md#f-003) · [Milestone](../../milestone/03-release.md)

## Delivery

Confirm disabled options and the selected account routes on the release candidate.

## Builds on

Use the [prior phase](../../phase/01-login/f-003-account-journeys.md). Session adapter and product scope.

## Implementation steps

1. Run the supported native/browser differential and accessibility suites against one hosted synthetic candidate. Record asset and adapter hashes, backend decision versions, p95s, request counts, isolation, expected negative outcomes, CSP and redaction. Scope thresholds to the measured frontend and publish candidate-specific exceptions.

## Acceptance evidence

- [W-011](../../docs/github-issues.md#w-011) Qualify one exact ZITADEL frontend release candidate. Attach the named comparison, artifact digest and disposition to the issue.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-011](../../docs/github-issues.md#w-011) Qualify one exact ZITADEL frontend release candidate. Waits on [W-005](../../docs/github-issues.md#w-005) · [W-006](../../docs/github-issues.md#w-006) · [W-008](../../docs/github-issues.md#w-008) · [W-009](../../docs/github-issues.md#w-009). Collect composed acceptance on the selected deployed dependency builds. Reuse existing suites where their artifact and observations match. [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#148](https://github.com/aRustyDev/MaPi/issues/148)

**Open question** Which factor, recovery and registration features are approved. **Delivery gate** Enable only verified Kratos-backed capabilities.

## Related milestones

[Hosted login and account experience](../../phase/01-login/f-003-account-journeys.md)
