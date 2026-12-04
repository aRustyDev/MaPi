# 0010 · Stage goal prompt

Review the [standalone stage plan](PLAN.md) and confirm the scope before pasting the block into a goal session.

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
