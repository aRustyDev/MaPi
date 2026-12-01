# F-005 Scoped Console users list and detail

[Inventory](../../FEATURES.md#f-005) · [Milestone](../../milestone/03-release.md)

## Delivery

Replay the same supported scoped user screens on the exact release artifact.

## Builds on

Use the [prior phase](../../phase/02-console/f-005-console-users.md). Console runtime and selected admin read API.

## Implementation steps

1. Run the supported native/browser differential and accessibility suites against one hosted synthetic candidate. Record asset and adapter hashes, backend decision versions, p95s, request counts, isolation, expected negative outcomes, CSP and redaction. Scope thresholds to the measured frontend and publish candidate-specific exceptions.

## Acceptance evidence

- [W-011](../../docs/github-issues.md#w-011) Qualify one exact ZITADEL frontend release candidate. Attach the named comparison, artifact digest and disposition to the issue.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-011](../../docs/github-issues.md#w-011) Qualify one exact ZITADEL frontend release candidate. Waits on [W-005](../../docs/github-issues.md#w-005) · [W-006](../../docs/github-issues.md#w-006) · [W-008](../../docs/github-issues.md#w-008) · [W-009](../../docs/github-issues.md#w-009). Collect composed acceptance on the selected deployed dependency builds. Reuse existing suites where their artifact and observations match. [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#148](https://github.com/aRustyDev/MaPi/issues/148)

**Open question** Field redaction and page stability under project switch. **Delivery gate** Keto policy/identity fixture availability.

## Related milestones

[Hosted Console and scoped administration](../../phase/02-console/f-005-console-users.md)
