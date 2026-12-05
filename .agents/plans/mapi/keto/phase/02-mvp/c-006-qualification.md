# C-006 Observability, benchmarking and release evidence in Keto MVP

[C-006 inventory](../../CAPABILITIES.md#c-006) · [Milestone hub](../../milestone/02-mvp.md)

## Delivery

Measure hosted Keto isolation, contention, and telemetry.

## Builds on

Build on the [PoC plan](../../phase/00-poc/c-006-qualification.md). Prerequisite evidence includes redacted synthetic environment and exact workloads.

## Implementation

1. Run a Keto-only staged soak with synthetic controls, restart, revocation under load, one overloaded/expensive graph, and one unaffected project. Bind admission, query, transaction and audit telemetry together. Publish usage, bundle, CPU, memory, and latency with candidate identifiers and the selected capacity budget.

The [indexed local profiling diagnostic](../../../../../../docs/src/reports/keto-indexed-local-profile.md) records bounded local stage and queue observations for #291. It does not close the hosted capacity gate.

## Acceptance evidence

- [W-007](../../docs/github-issues.md#w-007) Store per-operation p50/p95/p99, errors, retries, SQL work, connection use, overhead and redaction evidence for the declared fixture. The proposed fixture has two tenants, four projects and 25,000 tuples per project. Run the hot project for 30 minutes at 15 checks/s, two lists/s and one grant mutation/s. Record same-region results against proposed check p95 ≤125 ms, write p95 ≤400 ms and at least 25% isolate memory headroom. Identify fail-closed overload behavior and obtain disposition for misses. No stale allow or data leak is acceptable.

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Issues and blockers

- [W-007](../../docs/github-issues.md#w-007). After [W-005](../../docs/github-issues.md#w-005) · [W-006](../../docs/github-issues.md#w-006). Existing references [#130](../../docs/existing-work.md#issue-130) · [#140](../../docs/existing-work.md#issue-140) · [#148](../../docs/existing-work.md#issue-148).

The D3 attempt on `ae4ac16` recorded hosted versions and partial latency, CPU, memory and SQL metrics. A revoke 503 stopped the run. Hold the milestone gate until the failed response is attributed and a new qualifying workload passes. [D3 evidence](../../../../../../docs/src/reports/keto-d3-ae4ac16.md).

## Other milestones for this item

[PoC](../../phase/00-poc/c-006-qualification.md) · [Production](../../phase/03-production/c-006-qualification.md)
