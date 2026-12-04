# 0010 · Technical specification

## Contract

Use an instrumented short hosted preflight to identify and remove the documented memory or latency failure before a full workload run. The 45-second common and streamed builds completed 1/900 and 5/900 primary reads, 0/90 primary password attempts each, and 45/45 and 34/45 neighbor reads. Each failed all 80 browser journeys. Version-filtered tails observed 15 and 44 exceededMemory events. Neither run yielded a warm sign-in p95. Primary was restored to the common build.

## Scope and preconditions

Per-request isolate/Go/Wasm allocation, uncached session read cost, verifier queue, typed results, runner completeness and repeatable exact cleanup.

0006 candidate, 0008 private management traffic, instrumented version pin, guarded two-lane seeding, private synthetic data scope and operator rollback. Both staging lanes use stock WhoAmI with highest_available. For a scoped-reader candidate, compare the exact policy, signed cookie and token digest with stock. Local stock PostgreSQL/Chromium passed both aal1 and highest_available (#485/#488), including stronger-assurance fallback and wrong-routine denial. Carry those tests forward. Before a hosted trial verify the serving policy, reviewed private reader package, named routine installation/permissions, exact schema, least-privilege role, cache-disabled binding and tested rollback. A tuple alone can survive token replacement.

## Observable behavior

- A corrected exact candidate passes the agreed readiness preflight with no observed resource-limit or overload failures and complete request accounting. Stock authentication and immediate scoped revocation remain intact.
- Keep the seed and teardown receipts, independent stock hash-parameter comparison, deployed versions, and the sampling and coverage statement with the preflight. Hand the measurement definitions to 0011.
- If using the new reader, compare valid, malformed, rotated token, revoked, expired, disabled, foreign owner and stronger-assurance cases with stock. An unavailable dependency closes the read. Preserve approved stock fallback, the first 401 after Admin 204 and a 200 neighbor.
- Repeat the documented 24-owned-identities-per-lane, 45-second profile, 20 password-eligible each. Account for 900/90 primary and 45 neighbor scheduled calls and all 80 browser sign-ins, including actual mixed-mode overlap. Require expected successes, zero misses, unchanged independently checked stock Argon2, no CPU/memory/overload failures and independent cleanup. Record timing distributions and provider coverage.

## Denial and failure boundary

Memory limit, open authorization discrepancy, unknown cleanup, missing instrumentation coverage or latency above the gate means the full run stays fenced until a new candidate is ready. A short test gives no #227 closure. Do not lower Argon2, enable authorization caching, omit failed calls or reclassify provider sampling as complete coverage.

## Reference scenario

A lower memory copy overhead alone is insufficient if the exact hosted load still reports exceededMemory. Keep that result on the failed candidate.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [Hosted capacity preflight and memory failure](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#hosted-capacity-preflight)
- [Two-project capacity runbook and fixture interface](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/workers/kratos/staging-smoke.md#secondary-stage-and-two-project-qualification)
- [Kratos telemetry and evidence contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/telemetry.md)
- [Hosted streamed comparison and restored primary](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#streamed-wasm-memory-comparison)
- [Local assurance-policy differential and hosted prerequisites](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#local-scoped-session-reader)
