# Keto MVP workstream D · Capacity qualification

**Owner** The first available implementer takes D1 while the feature lanes finish. Sol 6.2 owns D2 with the runner author. Start D2 only after D1 and the assembled two-tenant, two-project functional qualification pass.

**Goal** Measure the reviewed private Woven candidate under the four-project mixed workload and verify that a bounded capacity case fails closed. [Capacity #208](https://github.com/aRustyDev/MaPi/issues/208) · [Hot-check latency #291](https://github.com/aRustyDev/MaPi/issues/291)

## D1. Prepare adapters, fixture, and telemetry

Begin with #378’s bounded scheduler. Add or verify adapters for real point checks, Admin lists, grant mutations, and the cold-project control through the normal service paths. Validate operation outcomes against a small synthetic manifest. The scheduler’s documented test command at its PR head is `just -f src/experiments/keto-sqlite-do/.justfile verify-mixed-scheduler`. [Scheduler #378](https://github.com/aRustyDev/MaPi/pull/378)

- Record offered, achieved, skipped, failed, and retried work by operation. Keep skipped arrivals visible in the totals and preserve partial measurements when the runner stops.
- Declare the separate capacity case’s fixture work limit. Use one synthetic request beyond that limit and a cold-project control at the ordinary rate. End the case if the cold-project control fails or if an unexpected allow, disclosure, or mutation occurs.
- Return the runner, recipe, fixture manifest, sample redacted output, and telemetry source for each required metric.

## D2. Qualify the exact assembled candidate

Pin the reviewed source, Worker versions, policy and artifact digests, SQLite migrations, and region. Use two tenants, two projects per tenant, and **25,000 active tuples per project**. Run the same-region hot-project workload for **30 minutes** at **15 point checks/s, two Admin lists/s, and one grant mutation/s**, with a concurrent cold-project control. Verify revocation freshness under contention. Run the separate bounded capacity case and require fail-closed behavior with the cold project still serving its expected results.

| Measure | Acceptance target |
| --- | --- |
| Point check p95 | ≤125 ms |
| Acknowledged-write p95 | ≤400 ms |
| Isolate memory headroom | ≥25% |

Report offered and achieved rates, skipped work, errors, retries, per-operation p50/p95/p99, CPU, isolate memory headroom, and SQL work. Record the region, telemetry sources, sampling rates, and any unmeasured values. Record the owner’s disposition for each missed budget before capacity sign-off, and attach hot-check latency findings to #291.

**Exit** Publish redacted results under `docs/src/reports/` and link them from #208, #291, and the milestone. Include the candidate and fixture provenance, reproducible workload, duration, separate capacity-case result, and owner disposition. The MVP requires both integrated functional acceptance and capacity sign-off. [Keto MVP milestone](https://github.com/aRustyDev/MaPi/milestone/16)
