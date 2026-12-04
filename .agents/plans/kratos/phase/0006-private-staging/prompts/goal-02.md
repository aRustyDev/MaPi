# 0006.02 · Implement or verify the stage

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0006 · Implement or verify the stage.
Use .agents/plans/kratos/phase/0006-private-staging/PLAN.md and the current authoritative evidence.

Scope
The approved Woven Neon project, dedicated synthetic databases, staging topology, migration and credential roles, stock verifier continuity, deployment pins, rollback and readback.
Current run boundary · Carry forward · Read-only version and binding reconciliation can run next to all local work. Reserve primary and secondary before any hosted rollout, smoke or rollback.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0002,0003. 0002 artifact, 0003 ownership rules, recorded #147 staging approval, an authorized Woven Cloudflare profile, scoped 1Password references and an exact rollback target. Start from the post-comparison deployment receipt. Independently re-read traffic percentages, engine versions, package, schema, verifier, browser asset, private bindings, database roles and TLS settings before allocating either lane. The bounded 0002 feasibility handoff is sufficient for private staging under #147.

Tasks
- Read the approved account and database references, generated package and current versions. Confirm distinct database roles, exact CA, verify-full and disabled cache.
- Prepare and dry-run the exact private Worker configs. Compare asset, runtime, Wasm and schema digests, all runtime bindings, package sizes and platform startup.
- When authorized to activate, roll out one isolated lane at a time and prove login, immediate revoke and no neighbor impact. Record version/deployment IDs and independent ledger counts. Keep rollback reviewed and observe final state.

Acceptance criteria
- Two isolated private engines serve a reviewed common build/schema with verified bindings, 100% desired versions, explicit routes policy, and compatible rollback. Candidate size and startup meet 55 MiB and 750 ms.
- Pinned lifecycle smoke, migration head/count, privilege separation, isolation and cleanup all pass with a redacted run record.
- After any change or rollback, read the active deployment back and verify the retained browser sign-in, targeted first-read 401, live neighbor, expiry and sign-out. Record both database cleanup counts and the migration ledger.

Stop point
A dry run or submitted rollback is insufficient. Hold the lane until the serving versions, lifecycle and physical cleanup are observed, then release the reservation.
```
