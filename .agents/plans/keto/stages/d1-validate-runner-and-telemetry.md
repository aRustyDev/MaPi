# Keto MVP D1 · Validate the runner and telemetry

Act as the MaPi Keto capacity fixture implementer for issue #208.

## Context

PR #378 provides a bounded scheduler. Issue #208 needs real service adapters
and enough telemetry to tell scheduled arrivals, completions, and skipped work
apart before any capacity conclusion is drawn.

## Goals

- Verify the scheduler adapters and counters against a small local fixture.
- Deliver a runnable recipe and a metric-to-source map for release qualification.

## Non-goals

Hosted traffic, the bounded failure run, and capacity sign-off.

## Scope

Own the bounded mixed-load scheduler, normal service adapters, synthetic fixture,
and telemetry. Validate locally while the feature lanes continue.

## Prerequisites

Start from PR #378 or its reviewed successor. Read the selected configuration
and the scheduler recipe at src/experiments/keto-sqlite-do/.justfile. The
documented recipe at the PR head is verify-mixed-scheduler.

## Steps and tasks

1. Read the recipe and its effective local configuration. Pin the fixture revision.
2. Verify adapter outcomes against the manifest, including the cold project.
3. Check per-operation counters and the partial report emitted on stop.
4. Identify which metric sources are available and list gaps for hosted measurement.

## Acceptance criteria

- Verify adapters for real point checks, Admin lists, grant mutations, and the
  cold-project control against a small synthetic manifest.
- Record offered, achieved, skipped, failed, and retried work per operation.
  Keep skipped arrivals in the totals and preserve partial results on stop.
- Identify the telemetry sources for per-operation percentiles, CPU, isolate
  memory headroom, and SQL work.

## Failure criteria

- An adapter targets the wrong environment or produces the wrong fixture result.
- A skipped arrival disappears, partial output is lost, or counters cannot be
  reconciled with fixture outcomes. Missing telemetry remains a named gap.

## Example

The fixture offers 10 point checks. Of those, 8 complete, 1 fails, and 1 is
skipped. Record a retry as a separate counter for the affected operation.

## Stop point

Return the runner and recipe, local fixture manifest, verified SHA, commands
and results, telemetry sources, and redacted sample output. Record gaps and
hand the packet to D2. Stop before the bounded failure case or hosted load.

## Related plans

- [Workstream D](../keto-d-capacity-qualification.md)
