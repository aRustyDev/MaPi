# 0011 · Full hosted capacity and latency · Standalone stage plan

**Milestone** MVP · **Work item** W-009 · **Snapshot** Full 30-minute workload has no passing candidate preflight. · [#227](https://github.com/aRustyDev/MaPi/issues/227) · [#49](https://github.com/aRustyDev/MaPi/issues/49)

## Run status and parallel work

**Blocked.** Hold hosted execution for 0010. Run alone on both pilot lanes, including their verifier, operator and telemetry. No browser smoke, cleanup, deployment or fault exercise may share this measurement window.

## Goal

Run the complete two-project, 30-minute workload and browser batches on the exact ready deployment and account for every arrival and outcome.

## Scope

20,000 synthetic identities, independently observed stock Argon2, full hot and neighbor traffic, browser and management batches, resource and timings evidence, verified cleanup. Private synthetic staging only. Verify the exact resources and actions before any hosted mutation.

## Non-goals

Do not extrapolate from preflight, lower hashing cost, reuse evidence from another version or perform the destructive origin drill in the healthy window.

## Prerequisites

- Stage inputs · [0006](../0006-private-staging/PLAN.md), [0008](../0008-operator-reads/PLAN.md), [0010](../0010-capacity-readiness/PLAN.md).
- 0006 reviewed pins, 0008 private operator traffic, 0010 readiness, proven guarded seed/delete path, a 30-minute test window and complete outcome instrumentation. Match the exact candidate from a passing 0010, including assurance policy, read path and verifier. Confirm a 10,000-owned-identity inventory for each project, independent sentinels and cleanup, both with/without-management modes, and source coverage sufficient to assess resource failures.
- Verify scope, evidence freshness and resource authority before execution. Record any superseded deployment and the identity of the exact selected candidate.

## Context

The established profile is 10,000 identities per lane. The hot lane receives 20 live reads/s and 2 password attempts/s for 30 minutes. The current runner also sends one read/s to the neighbor. Each browser mode runs 20 journeys per project at concurrency four.

## Example

Record nearest-rank p95 from navigation through active session read. Include logout cleanup as an awaited requirement outside the measured sign-in interval.

## Steps and tasks

1. Pin exact source, asset, verifier and Worker versions, deployments, routing, databases, Hyperdrive, schema and migration ledger. Establish true counts, isolate projects and compare all configured Argon2 fields to stock.
2. Schedule the sustained workload without catch-up bursts. Record completed, failed, missed, queue and database failures, and measured component and p95 timings.
3. Run both sets of 20 journeys per lane at concurrency four, first without and then with management. Show that management overlaps each measured sign-in interval.
4. Gather CPU/outcomes and invocation memory distributions, exact version attribution where supported, and independent provider sample/coverage limitations. Verify zero cache hits and reconcile synthetic cleanup.
5. Record outcome and evidence under the owning issue or report. Check the stop point with an independent reviewer.

## Acceptance criteria

- [ ] On the same pin the complete workload, browser overlap, per-Worker ≤55 MiB, platform startup ≤750 ms, warm sign-in p95 ≤3.5 s, unchanged Argon2 and zero CPU/memory/overload errors all pass.
- [ ] Every scheduled call is accounted for and all expected outcomes succeed. Report read p95, CPU, memory, verifier pending peak, pool/SQL/fence timings and DB failures with method and coverage.
- [ ] Over 1,800 seconds account for 36,000 hot reads, 3,600 hot password attempts and 1,800 neighbor reads. Reconcile scheduled = completed + failed + missed per operation with expected successes. Record all 80 browser journeys by lane and mode, warm p95 and sample counts, and actual per-journey management overlap in the mixed mode.

## Failure criteria

Failed or missed arrivals, exceededMemory, unsupported metric presented as fact, unverified zero errors, lost version attribution, partial browser runs or incomplete cleanup means no passing #227. Record the observed failure, exact affected pin, rollback or cleanup outcome, and evidence needed to resume.

## Handoff and stop point

**Deliverable** A redacted reproducible healthy-window report and exact manifest for the separate fault/characterization readout.

Stop on pin drift, a resource failure or loss of fixture isolation. Disclose unobserved work and metric coverage, tear down only this fixture, verify both ledgers/counts, and repeat a full clean window after repair. On success, hand off only the healthy workload receipt. Keep #227 open pending fault and runtime characterization.

## Agent prompt

Copy this prompt into an explicitly started implementation or goal session.

```text
/goal Complete Kratos stage 0011 — Full hosted capacity and latency.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0011-sustained-capacity/. Replay earlier evidence only when needed to verify this stage.

Scope
20,000 synthetic identities, independently observed stock Argon2, full hot and neighbor traffic, browser and management batches, resource and timings evidence, verified cleanup.
Private synthetic staging only. Verify the exact resources and actions before any hosted mutation.

Run status at the reviewed snapshot
Blocked · Hold hosted execution for 0010. Run alone on both pilot lanes, including their verifier, operator and telemetry. No browser smoke, cleanup, deployment or fault exercise may share this measurement window.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0006,0008,0010. 0006 reviewed pins, 0008 private operator traffic, 0010 readiness, proven guarded seed/delete path, a 30-minute test window and complete outcome instrumentation. Match the exact candidate from a passing 0010, including assurance policy, read path and verifier. Confirm a 10,000-owned-identity inventory for each project, independent sentinels and cleanup, both with/without-management modes, and source coverage sufficient to assess resource failures.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- On the same pin the complete workload, browser overlap, per-Worker ≤55 MiB, platform startup ≤750 ms, warm sign-in p95 ≤3.5 s, unchanged Argon2 and zero CPU/memory/overload errors all pass.
- Every scheduled call is accounted for and all expected outcomes succeed. Report read p95, CPU, memory, verifier pending peak, pool/SQL/fence timings and DB failures with method and coverage.
- Over 1,800 seconds account for 36,000 hot reads, 3,600 hot password attempts and 1,800 neighbor reads. Reconcile scheduled = completed + failed + missed per operation with expected successes. Record all 80 browser journeys by lane and mode, warm p95 and sample counts, and actual per-journey management overlap in the mixed mode.

Failure criterion
Failed or missed arrivals, exceededMemory, unsupported metric presented as fact, unverified zero errors, lost version attribution, partial browser runs or incomplete cleanup means no passing #227.

Stop point
Stop on pin drift, a resource failure or loss of fixture isolation. Disclose unobserved work and metric coverage, tear down only this fixture, verify both ledgers/counts, and repeat a full clean window after repair. On success, hand off only the healthy workload receipt. Keep #227 open pending fault and runtime characterization.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```

## References

- [Hosted capacity preflight and memory failure](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#hosted-capacity-preflight)
- [Two-project capacity runbook and fixture interface](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/workers/kratos/staging-smoke.md#secondary-stage-and-two-project-qualification)
- [Guarded synthetic inventory seeder](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-capacity-seed-local.md)
- [Private workload client and cleanup contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-capacity-traffic-local.md)
- [Kratos telemetry and evidence contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/telemetry.md)
- [Hosted streamed comparison and restored primary](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#streamed-wasm-memory-comparison)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
