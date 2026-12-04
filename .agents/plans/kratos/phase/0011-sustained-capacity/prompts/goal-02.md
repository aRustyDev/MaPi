# 0011.02 · Implement or verify the stage

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0011 · Implement or verify the stage.
Use .agents/plans/kratos/phase/0011-sustained-capacity/PLAN.md and the current authoritative evidence.

Scope
20,000 synthetic identities, independently observed stock Argon2, full hot and neighbor traffic, browser and management batches, resource and timings evidence, verified cleanup.
Current run boundary · Blocked · Hold hosted execution for 0010. Run alone on both pilot lanes, including their verifier, operator and telemetry. No browser smoke, cleanup, deployment or fault exercise may share this measurement window.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0006,0008,0010. 0006 reviewed pins, 0008 private operator traffic, 0010 readiness, proven guarded seed/delete path, a 30-minute test window and complete outcome instrumentation. Match the exact candidate from a passing 0010, including assurance policy, read path and verifier. Confirm a 10,000-owned-identity inventory for each project, independent sentinels and cleanup, both with/without-management modes, and source coverage sufficient to assess resource failures.

Tasks
- Pin exact source, asset, verifier and Worker versions, deployments, routing, databases, Hyperdrive, schema and migration ledger. Establish true counts, isolate projects and compare all configured Argon2 fields to stock.
- Schedule the sustained workload without catch-up bursts. Record completed, failed, missed, queue and database failures, and measured component and p95 timings.
- Run both sets of 20 journeys per lane at concurrency four, first without and then with management. Show that management overlaps each measured sign-in interval.
- Gather CPU/outcomes and invocation memory distributions, exact version attribution where supported, and independent provider sample/coverage limitations. Verify zero cache hits and reconcile synthetic cleanup.

Acceptance criteria
- On the same pin the complete workload, browser overlap, per-Worker ≤55 MiB, platform startup ≤750 ms, warm sign-in p95 ≤3.5 s, unchanged Argon2 and zero CPU/memory/overload errors all pass.
- Every scheduled call is accounted for and all expected outcomes succeed. Report read p95, CPU, memory, verifier pending peak, pool/SQL/fence timings and DB failures with method and coverage.
- Over 1,800 seconds account for 36,000 hot reads, 3,600 hot password attempts and 1,800 neighbor reads. Reconcile scheduled = completed + failed + missed per operation with expected successes. Record all 80 browser journeys by lane and mode, warm p95 and sample counts, and actual per-journey management overlap in the mixed mode.

Stop point
Stop on pin drift, a resource failure or loss of fixture isolation. Disclose unobserved work and metric coverage, tear down only this fixture, verify both ledgers/counts, and repeat a full clean window after repair. On success, hand off only the healthy workload receipt. Keep #227 open pending fault and runtime characterization.
```
