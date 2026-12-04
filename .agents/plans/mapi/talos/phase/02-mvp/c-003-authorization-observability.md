# C-003 Private authorization and redacted operational evidence

[Talos · MVP](../../milestone/02-mvp.md) · [Inventory](../../CAPABILITIES.md#c-003)

## Delivery

Qualify MaPi machine ingress for the private authorization and redacted operational evidence surface.

## Builds on

[E6](../../docs/assessment.md#e6) · [E7](../../docs/assessment.md#e7) · [E8](../../docs/assessment.md#e8)

Prerequisite work uses permission-adapter sign-off and synthetic telemetry fixtures.

## Implementation

1. Add a MaPi-level cross-project conformance matrix to the existing integration. Separate credential parsing, Talos secret validation and local scope checks from resource authorization. Test Admin, OAuth and webhook routing separately.
2. Exercise warm and cold requests on two isolated projects, with OTel correlation and bounded metrics. Measure the real ingress-to-policy path, SQLite owner or database behavior, and recovery fencing under load.

## Acceptance evidence

- [W-005](../../docs/github-issues.md#w-005) The hosted candidate with Oathkeeper disabled dispatches only when a same-project key, required scope and resource decision all allow. Missing, unavailable, revoked and ambiguous credential paths produce zero dispatch and zero mutation. Admin retains the session/operator path.
  - **Intersect credential scope and permission**. Only valid, scoped and authorized requests start the handler. All denials and unavailable results produce zero durable mutations
  - **Exercise machine, Admin, OAuth and webhook routes**. Admin uses the registered operator or session path. OAuth and webhooks keep protocol verification. Ambiguous credentials and failures stop dispatch
- [W-006](../../docs/github-issues.md#w-006) After a revoke acknowledgment every newly admitted request denies, including requests sent to a warm isolate. Report throughput, p95/p99, CPU, memory, build size, errors, and cost drivers. Scan captured telemetry for synthetic credentials and confirm durable audit when tracing is off.
  - **Measure denial after a revoke receipt**. Every new request and the held request with stale generation denies before dispatch. Unavailable authority also denies and emits a sanitized error signal

[Fixture details](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-005](../../docs/github-issues.md#w-005) Verify the Talos machine-ingress and Admin credential boundary. Plan dependency [W-002](../../docs/github-issues.md#w-002), [W-003](../../docs/github-issues.md#w-003), [W-004](../../docs/github-issues.md#w-004). Existing issue gates [#146](https://github.com/aRustyDev/MaPi/issues/146) · [#148](https://github.com/aRustyDev/MaPi/issues/148) · [#150](https://github.com/aRustyDev/MaPi/issues/150) · [#152](https://github.com/aRustyDev/MaPi/issues/152).
- [W-006](../../docs/github-issues.md#w-006) Measure Talos revocation freshness, runtime, and redaction under load. Plan dependency [W-005](../../docs/github-issues.md#w-005). Existing issue gates [#145](https://github.com/aRustyDev/MaPi/issues/145) · [#152](https://github.com/aRustyDev/MaPi/issues/152).

Local two-project reactor measurements and the limits of test-only recycling are recorded in the [Talos local memory profile](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-local-memory-profile.md). Hosted latency under failure, memory attribution, and audit sink ownership remain open.

## Other milestones

[Talos · Production](../../phase/03-production/c-003-authorization-observability.md)
