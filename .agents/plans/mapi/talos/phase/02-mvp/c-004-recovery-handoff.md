# C-004 Lifecycle fencing, recovery and release ownership

[Talos · MVP](../../milestone/02-mvp.md) · [Inventory](../../CAPABILITIES.md#c-004)

## Delivery

Qualify MaPi machine ingress for the lifecycle fencing, recovery and release ownership surface.

## Builds on

[E4](../../docs/assessment.md#e4) · [E7](../../docs/assessment.md#e7) · [E8](../../docs/assessment.md#e8)

Prerequisite work uses approved durable recovery and project-control fence.

## Implementation

1. Exercise warm and cold requests on two isolated projects, with OTel correlation and bounded metrics. Measure the real ingress-to-policy path, SQLite owner or database behavior, and recovery fencing under load.

## Acceptance evidence

- [W-006](../../docs/github-issues.md#w-006) After a revoke acknowledgment every newly admitted request denies, including requests sent to a warm isolate. Report throughput, p95/p99, CPU, memory, build size, errors, and cost drivers. Scan captured telemetry for synthetic credentials and confirm durable audit when tracing is off.
  - **Measure denial after a revoke receipt**. Every new request and the held request with stale generation denies before dispatch. Unavailable authority also denies and emits a sanitized error signal

[Fixture details](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-006](../../docs/github-issues.md#w-006) Measure Talos revocation freshness, runtime, and redaction under load. Plan dependency [W-005](../../docs/github-issues.md#w-005). Existing issue gates [#145](https://github.com/aRustyDev/MaPi/issues/145) · [#152](https://github.com/aRustyDev/MaPi/issues/152).

Remaining question concerns replacement primary and rollback across generations.

## Other milestones

[Talos · Production](../../phase/03-production/c-004-recovery-handoff.md)
