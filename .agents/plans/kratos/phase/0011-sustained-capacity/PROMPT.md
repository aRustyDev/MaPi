# 0011 · Stage goal prompt

Review the [standalone stage plan](PLAN.md) and confirm the scope before pasting the block into a goal session.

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
