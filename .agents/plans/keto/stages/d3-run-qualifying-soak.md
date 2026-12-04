# Keto MVP D3 · Run the qualifying soak

Act as the MaPi Keto release owner for capacity sign-off in #208 and #291.

## Context

The earlier component soak is comparison evidence. Product capacity sign-off
requires the exact assembled candidate, integrated functional acceptance, and
measurements from real point-check, Admin list, and grant mutation paths.

## Goals

- Measure the qualifying workload against the #208 thresholds.
- Give the owner enough evidence to disposition misses and follow up in #291.

## Non-goals

Production load, latency tuning during the measured run, and sign-off based on
an earlier candidate or incomplete workload.

## Scope

Run the bounded same-region product workload on the exact reviewed private
Woven candidate. Use two synthetic tenants, two projects per tenant, and
25,000 active tuples per project.

## Prerequisites

Require D1 and D2 results and passing integrated two-tenant, two-project
functional acceptance after A3, B3, and C3. Pin the source SHA, deployed
Worker versions, policy and artifact digests, SQLite migrations, and region.
Review the previous component soak in docs/src/reports/keto-private-staging.md.

## Steps and tasks

1. Review the functional gate and D1 and D2 outputs. Confirm the exact version,
   region, fixture scope, telemetry, and cold control.
2. Run the fixed 30-minute workload and record offered and achieved operations,
   dependency outcomes, and partial results if a control stops the run.
3. Compare the measured values with each threshold, and link the bounded case
   result and any budget disposition to the reported candidate.

## Acceptance criteria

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

## Failure criteria

- Unexpected allow, disclosure, mutation, or cold-control failure invalidates
  the run. Record partial evidence and stop the workload.
- An incomplete run, missed offered rate, or missing required metric leaves the
  affected gate unverified. Measured budget misses require owner disposition.

## Example

A point-check p95 of 130 ms misses the 125 ms budget. A write p95 of 380 ms
meets its budget. If memory headroom is unavailable, report the missing
measurement alongside the check miss and sign-off status.

## Stop point

Publish redacted results under docs/src/reports/ with candidate provenance,
fixture, workload, and owner disposition. Link #208, #291, and milestone 16.
Return the capacity sign-off result or the exact missing evidence. Stop at the
MVP gate decision, which requires integrated functional acceptance and
capacity sign-off.

## Related plans

- [Workstream D](../keto-d-capacity-qualification.md)
- [Prerequisite stage D1](d1-validate-runner-and-telemetry.md)
- [Prerequisite stage D2](d2-verify-bounded-failure.md)
- [Prerequisite stage A3](a3-record-hosted-qualification.md)
- [Prerequisite stage B3](b3-qualify-hosted-receipts.md)
- [Prerequisite stage C3](c3-qualify-hosted-list-contract.md)
