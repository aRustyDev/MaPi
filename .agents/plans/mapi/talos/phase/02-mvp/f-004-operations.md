# F-004 Expiry, last-used and operator controls

[Talos · MVP](../../milestone/02-mvp.md) · [Inventory](../../FEATURES.md#f-004)

## Delivery

Qualify MaPi machine ingress for the expiry, last-used and operator controls surface.

## Builds on

[Talos · Prototype](../../phase/01-prototype/f-004-operations.md)

Prerequisite work uses per-project generation and scoped operator access.

## Implementation

1. Exercise warm and cold requests on two isolated projects, with OTel correlation and bounded metrics. Measure the real ingress-to-policy path, SQLite owner or database behavior, and recovery fencing under load.

## Acceptance evidence

- [W-006](../../docs/github-issues.md#w-006) After a revoke acknowledgment every newly admitted request denies, including requests sent to a warm isolate. Report throughput, p95/p99, CPU, memory, build size, errors, and cost drivers. Scan captured telemetry for synthetic credentials and confirm durable audit when tracing is off.
  - **Measure denial after a revoke receipt**. Every new request and the held request with stale generation denies before dispatch. Unavailable authority also denies and emits a sanitized error signal

[Fixture details](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-006](../../docs/github-issues.md#w-006) Measure Talos revocation freshness, runtime, and redaction under load. Plan dependency [W-005](../../docs/github-issues.md#w-005). Existing issue gates [#145](https://github.com/aRustyDev/MaPi/issues/145) · [#152](https://github.com/aRustyDev/MaPi/issues/152).

Local warm Keto evaluator preparation, measurements and open hosted checks: [warm evaluator report](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/keto-machine-warm-local.md). This does not close W-006.

Remaining question concerns maintenance cost and validated reopen criteria.

## Other milestones

[Talos · Prototype](../../phase/01-prototype/f-004-operations.md) · [Talos · Production](../../phase/03-production/f-004-operations.md)
