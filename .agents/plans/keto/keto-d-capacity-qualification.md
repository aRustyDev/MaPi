# Keto MVP workstream D · Capacity qualification

The first available implementer takes D1 and D2 while feature qualification proceeds. Sol 6.2 owns D3 with the runner author. The qualifying soak follows functional acceptance on the exact assembled candidate. [Capacity #208](https://github.com/aRustyDev/MaPi/issues/208) · [Hot-check latency #291](https://github.com/aRustyDev/MaPi/issues/291)

## D1. Validate the runner and telemetry

```text
Act as the MaPi Keto capacity fixture implementer for issue #208.

Context
PR #378 provides a bounded scheduler. Issue #208 needs real service adapters
and enough telemetry to tell scheduled arrivals, completions, and skipped work
apart before any capacity conclusion is drawn.

Goals
- Verify the scheduler adapters and counters against a small local fixture.
- Deliver a runnable recipe and a metric-to-source map for release qualification.

Non-goals
Hosted traffic, the bounded failure run, and capacity sign-off.

Scope
Own the bounded mixed-load scheduler, normal service adapters, synthetic fixture,
and telemetry. Validate locally while the feature lanes continue.

Prerequisites
Start from PR #378 or its reviewed successor. Read the selected configuration
and the scheduler recipe at src/experiments/keto-sqlite-do/.justfile. The
documented recipe at the PR head is verify-mixed-scheduler.

Steps and tasks
1. Read the recipe and its effective local configuration. Pin the fixture revision.
2. Verify adapter outcomes against the manifest, including the cold project.
3. Check per-operation counters and the partial report emitted on stop.
4. Identify which metric sources are available and list gaps for hosted measurement.

Acceptance criteria
- Verify adapters for real point checks, Admin lists, grant mutations, and the
  cold-project control against a small synthetic manifest.
- Record offered, achieved, skipped, failed, and retried work per operation.
  Keep skipped arrivals in the totals and preserve partial results on stop.
- Identify the telemetry sources for per-operation percentiles, CPU, isolate
  memory headroom, and SQL work.

Failure criteria
- An adapter targets the wrong environment or produces the wrong fixture result.
- A skipped arrival disappears, partial output is lost, or counters cannot be
  reconciled with fixture outcomes. Missing telemetry remains a named gap.

Example
The fixture offers 10 point checks. Of those, 8 complete, 1 fails, and 1 is
skipped. Record a retry as a separate counter for the affected operation.

Stop point
Return the runner and recipe, local fixture manifest, verified SHA, commands
and results, telemetry sources, and redacted sample output. Record gaps and
hand the packet to D2. Stop before the bounded failure case or hosted load.
```

## D2. Verify bounded failure behavior

```text
Act as the MaPi Keto capacity fixture verifier for issue #208.

Context
Issue #208 expects controlled capacity failure and a functioning cold-project
control. A bounded fixture case establishes error behavior independently of
steady-state throughput.

Goals
- Verify fail-closed behavior at the declared synthetic fixture work limit.
- Preserve the cold-project result and any partial output when the case stops.

Non-goals
Hosted soak, shared-service saturation, and changing runtime work limits.

Scope
Use the controlled local synthetic fixture to verify the Worker's behavior when a
declared work budget is exhausted. Keep a cold-project control at its ordinary
rate. Treat this check as its own result.

Prerequisites
Require the reviewed D1 runner, fixture manifest, and telemetry. Declare the
fixture work limit and record the expected response and stop conditions.

Steps and tasks
1. Record the fixture's declared work limit, expected terminal result, and the
   control's known response. Use the existing bounded fixture case.
2. Observe the capacity result and independent cold-project result.
3. Apply the configured stop condition and preserve the available evidence.

Acceptance criteria
- A synthetic request over the fixture's work limit fails closed. The cold
  project continues to serve the expected result.
- End the case if the cold control fails or an unexpected allow, disclosure,
  or mutation occurs. The runner preserves partial measurements on stop.

Failure criteria
- An unexpected allow, disclosure, mutation, or cold-project failure stops the
  case immediately. Mark the capacity criterion failed.
- Unknown fixture limits or absent observations leave the result blocked.

Example
The bounded request reports capacity exceeded and produces
zero protected effects. The cold-project check returns its declared result.

Stop point
Report the fixture limit, observed failure behavior, cold-project result, and
partial measurements if stopped. Hand the result to Sol. Stop before the hosted
soak. A failed control or incorrect response stays open on #208.
```

## D3. Run the qualifying soak

```text
Act as the MaPi Keto release owner for capacity sign-off in #208 and #291.

Context
The earlier component soak is comparison evidence. Product capacity sign-off
requires the exact assembled candidate, integrated functional acceptance, and
measurements from real point-check, Admin list, and grant mutation paths.

Goals
- Measure the qualifying workload against the #208 thresholds.
- Give the owner enough evidence to disposition misses and follow up in #291.

Non-goals
Production load, latency tuning during the measured run, and sign-off based on
an earlier candidate or incomplete workload.

Scope
Run the bounded same-region product workload on the exact reviewed private
Woven candidate. Use two synthetic tenants, two projects per tenant, and
25,000 active tuples per project.

Prerequisites
Require D1 and D2 results and passing integrated two-tenant, two-project
functional acceptance after A3, B3, and C3. Pin the source SHA, deployed
Worker versions, policy and artifact digests, SQLite migrations, and region.
Review the previous component soak in docs/src/reports/keto-private-staging.md.

Steps and tasks
1. Review the functional gate and D1 and D2 outputs. Confirm the exact version,
   region, fixture scope, telemetry, and cold control.
2. Run the fixed 30-minute workload and record offered and achieved operations,
   dependency outcomes, and partial results if a control stops the run.
3. Compare the measured values with each threshold, and link the bounded case
   result and any budget disposition to the reported candidate.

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

Failure criteria
- Unexpected allow, disclosure, mutation, or cold-control failure invalidates
  the run. Record partial evidence and stop the workload.
- An incomplete run, missed offered rate, or missing required metric leaves the
  affected gate unverified. Measured budget misses require owner disposition.

Example
A point-check p95 of 130 ms misses the 125 ms budget. A write p95 of 380 ms
meets its budget. If memory headroom is unavailable, report the missing
measurement alongside the check miss and sign-off status.

Stop point
Publish redacted results under docs/src/reports/ with candidate provenance,
fixture, workload, and owner disposition. Link #208, #291, and milestone 16.
Return the capacity sign-off result or the exact missing evidence. Stop at the
MVP gate decision, which requires integrated functional acceptance and
capacity sign-off.
```

[Scheduler #378](https://github.com/aRustyDev/MaPi/pull/378) · [Earlier component soak](../../../docs/src/reports/keto-private-staging.md#hosted-indexed-component-qualification) · [Keto MVP milestone](https://github.com/aRustyDev/MaPi/milestone/16)
