# GitHub issues

New work is tracked in [aRustyDev/mapi](https://github.com/aRustyDev/mapi/issues). The [manifest](github-issues.json) records requested metadata and native dependencies. [Existing work](existing-work.md) links the six prior Kratos items and adjacent gates.

GitHub verified 12 issue titles, managed bodies, milestone assignments, types, labels, and the native Priority, Uncertainty, and Complexity values. Read-back confirmed 18 native blocker links.

## Milestones

- [Kratos PoC](../milestone/00-poc.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/18)
- [Kratos Prototype](../milestone/01-prototype.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/19)
- [Kratos MVP](../milestone/02-mvp.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/20)
- [Kratos Production](../milestone/03-production.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/21)

## Tracked work

| Work ID | Issue | Milestone | Scope | Direct blockers | GitHub |
| --- | --- | --- | --- | --- | --- |
| <a id="w-001"></a>W-001 | Record a Kratos version-differential contract fixture | [Kratos PoC](../milestone/00-poc.md) | [F-002](../phase/00-poc/f-002-password-browser.md) · [C-001](../phase/00-poc/c-001-runtime-persistence.md) · [C-003](../phase/00-poc/c-003-scope-and-parity.md) | — | [#212](https://github.com/aRustyDev/MaPi/issues/212) |
| <a id="w-002"></a>W-002 | Qualify Kratos transaction and password-verifier seams | [Kratos PoC](../milestone/00-poc.md) | [F-002](../phase/00-poc/f-002-password-browser.md) · [C-001](../phase/00-poc/c-001-runtime-persistence.md) | [W-001](../docs/github-issues.md#w-001) | [#213](https://github.com/aRustyDev/MaPi/issues/213) |
| <a id="w-003"></a>W-003 | Define and verify the Kratos identity ownership and schema contract | [Kratos Prototype](../milestone/01-prototype.md) | [F-001](../phase/01-prototype/f-001-identities.md) · [C-001](../phase/01-prototype/c-001-runtime-persistence.md) · [C-003](../phase/01-prototype/c-003-scope-and-parity.md) | [W-001](../docs/github-issues.md#w-001) · [W-002](../docs/github-issues.md#w-002) | [#214](https://github.com/aRustyDev/MaPi/issues/214) |
| <a id="w-004"></a>W-004 | Freeze the MaPi browser-to-Kratos flow contract | [Kratos Prototype](../milestone/01-prototype.md) | [F-002](../phase/01-prototype/f-002-password-browser.md) · [C-002](../phase/01-prototype/c-002-browser-adapter.md) · [C-003](../phase/01-prototype/c-003-scope-and-parity.md) | [W-001](../docs/github-issues.md#w-001) · [W-003](../docs/github-issues.md#w-003) | [#216](https://github.com/aRustyDev/MaPi/issues/216) |
| <a id="w-005"></a>W-005 | Verify fresh session reads and scoped session inventory at the Kratos boundary | [Kratos Prototype](../milestone/01-prototype.md) | [F-003](../phase/01-prototype/f-003-sessions.md) · [C-002](../phase/01-prototype/c-002-browser-adapter.md) · [C-003](../phase/01-prototype/c-003-scope-and-parity.md) | [W-003](../docs/github-issues.md#w-003) · [W-004](../docs/github-issues.md#w-004) | [#219](https://github.com/aRustyDev/MaPi/issues/219) |
| <a id="w-006"></a>W-006 | Bind Kratos courier jobs to durable delivery state | [Kratos MVP](../milestone/02-mvp.md) | [F-004](../phase/02-mvp/f-004-verification-recovery.md) · [C-004](../phase/02-mvp/c-004-courier.md) | [W-003](../docs/github-issues.md#w-003) · [W-004](../docs/github-issues.md#w-004) | [#221](https://github.com/aRustyDev/MaPi/issues/221) |
| <a id="w-007"></a>W-007 | Qualify one-time verification and account recovery behavior | [Kratos MVP](../milestone/02-mvp.md) | [F-004](../phase/02-mvp/f-004-verification-recovery.md) · [C-002](../phase/02-mvp/c-002-browser-adapter.md) · [C-004](../phase/02-mvp/c-004-courier.md) · [C-006](../phase/02-mvp/c-006-recovery-cutover.md) | [W-005](../docs/github-issues.md#w-005) · [W-006](../docs/github-issues.md#w-006) | [#225](https://github.com/aRustyDev/MaPi/issues/225) |
| <a id="w-008"></a>W-008 | Implement scoped identity list and detail checks for Kratos operators | [Kratos MVP](../milestone/02-mvp.md) | [F-001](../phase/02-mvp/f-001-identities.md) · [F-005](../phase/02-mvp/f-005-admin-inspection.md) · [C-003](../phase/02-mvp/c-003-scope-and-parity.md) · [C-005](../phase/02-mvp/c-005-observability.md) | [W-003](../docs/github-issues.md#w-003) · [W-005](../docs/github-issues.md#w-005) | [#223](https://github.com/aRustyDev/MaPi/issues/223) |
| <a id="w-009"></a>W-009 | Measure the exact hosted Kratos candidate under a bounded identity workload | [Kratos MVP](../milestone/02-mvp.md) | [F-002](../phase/02-mvp/f-002-password-browser.md) · [F-003](../phase/02-mvp/f-003-sessions.md) · [C-001](../phase/02-mvp/c-001-runtime-persistence.md) · [C-002](../phase/02-mvp/c-002-browser-adapter.md) · [C-003](../phase/02-mvp/c-003-scope-and-parity.md) · [C-005](../phase/02-mvp/c-005-observability.md) | [W-005](../docs/github-issues.md#w-005) · [W-008](../docs/github-issues.md#w-008) | [#227](https://github.com/aRustyDev/MaPi/issues/227) |
| <a id="w-010"></a>W-010 | Prove Kratos database failover preserves acknowledged security changes | [Kratos Production](../milestone/03-production.md) | [F-003](../phase/03-production/f-003-sessions.md) · [C-001](../phase/03-production/c-001-runtime-persistence.md) · [C-006](../phase/03-production/c-006-recovery-cutover.md) | [W-009](../docs/github-issues.md#w-009) | [#229](https://github.com/aRustyDev/MaPi/issues/229) |
| <a id="w-011"></a>W-011 | Rehearse identity import and one-writer cutover for a Kratos cohort | [Kratos Production](../milestone/03-production.md) | [F-001](../phase/03-production/f-001-identities.md) · [F-003](../phase/03-production/f-003-sessions.md) · [C-006](../phase/03-production/c-006-recovery-cutover.md) | [W-010](../docs/github-issues.md#w-010) | [#231](https://github.com/aRustyDev/MaPi/issues/231) |
| <a id="w-012"></a>W-012 | Hand off the verified Kratos candidate to the MaPi release roadmap | [Kratos Production](../milestone/03-production.md) | [C-005](../phase/03-production/c-005-observability.md) · [C-006](../phase/03-production/c-006-recovery-cutover.md) | [W-011](../docs/github-issues.md#w-011) | [#232](https://github.com/aRustyDev/MaPi/issues/232) |

## Published phase plans

Verified 38 rendered phase-plan links on 12 existing issues against 25 distinct files on `main`. [Published kratos roadmap](https://github.com/aRustyDev/MaPi/tree/9fcc88f9fda5cc4e3728218d3760b47065620191/.agents/plans/mapi/kratos)
