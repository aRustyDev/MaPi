# Keto MVP workstream D · Capacity qualification

The first available implementer takes D1 and D2 while feature qualification proceeds. Sol 6.2 owns D3 with the runner author. The qualifying soak follows functional acceptance on the exact assembled candidate. [Capacity #208](https://github.com/aRustyDev/MaPi/issues/208) · [Hot-check latency #291](https://github.com/aRustyDev/MaPi/issues/291)

## D1. Validate the runner and telemetry

```text
Act as the MaPi Keto capacity fixture implementer for issue #208.

Scope
Own the bounded mixed-load scheduler, normal service adapters, synthetic fixture,
and telemetry. Validate locally while the feature lanes continue.

Prerequisites
Start from PR #378 or its reviewed successor. Read the selected configuration
and the scheduler recipe at src/experiments/keto-sqlite-do/.justfile. The
documented recipe at the PR head is verify-mixed-scheduler.

Acceptance criteria
- Verify adapters for real point checks, Admin lists, grant mutations, and the
  cold-project control against a small synthetic manifest.
- Record offered, achieved, skipped, failed, and retried work per operation.
  Keep skipped arrivals in the totals and preserve partial results on stop.
- Identify the telemetry sources for per-operation percentiles, CPU, isolate
  memory headroom, and SQL work.

Stop point
Return the runner and recipe, local fixture manifest, verified SHA, commands
and results, telemetry sources, and redacted sample output. Record gaps and
hand the packet to D2. Stop before the bounded failure case or hosted load.
```

## D2. Verify bounded failure behavior

```text
Act as the MaPi Keto capacity fixture verifier for issue #208.

Scope
Use the controlled synthetic fixture to verify the Worker's behavior when a
declared work budget is exhausted. Keep a cold-project control at its ordinary
rate. Treat this check as its own result.

Prerequisites
Require the reviewed D1 runner, fixture manifest, and telemetry. Declare the
fixture work limit and record the expected response and stop conditions.

Acceptance criteria
- A synthetic request over the fixture's work limit fails closed. The cold
  project continues to serve the expected result.
- End the case if the cold control fails or an unexpected allow, disclosure,
  or mutation occurs. The runner preserves partial measurements on stop.

Stop point
Report the fixture limit, observed failure behavior, cold-project result, and
partial measurements if stopped. Hand the result to Sol. Stop before the hosted
soak. A failed control or incorrect response stays open on #208.
```

## D3. Run the qualifying soak

```text
Act as the MaPi Keto release owner for capacity sign-off in #208 and #291.

Scope
Run the bounded same-region product workload on the exact reviewed private
Woven candidate. Use two synthetic tenants, two projects per tenant, and
25,000 active tuples per project.

Prerequisites
Require D1 and D2 results and passing integrated two-tenant, two-project
functional acceptance after A3, B3, and C3. Pin the source SHA, deployed
Worker versions, policy and artifact digests, SQLite migrations, and region.
Review the previous component soak in docs/src/reports/keto-private-staging.md.

Acceptance criteria
- For 30 minutes, offer the hot project 15 point checks/s, two Admin lists/s,
  and one grant mutation/s, with a concurrent cold-project control. Verify
  revocation freshness under contention and record the separate bounded
  capacity result for the candidate.
- Record offered and achieved rates, skipped work, failures, retries,
  per-operation p50/p95/p99, CPU, memory headroom, SQL work, telemetry sources,
  sampling rates, and any unmeasured values.
- Compare results against point-check p95 ≤125 ms, acknowledged-write p95
  ≤400 ms, and isolate memory headroom ≥25%. Record the owner's disposition for
  each missed budget before capacity sign-off. Link latency findings to #291.

Stop point
Publish redacted results under docs/src/reports/ with candidate provenance,
fixture, workload, and owner disposition. Link #208, #291, and milestone 16.
Return the capacity sign-off result or the exact missing evidence. Stop at the
MVP gate decision, which requires integrated functional acceptance and
capacity sign-off.
```

[Scheduler #378](https://github.com/aRustyDev/MaPi/pull/378) · [Earlier component soak](../../../docs/src/reports/keto-private-staging.md#hosted-indexed-component-qualification) · [Keto MVP milestone](https://github.com/aRustyDev/MaPi/milestone/16)
