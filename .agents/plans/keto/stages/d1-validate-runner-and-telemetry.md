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

## Fixture scope

Use the bounded scheduler from #378 or its reviewed successor with local
workerd product routes and a small manifest of synthetic grants, admins and an
independent cold project. Implement missing pointCheck, adminList, mutation
and coldControl adapters and their fixture setup. Keep adapter destinations
local and enforce per-call timeouts.

## Prerequisites

Start from PR #378 or its reviewed successor. Read the selected configuration
and the scheduler recipe at src/experiments/keto-sqlite-do/.justfile. The
documented recipe at the PR head is verify-mixed-scheduler.

## Steps and tasks

1. Read the recipe and effective local configuration. Pin the scheduler SHA and
   manifest. Run the scheduler unit recipe, then exercise each adapter against
   the local product route and a known expected result.
2. Supply a reproducible local integration recipe. Verify the cold control uses
   a separate project and record the route and owner for each adapter.
3. Verify partial reporting on a controlled stop and reconcile offered arrivals
   with achieved, failed and skipped. Track retries separately.
4. Document the metric sources, denominators, timings and hosted measurement
   gaps. Hand D2 the working integration recipe and the redacted sample.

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

## Checkpoint and resume

Start a handoff at `docs/src/reports/keto-d1-<sha>.md` before the first case.
Record the worktree, branch, starting SHA, relevant pending edits, fixture alias
and effective configuration. After each case, save the tested revision, verdict,
redacted evidence path and next step. Mark unavailable evidence as blocked and
continue independent cases when the fixture is healthy. Keep credentials,
cookies, CSRF values and raw cursors out of the handoff.

Record each adapter as implemented, verified or pending, with its route, fixture
alias, expected response and counters. Record the location of a partial report
before testing interruption. On resume, verify the adapter revision and local
target, then rerun any incomplete adapter and the counter reconciliation.

## Stop point

Return the runner and recipe, local fixture manifest, verified SHA, commands
and results, telemetry sources, and redacted sample output. Record gaps and
hand the packet to D2. Stop before the bounded failure case or hosted load.

## Related plans

- [Workstream D](../keto-d-capacity-qualification.md)
