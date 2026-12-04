# W-006-A · Prepare load tools and exact evidence plan

W-006 / W-006-A · MVP · [#199](https://github.com/aRustyDev/MaPi/issues/199)

**Execution scope** Local and read-only preparation

**Evidence at the planning snapshot** The compact successor delivered 70.74 successful checks/s, 3.11 s client p95 and 56 Talos memory-limit events. The timing build has a private admission pass and awaits its own #199 run. No reduced release cohort has been accepted.

**Dispatch** READY IN PARALLEL · local run preparation. [Review evidence](../../../refs/mvp-evidence.md)

## Context

Preparation can run in parallel with W-005-B through D. The scheduled workload is 10,000 keys, 7,000/3,000, 100 total verify arrivals per second for 30 minutes. Start #199 relays and hosted traffic only after W-005-D, approved workload/telemetry window and exact preflight prerequisites.

[Private held load runbook](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/workers/machine-held-app/LOAD.md) · [talos-telemetry-sampler.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/scripts/talos-telemetry-sampler.md) · [talos-admission-runner.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-admission-runner.md) · [#199](https://github.com/aRustyDev/MaPi/issues/199)

## Goals

- Freeze the release thresholds and observation coverage, validate the scheduler locally, and scope the protected run opportunity.

## Non-goals

- Starting hosted relays or load during preparation
- Changing the success threshold to fit a diagnostic

## Prerequisites

- Accepted predecessor handoffs [W-005-A](../../../phase/0005-hosted-admission/prompts/goal-a-verify-machine-admission-boundary.md).
- Use current qualification manifest schema, pinned runner/collector, reviewed evidence owners, and the #145/#199 scope.
- Use W-005-A and the current LOAD.md, strict diagnostics and version-pinned collectors. Use local doubles and recorded, sanitized inputs for this preparation.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Run local negative/preflight/strict-schedule tests. Check timeouts, missed-slot accounting, recovery journal consistency and redaction.
2. Prepare schedules, actual bounded time windows, exact deployment monitoring, baseline/pilot labels, cold/restart observations, regional execution, and per-store counters.
3. Predefine report units and percentiles, 150 ms warm-path p95, 25% memory headroom, 55 MiB proposed Talos bundle and zero false allows/rejected effects. Record the approval status for the hosted workload and telemetry window as an input to W-006-B.

## Acceptance criteria

- [ ] The manifest can reproduce profile, scheduler parameters, probes, source/artifact pins, allowed relay endpoints and the exact reporting thresholds.
- [ ] Local doubles and authorized evidence reads can proceed. Hosted load requires W-005-D, an approved workload and telemetry window, and a reconciled exact profile.
- [ ] Rehearse preflight rejection, schedule persistence, late versus concurrency misses, strict failure labels, interruption and same-profile reconciliation. Name the load writer, observer, exact window, region, artifact identities and evidence required to start.

## Failure criteria

- Unbounded or unauthenticated live operations, missing cold/SQL/cost telemetry, imprecise targets, or unreviewed scheduler semantics block the run.

## Example

At 100 arrivals/s for 1,800 seconds, the scheduler must account for all 180,000 slots across successes, attempts, errors and missed categories.

## Reproduction entry points

Use the owning build and fixture prerequisites. Run from the MaPi repository root with the local synthetic environment.

```sh
node --test scripts/talos-deployment-collector.test.mjs scripts/talos-deployment-pin.test.mjs scripts/talos-load-runner.test.mjs src/workers/machine-held-app/load-fixture.test.mjs
```

## Outputs and stop point

Deliver reviewed run manifest, preflight and observation checklist.

Deliver the manifest and dry-run results. Mark missing live permissions or windows as launch blockers. Keep relays and hosted fixtures idle.

Eligible dependent stages after acceptance [W-006-B](../../../phase/0006-capacity-and-redaction/prompts/goal-b-run-exact-full-profile.md), [W-006-C](../../../phase/0006-capacity-and-redaction/prompts/goal-c-collect-redaction-and-runtime.md).

## Copyable agent prompt

```text
Run stage W-006-A for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Prepare load tools and exact evidence plan. Lane: Local and read-only preparation.
Workstream: W-006 / GitHub #199. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: READY IN PARALLEL · local run preparation.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
Preparation can run in parallel with W-005-B through D. The scheduled workload is 10,000 keys, 7,000/3,000, 100 total verify arrivals per second for 30 minutes. Start #199 relays and hosted traffic only after W-005-D, approved workload/telemetry window and exact preflight prerequisites.

Goals:
- Freeze the release thresholds and observation coverage, validate the scheduler locally, and scope the protected run opportunity.

Out of scope:
- Starting hosted relays or load during preparation
- Changing the success threshold to fit a diagnostic

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: W-005-A.
- Use current qualification manifest schema, pinned runner/collector, reviewed evidence owners, and the #145/#199 scope.
- Use W-005-A and the current LOAD.md, strict diagnostics and version-pinned collectors. Use local doubles and recorded, sanitized inputs for this preparation.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Run local negative/preflight/strict-schedule tests. Check timeouts, missed-slot accounting, recovery journal consistency and redaction.
2. Prepare schedules, actual bounded time windows, exact deployment monitoring, baseline/pilot labels, cold/restart observations, regional execution, and per-store counters.
3. Predefine report units and percentiles, 150 ms warm-path p95, 25% memory headroom, 55 MiB proposed Talos bundle and zero false allows/rejected effects. Record the approval status for the hosted workload and telemetry window as an input to W-006-B.

Acceptance:
- The manifest can reproduce profile, scheduler parameters, probes, source/artifact pins, allowed relay endpoints and the exact reporting thresholds.
- Local doubles and authorized evidence reads can proceed. Hosted load requires W-005-D, an approved workload and telemetry window, and a reconciled exact profile.
- Rehearse preflight rejection, schedule persistence, late versus concurrency misses, strict failure labels, interruption and same-profile reconciliation. Name the load writer, observer, exact window, region, artifact identities and evidence required to start.

Failure conditions:
- Unbounded or unauthenticated live operations, missing cold/SQL/cost telemetry, imprecise targets, or unreviewed scheduler semantics block the run.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Reviewed run manifest, preflight and observation checklist.
Stop point: Deliver the manifest and dry-run results. Mark missing live permissions or windows as launch blockers. Keep relays and hosted fixtures idle.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
