# C-002 Project-scoped durable key and policy authority

[Talos · MVP](../../milestone/02-mvp.md) · [Inventory](../../CAPABILITIES.md#c-002)

## Delivery

Qualify MaPi machine ingress for the project-scoped durable key and policy authority surface.

## Builds on

[Talos · Prototype](../../phase/01-prototype/c-002-project-authority.md)

Prerequisite work uses qualified storage and one owner per project.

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

Remaining question concerns hosted transaction bridge, scope freshness and restore proof.

## Other milestones

[Talos · PoC](../../phase/00-poc/c-002-project-authority.md) · [Talos · Prototype](../../phase/01-prototype/c-002-project-authority.md) · [Talos · Production](../../phase/03-production/c-002-project-authority.md)
