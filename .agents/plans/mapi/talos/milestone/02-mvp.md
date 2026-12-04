# Talos · MVP

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/12)

## Qualify MaPi machine ingress

Qualify Talos through the existing #152 path, borrowing the permission-adapter contract and keeping Oathkeeper disabled.

## Exit gate

Two isolated hosted projects pass the machine-route credential and delegated permission matrix. Rejected operations cause zero handler starts and zero durable mutations. A staged load and failure run meets the proposed bounds or records the approved cohort limit with evidence.

## Sequence and dependencies

Existing delivery authority and evidence come from [#146](https://github.com/aRustyDev/MaPi/issues/146) · [#148](https://github.com/aRustyDev/MaPi/issues/148) · [#150](https://github.com/aRustyDev/MaPi/issues/150) · [#152](https://github.com/aRustyDev/MaPi/issues/152).

- [W-005](../docs/github-issues.md#w-005) Verify the Talos machine-ingress and Admin credential boundary · after [W-002](../docs/github-issues.md#w-002), [W-003](../docs/github-issues.md#w-003), [W-004](../docs/github-issues.md#w-004) · [#198](https://github.com/aRustyDev/MaPi/issues/198)

- [W-006](../docs/github-issues.md#w-006) Measure Talos revocation freshness, runtime, and redaction under load · after [W-005](../docs/github-issues.md#w-005) · [#199](https://github.com/aRustyDev/MaPi/issues/199)

## Current evidence

- W-001 through W-004 have pinned local and prototype evidence. Private synthetic staging adoption and its qualification bounds are recorded in #141 and #145. [Prototype results](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-prototype.md) · [Edition #139](https://github.com/aRustyDev/MaPi/issues/139) · [Adoption #141](https://github.com/aRustyDev/MaPi/issues/141)
- W-002 passed on the private two-project hosted profile with real Nextgen Admin sessions and the approved dedicated Keto lifecycle grant. It measured actual response loss for issue, concurrent rotation and revoke, redacted same-owner recovery, terminal retry and isolated cross-project reuse. Local workerd separately passed pending-intent cancellation and stale grant checks. [Hosted replay evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-private-staging.md#hosted-trusted-admin-replay) · [Replay #195](https://github.com/aRustyDev/MaPi/issues/195)
- W-005 passed on two private hosted projects with Oathkeeper disabled. The machine scope, held revoke and receipt-correlated service failures showed zero rejected handler starts, SQLite changes or audit entries. The same app passed the separate operator, browser, OAuth and synthetic signed Ping paths. The protected deployment inventory is committed under #198 and gates W-006. [Hosted admission evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-machine-staging-preparation.md#hosted-integrated-admission) · [Admission #198](https://github.com/aRustyDev/MaPi/issues/198)
- W-006 remains open. The original 10,000-key schedule exceeded latency and memory targets. The successor passed a fresh W-005 and read durable lifecycle audit counts in SQLite with tracing disabled. Its compact package passed the proposed bundle target. The successor still needs sustained latency, memory, redaction and under-load revocation qualification. [Successor admission and audit](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-machine-staging-preparation.md#hosted-successor-admission-and-audit) [Hosted load evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-admission-runner.md#hosted-exact-deployment-load) · [Load #199](https://github.com/aRustyDev/MaPi/issues/199)

## Phase plans

- [F-003 Authenticate machine routes and enforce scope](../phase/02-mvp/f-003-machine-request.md)
- [F-004 Expiry, last-used and operator controls](../phase/02-mvp/f-004-operations.md)
- [C-002 Project-scoped durable key and policy authority](../phase/02-mvp/c-002-project-authority.md)
- [C-003 Private authorization and redacted operational evidence](../phase/02-mvp/c-003-authorization-observability.md)
- [C-004 Lifecycle fencing, recovery and release ownership](../phase/02-mvp/c-004-recovery-handoff.md)
