# C-002 Browser adapter and authority contracts

[Inventory](../../CAPABILITIES.md#c-002) · [Milestone](../../milestone/03-release.md)

## Delivery

Verify the previous frontend release can consume the current backend contract during rollback.

## Builds on

Use the [prior phase](../../phase/01-login/c-002-identity-adapter.md). Kratos and Hydra interface implementations.

## Implementation steps

1. Rehearse restoring a previously approved frontend version or gating its routes while retaining current Ory state. Verify active, expired and revoked session behavior, old tabs, administrative state, paired assets and contract compatibility. Record the release decision, explicit cross-plan blockers and owner handoff.

## Acceptance evidence

- [W-012](../../docs/github-issues.md#w-012) Rehearse ZITADEL frontend rollback and hand off release evidence. Revoked session or privilege stays denied and supported active sessions still read current state. Assets and runtime match approved bundle. Verify frontend reopen within agreed rehearsal budget.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-012](../../docs/github-issues.md#w-012) Rehearse ZITADEL frontend rollback and hand off release evidence. Waits on [W-011](../../docs/github-issues.md#w-011). These application issues consume frontend evidence. They own cross-store recovery and release coordination. They are not prerequisites to running this isolated frontend drill. [#185](https://github.com/aRustyDev/MaPi/issues/185) · [#188](https://github.com/aRustyDev/MaPi/issues/188) · [#189](https://github.com/aRustyDev/MaPi/issues/189)

**Open question** Same-origin API shapes and backend cancellation. **Delivery gate** Cross-authority acceptance in staging.

## Related milestones

[Evidence and frontend contract](../../phase/00-baseline/c-002-identity-adapter.md) · [Hosted login and account experience](../../phase/01-login/c-002-identity-adapter.md)
