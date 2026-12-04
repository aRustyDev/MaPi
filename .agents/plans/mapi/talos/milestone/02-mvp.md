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

- W-001 through W-004 have pinned local and prototype evidence. Edition and adoption decisions remain in their existing issues. [Prototype results](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-prototype.md) · [Edition #139](https://github.com/aRustyDev/MaPi/issues/139) · [Adoption #141](https://github.com/aRustyDev/MaPi/issues/141)
- W-005 has a passing bounded hosted smoke through the real MaPi owner, private Talos and the selected synthetic SQLite Keto policy on two projects. Both projects denied all fresh requests after revoke. The full gate still requires deployed Keto-backed Admin, separate deployed OAuth and selected signed webhook, the hosted held request, and correlated no-effect evidence. [Hosted composition](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-machine-staging-preparation.md#hosted-two-project-machine-smoke) [Private component smoke](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-private-staging.md#private-machine-verifier) · [Local composition](https://github.com/aRustyDev/MaPi/pull/309) · [Admin #148](https://github.com/aRustyDev/MaPi/issues/148) · [Keto qualification #205](https://github.com/aRustyDev/MaPi/issues/205) · [Webhook #151](https://github.com/aRustyDev/MaPi/issues/151)
- W-006 has a tested sustained load scheduler and a local SQLite audit for authorized Talos lifecycle changes with tracing disabled. Run the hosted load, failure and redaction profile after the selected deployment passes W-005. [Runner and fixtures](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-admission-runner.md) · [Lifecycle audit](https://github.com/aRustyDev/MaPi/pull/305)

## Phase plans

- [F-003 Authenticate machine routes and enforce scope](../phase/02-mvp/f-003-machine-request.md)
- [F-004 Expiry, last-used and operator controls](../phase/02-mvp/f-004-operations.md)
- [C-002 Project-scoped durable key and policy authority](../phase/02-mvp/c-002-project-authority.md)
- [C-003 Private authorization and redacted operational evidence](../phase/02-mvp/c-003-authorization-observability.md)
- [C-004 Lifecycle fencing, recovery and release ownership](../phase/02-mvp/c-004-recovery-handoff.md)
