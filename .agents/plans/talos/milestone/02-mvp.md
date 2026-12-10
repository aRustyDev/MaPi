# Talos · MVP

[Roadmap](../component/ROADMAP.md) · [Engineering plan](../component/PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/12)

## Qualify MaPi machine ingress

Qualify Talos through the existing #152 path, borrowing the permission-adapter contract and keeping Oathkeeper disabled.

## Exit gate

Two isolated hosted projects pass the machine-route credential and delegated permission matrix. Rejected operations cause zero handler starts and zero durable mutations. A staged load and failure run meets the proposed bounds or records the approved cohort limit with evidence.

## Sequence and dependencies

Existing delivery authority and evidence come from [#146](https://github.com/aRustyDev/MaPi/issues/146) · [#148](https://github.com/aRustyDev/MaPi/issues/148) · [#150](https://github.com/aRustyDev/MaPi/issues/150) · [#152](https://github.com/aRustyDev/MaPi/issues/152).

- [W-005](../docs/github-issues.md#w-005) Verify the Talos machine-ingress and Admin credential boundary · after [W-002](../docs/github-issues.md#w-002), [W-003](../docs/github-issues.md#w-003), [W-004](../docs/github-issues.md#w-004) · [#198](https://github.com/aRustyDev/MaPi/issues/198)

- [W-006](../docs/github-issues.md#w-006) Measure Talos revocation freshness, runtime, and redaction under load · after [W-005](../docs/github-issues.md#w-005) · [#199](https://github.com/aRustyDev/MaPi/issues/199)

## Phase plans

- [F-003 Authenticate machine routes and enforce scope](../phase/02-mvp/f-003-machine-request.md)
- [F-004 Expiry, last-used and operator controls](../phase/02-mvp/f-004-operations.md)
- [C-002 Project-scoped durable key and policy authority](../phase/02-mvp/c-002-project-authority.md)
- [C-003 Private authorization and redacted operational evidence](../phase/02-mvp/c-003-authorization-observability.md)
- [C-004 Lifecycle fencing, recovery and release ownership](../phase/02-mvp/c-004-recovery-handoff.md)
