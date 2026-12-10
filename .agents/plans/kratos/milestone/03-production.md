# Kratos Production · Prove recovery and hand off

[Roadmap](../component/ROADMAP.md) · [Engineering plan](../component/PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/21)

## Objective

Rehearse database failover, guarded identity migration/rollback, and Kratos-only release ownership.

## Exit gate

An isolated post-backup acknowledged security mutation survives the declared primary-loss model. The one-writer migration resolves identity conflicts and token epochs. A candidate-specific dossier and ownership sign-off are ready for the application release.

## Issue sequence

1. [W-010](../docs/github-issues.md#w-010) Prove Kratos database failover preserves acknowledged security changes · after [W-009](../docs/github-issues.md#w-009) · [#229](https://github.com/aRustyDev/MaPi/issues/229)
2. [W-011](../docs/github-issues.md#w-011) Rehearse identity import and one-writer cutover for a Kratos cohort · after [W-010](../docs/github-issues.md#w-010) · [#231](https://github.com/aRustyDev/MaPi/issues/231)
3. [W-012](../docs/github-issues.md#w-012) Hand off the verified Kratos candidate to the MaPi release roadmap · after [W-011](../docs/github-issues.md#w-011) · [#232](https://github.com/aRustyDev/MaPi/issues/232)

## Existing tracking

- [#129](https://github.com/aRustyDev/mapi/issues/129) Umbrella for Kratos runtime, session authority and ZITADEL login delivery.
- [#185](https://github.com/aRustyDev/mapi/issues/185) Application-level release contract consumer.
- [#188](https://github.com/aRustyDev/mapi/issues/188) Application-level cross-store recovery consumer.

## Phase plans

- [F-001 Identity, schema and owner mapping](../phase/03-production/f-001-identities.md)
- [F-003 Session validity, logout and scoped lists](../phase/03-production/f-003-sessions.md)
- [C-001 Go/Wasm and transactional Postgres](../phase/03-production/c-001-runtime-persistence.md)
- [C-005 Operational evidence and upgrade qualification](../phase/03-production/c-005-observability.md)
- [C-006 Credential continuity, recovery and authority transfer](../phase/03-production/c-006-recovery-cutover.md)
