# Talos · Production

[Roadmap](../component/ROADMAP.md) · [Engineering plan](../component/PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/13)

## Prove recovery and hand off the Talos lane

Qualify the exact runtime and data revision on replacement-primary recovery, rotation, fail-closed cutover, and operational handoff.

The [Workers feasibility assessment](../../../../docs/reports/talos/cloudflare-feasibility.md) and [production seam inventory](../../../../docs/diagrams/talos-cloudflare/production/index.md) trace the proposed SQLite authority, final admission and off-primary seal. They record design evidence for W-007 and W-008. Hosted runtime and recovery evidence remain open. The [Talos ADR review](../../../../docs/reports/talos/adr-review.md#findings) records the W-007 evidence gaps and W-008 dependency direction.

## Exit gate

An isolated drill proves zero lost acknowledged access-affecting mutations after primary loss in the supported fault model, with the post-backup revoked key still denied and a verified reopen within 60 minutes. The Talos evidence pack records a go or hold for the combined MaPi release.

## Sequence and dependencies

Existing delivery authority and evidence come from [#131](https://github.com/aRustyDev/MaPi/issues/131) · [#185](https://github.com/aRustyDev/MaPi/issues/185) · [#188](https://github.com/aRustyDev/MaPi/issues/188) · [#189](https://github.com/aRustyDev/MaPi/issues/189).

- [W-007](../docs/github-issues.md#w-007) Prove an acknowledged Talos revoke survives primary loss · after [W-006](../docs/github-issues.md#w-006) · [#200](https://github.com/aRustyDev/MaPi/issues/200)

- [W-008](../docs/github-issues.md#w-008) Rehearse Talos authority handoff and publish its release gate · after [W-007](../docs/github-issues.md#w-007) · [#201](https://github.com/aRustyDev/MaPi/issues/201)

## Phase plans

- [F-001 Issue, rotate and revoke machine keys](../phase/03-production/f-001-issued-key-lifecycle.md)
- [F-003 Authenticate machine routes and enforce scope](../phase/03-production/f-003-machine-request.md)
- [F-004 Expiry, last-used and operator controls](../phase/03-production/f-004-operations.md)
- [C-002 Project-scoped durable key and policy authority](../phase/03-production/c-002-project-authority.md)
- [C-003 Private authorization and redacted operational evidence](../phase/03-production/c-003-authorization-observability.md)
- [C-004 Lifecycle fencing, recovery and release ownership](../phase/03-production/c-004-recovery-handoff.md)
