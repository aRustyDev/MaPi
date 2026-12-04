# 0006 · Stage goal prompt

Review the [standalone stage plan](PLAN.md) and confirm the scope before pasting the block into a goal session.

```text
/goal Complete Kratos stage 0006 — Private staging and common candidate.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0006-private-staging/. Replay earlier evidence only when needed to verify this stage.

Scope
The approved Woven Neon project, dedicated synthetic databases, staging topology, migration and credential roles, stock verifier continuity, deployment pins, rollback and readback.
Read-only reconciliation by default. Use a separately scoped private staging replay to refresh evidence after candidate changes.

Run status at the reviewed snapshot
Carry forward · Read-only version and binding reconciliation can run next to all local work. Reserve primary and secondary before any hosted rollout, smoke or rollback.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0002,0003. 0002 artifact, 0003 ownership rules, recorded #147 staging approval, an authorized Woven Cloudflare profile, scoped 1Password references and an exact rollback target. Start from the post-comparison deployment receipt. Independently re-read traffic percentages, engine versions, package, schema, verifier, browser asset, private bindings, database roles and TLS settings before allocating either lane. The bounded 0002 feasibility handoff is sufficient for private staging under #147.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- Two isolated private engines serve a reviewed common build/schema with verified bindings, 100% desired versions, explicit routes policy, and compatible rollback. Candidate size and startup meet 55 MiB and 750 ms.
- Pinned lifecycle smoke, migration head/count, privilege separation, isolation and cleanup all pass with a redacted run record.
- After any change or rollback, read the active deployment back and verify the retained browser sign-in, targeted first-read 401, live neighbor, expiry and sign-out. Record both database cleanup counts and the migration ledger.

Failure criterion
Wrong account/database, TLS downgrade, caching on security lookups, unsupported migrations, pin drift, unsafe route, credential discontinuity or failing smoke keeps the change out of service.

Stop point
A dry run or submitted rollback is insufficient. Hold the lane until the serving versions, lifecycle and physical cleanup are observed, then release the reservation.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```
