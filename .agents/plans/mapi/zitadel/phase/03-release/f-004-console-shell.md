# F-004 Console SPA, project bootstrap and sign-in

[Inventory](../../FEATURES.md#f-004) · [Milestone](../../milestone/03-release.md)

## Delivery

Prove runtime and assets remain compatible during promotion and rollback.

## Builds on

Use the [prior phase](../../phase/02-console/f-004-console-shell.md). Pinned scripts and runtime read model.

## Implementation steps

1. Run the supported native/browser differential and accessibility suites against one hosted synthetic candidate. Record asset and adapter hashes, backend decision versions, p95s, request counts, isolation, expected negative outcomes, CSP and redaction. Scope thresholds to the measured frontend and publish candidate-specific exceptions.
2. Rehearse restoring a previously approved frontend version or gating its routes while retaining current Ory state. Verify active, expired and revoked session behavior, old tabs, administrative state, paired assets and contract compatibility. Record the release decision, explicit cross-plan blockers and owner handoff.

## Acceptance evidence

- [W-011](../../docs/github-issues.md#w-011) Qualify one exact ZITADEL frontend release candidate. Attach the named comparison, artifact digest and disposition to the issue.
- [W-012](../../docs/github-issues.md#w-012) Rehearse ZITADEL frontend rollback and hand off release evidence. Revoked session or privilege stays denied and supported active sessions still read current state. Assets and runtime match approved bundle. Verify frontend reopen within agreed rehearsal budget.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-011](../../docs/github-issues.md#w-011) Qualify one exact ZITADEL frontend release candidate. Waits on [W-005](../../docs/github-issues.md#w-005) · [W-006](../../docs/github-issues.md#w-006) · [W-008](../../docs/github-issues.md#w-008) · [W-009](../../docs/github-issues.md#w-009). Collect composed acceptance on the selected deployed dependency builds. Reuse existing suites where their artifact and observations match. [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#148](https://github.com/aRustyDev/MaPi/issues/148)
- [W-012](../../docs/github-issues.md#w-012) Rehearse ZITADEL frontend rollback and hand off release evidence. Waits on [W-011](../../docs/github-issues.md#w-011). These application issues consume frontend evidence. They own cross-store recovery and release coordination. They are not prerequisites to running this isolated frontend drill. [#185](https://github.com/aRustyDev/MaPi/issues/185) · [#188](https://github.com/aRustyDev/MaPi/issues/188) · [#189](https://github.com/aRustyDev/MaPi/issues/189)

**Open question** Native bootstrap and owner route differences. **Delivery gate** Current auth and routing readiness.

## Related milestones

[Hosted login and account experience](../../phase/01-login/f-004-console-shell.md) · [Hosted Console and scoped administration](../../phase/02-console/f-004-console-shell.md)
