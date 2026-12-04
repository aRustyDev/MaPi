# 0008 · Stage goal prompt

Review the [standalone stage plan](PLAN.md) and confirm the scope before pasting the block into a goal session.

```text
/goal Complete Kratos stage 0008 — Private operator reads.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0008-operator-reads/. Replay earlier evidence only when needed to verify this stage.

Scope
Read-only operator binding, list and point detail, sort/cursor semantics, zero-child identity, authorized scope, and hosted evidence.
Read-only reconciliation by default. Use a separately scoped private staging replay to refresh evidence after candidate changes.

Run status at the reviewed snapshot
Carry forward · Reuse the published operator evidence. Read-only binding reconciliation can run with local work. Reserve a window for any reseed or load-producing replay.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0003,0005,0006. 0003/0005 contracts and 0006 for hosted runs, independently scoped operator authority, role verification and two synthetic tenants. Match the operator version, reader grants, tenant/schema and projections to the published hosted receipt. Provide the actual private list operation to the management workload.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- List and detail return exactly the permitted identities and fields, with deterministic tied-timestamp order and continuation. Empty and absent outcomes are represented distinctly.
- Both private named bindings prove tenant and schema denial without exposing secrets or credential configuration.
- Distinguish private operator identity reads from browser session listing. Record both lane bindings, expected field set and deterministic page order. For changed pins, identify affected projections and rerun the affected cases.

Failure criterion
Broad route exposure, unstable cursor, unexpected fields, cross-tenant visibility, use of a credential-reading runtime profile or uncertain cleanup blocks even a read-only pass.

Stop point
Transfer the operator contract to 0010/0011. Management overlap and throughput remain separate acceptance observations.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```
