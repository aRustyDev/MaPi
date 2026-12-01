# C-001 Pinned Go/Wasm and OPL runtime in Keto MVP

[C-001 inventory](../../CAPABILITIES.md#c-001) · [Milestone hub](../../milestone/02-mvp.md)

## Delivery

Measure hosted Keto isolation, contention, and telemetry.

## Builds on

Build on the [Prototype plan](../../phase/01-prototype/c-001-runtime-and-policy.md). Prerequisite evidence includes selected community pin or verified existing fork.

## Implementation

1. Run a Keto-only staged soak with synthetic controls, restart, revocation under load, one overloaded/expensive graph, and one unaffected project. Bind admission, query, transaction and audit telemetry together. Publish usage, bundle, CPU, memory, and latency with candidate identifiers and the selected capacity budget.

## Acceptance evidence

- [W-007](../../docs/github-issues.md#w-007) Store per-operation p50/p95/p99, errors, retries, SQL work, connection use, overhead and redaction evidence for the declared fixture. The proposed fixture has two tenants, four projects and 25,000 tuples per project. Run the hot project for 30 minutes at 15 checks/s, two lists/s and one grant mutation/s. Record same-region results against proposed check p95 ≤125 ms, write p95 ≤400 ms and at least 25% isolate memory headroom. Identify fail-closed overload behavior and obtain disposition for misses. No stale allow or data leak is acceptable.

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Issues and blockers

- [W-007](../../docs/github-issues.md#w-007). After [W-005](../../docs/github-issues.md#w-005) · [W-006](../../docs/github-issues.md#w-006). Existing references [#130](../../docs/existing-work.md#issue-130) · [#140](../../docs/existing-work.md#issue-140) · [#148](../../docs/existing-work.md#issue-148).

Open question. Active branch, host bridge, policy compilation options. Hold the milestone gate for build and policy drift from approved artifacts. Estimated size L.

## Other milestones for this item

[PoC](../../phase/00-poc/c-001-runtime-and-policy.md) · [Prototype](../../phase/01-prototype/c-001-runtime-and-policy.md)
