# F-003 Selected account journeys

[Inventory](../../FEATURES.md#f-003) · [Milestone](../../milestone/01-login.md)

## Delivery

Choose and qualify the account journeys supported by the deployed Kratos capability set.

## Builds on

Start from the [pinned references and compared proofs](../../docs/assessment.md#verified-evidence). Session adapter and product scope.

## Implementation steps

1. Produce a supported journey matrix for signed-in profile, configured registration and any proposed passkey or recovery screen. Exercise the explicitly enabled set on the target adapter and hide unsupported actions. Record differences in return shapes and factor ownership. Scope expansion is an explicit product decision.

## Acceptance evidence

- [W-006](../../docs/github-issues.md#w-006) Gate the selected ZITADEL account screens on Kratos capabilities. Supported actions show the approved validation and persisted readback. Unsupported actions have an explicit unavailable path. No browser-created parallel credentials.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-006](../../docs/github-issues.md#w-006) Gate the selected ZITADEL account screens on Kratos capabilities. Waits on [W-002](../../docs/github-issues.md#w-002) · [W-004](../../docs/github-issues.md#w-004). Limit hosted assertions to capabilities approved for the same Kratos-backed candidate. [#129](https://github.com/aRustyDev/MaPi/issues/129) · [#143](https://github.com/aRustyDev/MaPi/issues/143)

**Open question** Which factor, recovery and registration features are approved. **Delivery gate** Enable only verified Kratos-backed capabilities.

## Related milestones

[Frontend release and handoff](../../phase/03-release/f-003-account-journeys.md)
