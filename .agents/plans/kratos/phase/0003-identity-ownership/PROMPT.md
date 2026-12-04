# 0003 · Stage goal prompt

Review the [standalone stage plan](PLAN.md) and confirm the scope before pasting the block into a goal session.

```text
/goal Complete Kratos stage 0003 — Identity ownership and schema.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0003-identity-ownership/. Replay earlier evidence only when needed to verify this stage.

Scope
Scoped owner resolution, versioned schema validation, idempotent mutation and receipt rollback using isolated PostgreSQL fixtures.
Local and disposable fixtures. Use published hosted evidence at its original scope. Confirm explicit action authority for any hosted replay.

Run status at the reviewed snapshot
Carry forward · Reuse the local ownership receipts. Replay affected owner, schema or identifier lookup rules in a separate database when they change.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0001,0002. The 0001 reference contract, 0002 transaction semantics and two isolated project or organization fixtures with a stable ownership fixture. Record the stock and owner-map revisions, schema digest and network assignments. Include both sibling projects and a different organization using the same synthetic identifier.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- Each scope returns its expected identity and no cross-owner result. Invalid schema or changed digest creates no extra identity or mapping.
- Exact retry returns the original result and a single durable receipt. A receipt failure rolls back the owned write or exposes a verified equivalent reconciliation boundary.
- The fixture proves intentional sibling ownership and cross-organization isolation independently. Document the tested normalization profile and track the existing Unicode parity gap in #392.

Failure criterion
Ambiguous identity ownership, leakage across organization or network, or acknowledging a mutation without durable ownership and receipt semantics blocks the stage.

Stop point
Publish the exact supported identity profile. A changed lookup needs a stock comparison before its results can be used for release.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```
