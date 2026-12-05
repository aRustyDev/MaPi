# 0010 · Capacity readiness and candidate repair · Standalone stage plan

**Milestone** MVP · **Work item** W-009 · **Snapshot** Both hosted preflights failed. Scoped browser reader has local evidence. · [#227](https://github.com/aRustyDev/MaPi/issues/227) · [#49](https://github.com/aRustyDev/MaPi/issues/49)

## Run status and parallel work

**Ready locally.** Start packaging the parity-tested candidate and preparing measurement now, separately from 0007 and 0009. Coordinate owners if they edit the same browser paths. The hosted preflight needs an exclusive two-lane window.

## Goal

Use an instrumented short hosted preflight to identify and remove the documented memory or latency failure before a full workload run.

## Scope

Per-request isolate/Go/Wasm allocation, uncached session read cost, verifier queue, typed results, runner completeness and repeatable exact cleanup. Private synthetic staging only. Verify the exact resources and actions before any hosted mutation.

## Non-goals

A short test gives no #227 closure. Do not lower Argon2, enable authorization caching, omit failed calls or reclassify provider sampling as complete coverage.

## Prerequisites

- Stage inputs · [0006](../0006-private-staging/PLAN.md), [0008](../0008-operator-reads/PLAN.md).
- 0006 candidate, 0008 private management traffic, instrumented version pin, guarded two-lane seeding, private synthetic data scope and operator rollback. Both staging lanes use stock WhoAmI with highest_available. For a scoped-reader candidate, compare the exact policy, signed cookie and token digest with stock. Local stock PostgreSQL/Chromium passed both aal1 and highest_available (#485/#488), including stronger-assurance fallback and wrong-routine denial. Carry those tests forward. Before a hosted trial verify the serving policy, reviewed private reader package, named routine installation/permissions, exact schema, least-privilege role, cache-disabled binding and tested rollback. A tuple alone can survive token replacement.
- Verify scope, evidence freshness and resource authority before execution. Record any superseded deployment and the identity of the exact selected candidate.
- A separate synthetic origin needs independent qualification of the 0006 and 0008 evidence on the new pins. The [isolated PostgreSQL origin evaluation](../../../../../docs/src/reports/kratos-isolated-origin-evaluation.md) records the local tests, December 5 hosted isolation and lifecycle checks, and the failed readiness result on the dedicated pins.

## Context

The 45-second common and streamed builds completed 1/900 and 5/900 primary reads, 0/90 primary password attempts each, and 45/45 and 34/45 neighbor reads. Each failed all 80 browser journeys. Version-filtered tails observed 15 and 44 exceededMemory events. Neither run yielded a warm sign-in p95. Primary was restored to the common build.

## Example

A lower memory copy overhead alone is insufficient if the exact hosted load still reports exceededMemory. Keep that result on the failed candidate.

## Steps and tasks

1. Use the two published failed controls. Reproduce locally where needed and collect candidate-specific allocation, typed outcomes and traffic diagnostics. Avoid redeploying a known failing build solely to recreate its receipt.
2. Change one consequential implementation variable at a time. Compare a lower-cost live read or storage/runtime change against stock semantics for cookie/token, identity, expiry, scope and revocation.
3. Read deployed resource coverage and cache/SQL provenance. Repeat the short two-lane run and independent cleanup on the corrected candidate. Retain failed candidates as evidence.
4. Record outcome and evidence under the owning issue or report. Check the stop point with an independent reviewer.

## Acceptance criteria

- [ ] A corrected exact candidate passes the agreed readiness preflight with no observed resource-limit or overload failures and complete request accounting. Stock authentication and immediate scoped revocation remain intact.
- [ ] Keep the seed and teardown receipts, independent stock hash-parameter comparison, deployed versions, and the sampling and coverage statement with the preflight. Hand the measurement definitions to 0011.
- [ ] If using the new reader, compare valid, malformed, rotated token, revoked, expired, disabled, foreign owner and stronger-assurance cases with stock. An unavailable dependency closes the read. Preserve approved stock fallback, the first 401 after Admin 204 and a 200 neighbor.
- [ ] Repeat the documented 24-owned-identities-per-lane, 45-second profile, 20 password-eligible each. Account for 900/90 primary and 45 neighbor scheduled calls and all 80 browser sign-ins, including actual mixed-mode overlap. Require expected successes, zero misses, unchanged independently checked stock Argon2, no CPU/memory/overload failures and independent cleanup. Record timing distributions and provider coverage.

## Failure criteria

Memory limit, open authorization discrepancy, unknown cleanup, missing instrumentation coverage or latency above the gate means the full run stays fenced until a new candidate is ready. Record the observed failure, exact affected pin, rollback or cleanup outcome, and evidence needed to resume.

## Handoff and stop point

**Deliverable** A ready candidate and preflight evidence, or a bounded performance defect with a verified safe rollback.

A resource-limit event, credential or assurance mismatch, missed work, unknown coverage or pin change blocks the full run. End load, restore any experimental primary, observe 100% traffic and lifecycle, reconcile both databases, and retain the failed record. After a passing preflight, hand its unmodified candidate manifest to 0011 and end the stage.

## Agent prompt

Copy this prompt into an explicitly started implementation or goal session.

```text
/goal Complete Kratos stage 0010 — Capacity readiness and candidate repair.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0010-capacity-readiness/. Replay earlier evidence only when needed to verify this stage.

Scope
Per-request isolate/Go/Wasm allocation, uncached session read cost, verifier queue, typed results, runner completeness and repeatable exact cleanup.
Private synthetic staging only. Verify the exact resources and actions before any hosted mutation.

Run status at the reviewed snapshot
Ready locally · Start packaging the parity-tested candidate and preparing measurement now, separately from 0007 and 0009. Coordinate owners if they edit the same browser paths. The hosted preflight needs an exclusive two-lane window.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0006,0008. 0006 candidate, 0008 private management traffic, instrumented version pin, guarded two-lane seeding, private synthetic data scope and operator rollback. Both staging lanes use stock WhoAmI with highest_available. For a scoped-reader candidate, compare the exact policy, signed cookie and token digest with stock. Local stock PostgreSQL/Chromium passed both aal1 and highest_available (#485/#488), including stronger-assurance fallback and wrong-routine denial. Carry those tests forward. Before a hosted trial verify the serving policy, reviewed private reader package, named routine installation/permissions, exact schema, least-privilege role, cache-disabled binding and tested rollback. A tuple alone can survive token replacement.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- A corrected exact candidate passes the agreed readiness preflight with no observed resource-limit or overload failures and complete request accounting. Stock authentication and immediate scoped revocation remain intact.
- Keep the seed and teardown receipts, independent stock hash-parameter comparison, deployed versions, and the sampling and coverage statement with the preflight. Hand the measurement definitions to 0011.
- If using the new reader, compare valid, malformed, rotated token, revoked, expired, disabled, foreign owner and stronger-assurance cases with stock. An unavailable dependency closes the read. Preserve approved stock fallback, the first 401 after Admin 204 and a 200 neighbor.
- Repeat the documented 24-owned-identities-per-lane, 45-second profile, 20 password-eligible each. Account for 900/90 primary and 45 neighbor scheduled calls and all 80 browser sign-ins, including actual mixed-mode overlap. Require expected successes, zero misses, unchanged independently checked stock Argon2, no CPU/memory/overload failures and independent cleanup. Record timing distributions and provider coverage.

Failure criterion
Memory limit, open authorization discrepancy, unknown cleanup, missing instrumentation coverage or latency above the gate means the full run stays fenced until a new candidate is ready.

Stop point
A resource-limit event, credential or assurance mismatch, missed work, unknown coverage or pin change blocks the full run. End load, restore any experimental primary, observe 100% traffic and lifecycle, reconcile both databases, and retain the failed record. After a passing preflight, hand its unmodified candidate manifest to 0011 and end the stage.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```

## References

- [December 4 local readiness and rollback](../../../../../docs/src/reports/kratos-capacity-traffic-local.md#stage-0010-local-readiness-and-rollback)

- [Hosted capacity preflight and memory failure](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#hosted-capacity-preflight)
- [Two-project capacity runbook and fixture interface](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/workers/kratos/staging-smoke.md#secondary-stage-and-two-project-qualification)
- [Kratos telemetry and evidence contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/telemetry.md)
- [Hosted streamed comparison and restored primary](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#streamed-wasm-memory-comparison)
- [Local assurance-policy differential and hosted prerequisites](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#local-scoped-session-reader)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
