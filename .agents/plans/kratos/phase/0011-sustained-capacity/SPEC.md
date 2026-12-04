# 0011 · Technical specification

## Contract

Run the complete two-project, 30-minute workload and browser batches on the exact ready deployment and account for every arrival and outcome. The established profile is 10,000 identities per lane. The hot lane receives 20 live reads/s and 2 password attempts/s for 30 minutes. The current runner also sends one read/s to the neighbor. Each browser mode runs 20 journeys per project at concurrency four.

## Scope and preconditions

20,000 synthetic identities, independently observed stock Argon2, full hot and neighbor traffic, browser and management batches, resource and timings evidence, verified cleanup.

0006 reviewed pins, 0008 private operator traffic, 0010 readiness, proven guarded seed/delete path, a 30-minute test window and complete outcome instrumentation. Match the exact candidate from a passing 0010, including assurance policy, read path and verifier. Confirm a 10,000-owned-identity inventory for each project, independent sentinels and cleanup, both with/without-management modes, and source coverage sufficient to assess resource failures.

## Observable behavior

- On the same pin the complete workload, browser overlap, per-Worker ≤55 MiB, platform startup ≤750 ms, warm sign-in p95 ≤3.5 s, unchanged Argon2 and zero CPU/memory/overload errors all pass.
- Every scheduled call is accounted for and all expected outcomes succeed. Report read p95, CPU, memory, verifier pending peak, pool/SQL/fence timings and DB failures with method and coverage.
- Over 1,800 seconds account for 36,000 hot reads, 3,600 hot password attempts and 1,800 neighbor reads. Reconcile scheduled = completed + failed + missed per operation with expected successes. Record all 80 browser journeys by lane and mode, warm p95 and sample counts, and actual per-journey management overlap in the mixed mode.

## Denial and failure boundary

Failed or missed arrivals, exceededMemory, unsupported metric presented as fact, unverified zero errors, lost version attribution, partial browser runs or incomplete cleanup means no passing #227. Do not extrapolate from preflight, lower hashing cost, reuse evidence from another version or perform the destructive origin drill in the healthy window.

## Reference scenario

Record nearest-rank p95 from navigation through active session read. Include logout cleanup as an awaited requirement outside the measured sign-in interval.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [Hosted capacity preflight and memory failure](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#hosted-capacity-preflight)
- [Two-project capacity runbook and fixture interface](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/workers/kratos/staging-smoke.md#secondary-stage-and-two-project-qualification)
- [Guarded synthetic inventory seeder](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-capacity-seed-local.md)
- [Private workload client and cleanup contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-capacity-traffic-local.md)
- [Kratos telemetry and evidence contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/telemetry.md)
- [Hosted streamed comparison and restored primary](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#streamed-wasm-memory-comparison)
