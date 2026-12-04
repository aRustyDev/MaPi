# 0010.02 · Implement or verify the stage

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0010 · Implement or verify the stage.
Use .agents/plans/kratos/phase/0010-capacity-readiness/PLAN.md and the current authoritative evidence.

Scope
Per-request isolate/Go/Wasm allocation, uncached session read cost, verifier queue, typed results, runner completeness and repeatable exact cleanup.
Current run boundary · Ready locally · Start packaging the parity-tested candidate and preparing measurement now, separately from 0007 and 0009. Coordinate owners if they edit the same browser paths. The hosted preflight needs an exclusive two-lane window.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0006,0008. 0006 candidate, 0008 private management traffic, instrumented version pin, guarded two-lane seeding, private synthetic data scope and operator rollback. Both staging lanes use stock WhoAmI with highest_available. For a scoped-reader candidate, compare the exact policy, signed cookie and token digest with stock. Local stock PostgreSQL/Chromium passed both aal1 and highest_available (#485/#488), including stronger-assurance fallback and wrong-routine denial. Carry those tests forward. Before a hosted trial verify the serving policy, reviewed private reader package, named routine installation/permissions, exact schema, least-privilege role, cache-disabled binding and tested rollback. A tuple alone can survive token replacement.

Tasks
- Use the two published failed controls. Reproduce locally where needed and collect candidate-specific allocation, typed outcomes and traffic diagnostics. Avoid redeploying a known failing build solely to recreate its receipt.
- Change one consequential implementation variable at a time. Compare a lower-cost live read or storage/runtime change against stock semantics for cookie/token, identity, expiry, scope and revocation.
- Read deployed resource coverage and cache/SQL provenance. Repeat the short two-lane run and independent cleanup on the corrected candidate. Retain failed candidates as evidence.

Acceptance criteria
- A corrected exact candidate passes the agreed readiness preflight with no observed resource-limit or overload failures and complete request accounting. Stock authentication and immediate scoped revocation remain intact.
- Keep the seed and teardown receipts, independent stock hash-parameter comparison, deployed versions, and the sampling and coverage statement with the preflight. Hand the measurement definitions to 0011.
- If using the new reader, compare valid, malformed, rotated token, revoked, expired, disabled, foreign owner and stronger-assurance cases with stock. An unavailable dependency closes the read. Preserve approved stock fallback, the first 401 after Admin 204 and a 200 neighbor.
- Repeat the documented 24-owned-identities-per-lane, 45-second profile, 20 password-eligible each. Account for 900/90 primary and 45 neighbor scheduled calls and all 80 browser sign-ins, including actual mixed-mode overlap. Require expected successes, zero misses, unchanged independently checked stock Argon2, no CPU/memory/overload failures and independent cleanup. Record timing distributions and provider coverage.

Stop point
A resource-limit event, credential or assurance mismatch, missed work, unknown coverage or pin change blocks the full run. End load, restore any experimental primary, observe 100% traffic and lifecycle, reconcile both databases, and retain the failed record. After a passing preflight, hand its unmodified candidate manifest to 0011 and end the stage.
```
