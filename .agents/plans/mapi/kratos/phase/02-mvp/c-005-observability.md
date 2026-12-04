# C-005 Operational evidence and upgrade qualification in Kratos MVP

[Inventory row](../../CAPABILITIES.md#c-005) · [Milestone](../../milestone/02-mvp.md)

## Delivery

- Implement scoped identity list and detail checks for Kratos operators.
- Measure the exact hosted Kratos candidate under a bounded identity workload.

## Builds on

[E-07](../../docs/assessment.md#e-07) · [E-10](../../docs/assessment.md#e-10). Proven hosted candidate and synthetic input set.

## Implementation steps

1. Expose an allowlisted private MaPi operator adapter for the approved identity read schema. Apply project scope and safe projection and verify upstream pages and exact ID detail separately.
2. Record ingress, Wasm, password verifier, Hyperdrive pool, SQL and session fence timings. Qualify cold start, sustained skew, saturation, pool disposal and telemetry for the exact isolated Workers candidate.

## Acceptance evidence

- [W-008](../../docs/github-issues.md#w-008). Prove list membership and pagination with a same-timestamp case, identity with no sessions and a foreign tenant. Detail and credential redaction have separate checks.
  - **List identities with no session or credential child row**. Scoped pages contain the expected identities once, including the zero-session identity. Detail gives the exact permitted owner and safe projection. No foreign or credential material appears.
- [W-009](../../docs/github-issues.md#w-009). Run 2 projects with 10,000 synthetic identities each. For a 30-minute proposed pilot profile at 20 session reads/s and 2 password attempts/s on the hot project, record warm p95, CPU, memory, pending verification and DB failures. Run 20 browser journeys per project at concurrency four with and without concurrent management. Meet the MaPi #49 limits of 55 MiB per Worker, 750 ms startup, 3.5 s warm sign-in p95 and zero CPU, memory or overload errors with unchanged Argon2. Exercise an unavailable Postgres origin and observe typed closed results.
  - The single-project private staging password fixture recorded a 3,478 ms p95 across 20 browser logins at concurrency four. The run checked the active #138 engine and ingress versions and left isolate temperature unclassified. Two-project runtime qualification is pending. [Private staging baseline](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-private-staging.md#four-way-password-sign-in-baseline)
  - A separately deployed secondary engine recorded 124 ms platform startup and a 3,266 ms p95 across 20 browser logins at concurrency four. Both dedicated databases passed pre-run and post-run migration and synthetic-row audits. The workload runner passed short local schedule and interruption checks. The composed hosted fixture and full run remain open. [Secondary project baseline](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-private-staging.md#secondary-project-baseline)

[Compatibility cases](../../docs/source-spec.md#compatibility-and-acceptance-cases)

## Issues and blockers

- [W-008](../../docs/github-issues.md#w-008) · after [W-003](../../docs/github-issues.md#w-003), [W-005](../../docs/github-issues.md#w-005) · Existing related work [#129](https://github.com/aRustyDev/mapi/issues/129), [#147](https://github.com/aRustyDev/mapi/issues/147).
- [W-009](../../docs/github-issues.md#w-009) · after [W-005](../../docs/github-issues.md#w-005), [W-008](../../docs/github-issues.md#w-008) · Existing related work [#49](https://github.com/aRustyDev/mapi/issues/49), [#138](https://github.com/aRustyDev/mapi/issues/138), [#142](https://github.com/aRustyDev/mapi/issues/142), [#143](https://github.com/aRustyDev/mapi/issues/143).

Open question. Profiler overhead and collector policy.

## Other milestones for this item

[Kratos Production](../../phase/03-production/c-005-observability.md)

The read-only Cloudflare check verified the active primary browser and both dedicated runtime database bindings. The complete pilot still needs version-bound evidence and direct PostgreSQL schema checks for every qualified lane. [Deployment check](https://github.com/aRustyDev/MaPi/blob/main/src/workers/kratos/staging-smoke.md#live-cloudflare-deployment-and-routing-checks)

The collector returned query latency and pool contention from both dedicated staging Hyperdrive configurations. The hosted workload still requires its own exact deployment window. [Hyperdrive readback evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-private-staging.md#hyperdrive-analytics-readback)
