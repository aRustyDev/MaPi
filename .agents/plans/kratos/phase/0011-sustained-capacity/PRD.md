# 0011 · Product requirements

## Outcome

Run the complete two-project, 30-minute workload and browser batches on the exact ready deployment and account for every arrival and outcome.

## In scope

20,000 synthetic identities, independently observed stock Argon2, full hot and neighbor traffic, browser and management batches, resource and timings evidence, verified cleanup.

## Out of scope

Do not extrapolate from preflight, lower hashing cost, reuse evidence from another version or perform the destructive origin drill in the healthy window.

## Release criteria

- [ ] On the same pin the complete workload, browser overlap, per-Worker ≤55 MiB, platform startup ≤750 ms, warm sign-in p95 ≤3.5 s, unchanged Argon2 and zero CPU/memory/overload errors all pass.
- [ ] Every scheduled call is accounted for and all expected outcomes succeed. Report read p95, CPU, memory, verifier pending peak, pool/SQL/fence timings and DB failures with method and coverage.
- [ ] Over 1,800 seconds account for 36,000 hot reads, 3,600 hot password attempts and 1,800 neighbor reads. Reconcile scheduled = completed + failed + missed per operation with expected successes. Record all 80 browser journeys by lane and mode, warm p95 and sample counts, and actual per-journey management overlap in the mixed mode.

## Affected users and consumers

This stage hands its result to the next Kratos stage and the tracked consumers below. Use the stated test context to limit any product claim.

A redacted reproducible healthy-window report and exact manifest for the separate fault/characterization readout.

## Disposition

Stop on pin drift, a resource failure or loss of fixture isolation. Disclose unobserved work and metric coverage, tear down only this fixture, verify both ledgers/counts, and repeat a full clean window after repair. On success, hand off only the healthy workload receipt. Keep #227 open pending fault and runtime characterization.

[#227](https://github.com/aRustyDev/MaPi/issues/227) · [#49](https://github.com/aRustyDev/MaPi/issues/49)
