# C-001 Static Assets, same-origin routing and builds

[Inventory](../../CAPABILITIES.md#c-001) · [Milestone](../../milestone/00-baseline.md)

## Delivery

Freeze browser entry points and enumerate source and target asset routing rules.

## Builds on

Start from the [pinned references and compared proofs](../../docs/assessment.md#verified-evidence). Pinned component and Console lockfile.

## Implementation steps

1. Record the supported browser routes, component and asset pins, source differences and external authorities. Map each earlier item to reusable proof, an active dependency or a historical contract. Publish gaps separately from the all-component release matrix.
2. Exercise the exact component and generated SDK against the pinned native reference and the browser adapter. Freeze route aliases, renderable errors, bounded requests and continuation ownership. Supply fixtures to the existing Kratos integration rather than reimplementing its port.

## Acceptance evidence

- [W-001](../../docs/github-issues.md#w-001) Freeze ZITADEL frontend scope and reconcile existing evidence. Attach the named comparison, artifact digest and disposition to the issue.
- [W-002](../../docs/github-issues.md#w-002) Pin differential tests for the ZITADEL frontend adapter. Supported forms resolve the same operation. A structured 400 step error renders at the same step. Unsupported or foreign calls fail before authority dispatch.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-001](../../docs/github-issues.md#w-001) Freeze ZITADEL frontend scope and reconcile existing evidence.
- [W-002](../../docs/github-issues.md#w-002) Pin differential tests for the ZITADEL frontend adapter. Waits on [W-001](../../docs/github-issues.md#w-001).

**Open question** Cache/asset compatibility during rollout. **Delivery gate** Hashes and exact deploy evidence.

## Related milestones

[Hosted login and account experience](../../phase/01-login/c-001-assets-origin.md) · [Hosted Console and scoped administration](../../phase/02-console/c-001-assets-origin.md) · [Frontend release and handoff](../../phase/03-release/c-001-assets-origin.md)
