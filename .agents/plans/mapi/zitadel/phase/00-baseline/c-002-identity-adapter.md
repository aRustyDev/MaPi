# C-002 Browser adapter and authority contracts

[Inventory](../../CAPABILITIES.md#c-002) · [Milestone](../../milestone/00-baseline.md)

## Delivery

Add actual component calls to a differential harness for the same-origin boundary.

## Builds on

Start from the [pinned references and compared proofs](../../docs/assessment.md#verified-evidence). Kratos and Hydra interface implementations.

## Implementation steps

1. Exercise the exact component and generated SDK against the pinned native reference and the browser adapter. Freeze route aliases, renderable errors, bounded requests and continuation ownership. Supply fixtures to the existing Kratos integration rather than reimplementing its port.

## Acceptance evidence

- [W-002](../../docs/github-issues.md#w-002) Pin differential tests for the ZITADEL frontend adapter. Supported forms resolve the same operation. A structured 400 step error renders at the same step. Unsupported or foreign calls fail before authority dispatch.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-002](../../docs/github-issues.md#w-002) Pin differential tests for the ZITADEL frontend adapter. Waits on [W-001](../../docs/github-issues.md#w-001).

**Open question** Same-origin API shapes and backend cancellation. **Delivery gate** Cross-authority acceptance in staging.

## Related milestones

[Hosted login and account experience](../../phase/01-login/c-002-identity-adapter.md) · [Frontend release and handoff](../../phase/03-release/c-002-identity-adapter.md)
