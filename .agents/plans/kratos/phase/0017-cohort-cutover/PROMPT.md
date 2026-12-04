# 0017 · Stage goal prompt

Review the [standalone stage plan](PLAN.md) and confirm the scope before pasting the block into a goal session.

```text
/goal Complete Kratos stage 0017 — One-writer cohort migration and reversal.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0017-cohort-cutover/. Replay earlier evidence only when needed to verify this stage.

Scope
Versioned allowlist, mapping/receipt idempotency, schema and compatible hash policy, conflict quarantine, write fence, final delta, token/session epoch invalidation, and reversal.
Production-like rehearsal only. Live authority movement and production reopening require separate authorization.

Run status at the reviewed snapshot
Blocked · Wait for the recovery receipt. Use an isolated rehearsal cohort, ledger and writer fence before any reversal exercise.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0016. 0016 recovery proof, approved synthetic cohort and mapping scope, reviewed credential continuity or re-enrollment policy, exact old/new candidate and rollback controls. Capture source/destination owner and schema, import manifest and quarantined conflicts, a durable final-delta watermark, both session epochs and a tested path for reversing one acknowledged destination change.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- Two non-overlapping writer periods, one audited transition, exact imported ownership and conflict quarantine. Old sessions stay invalid after either direction of transition.
- Reversal preserves all acknowledged scoped changes or fails closed with the cohort fenced. Credential continuity is supported by measured verification or approved re-enrollment.
- An independent observer verifies one writable authority at every transition, including reversal. Reconcile verified addresses and the acknowledged post-switch mutation. Old sessions in both directions stay denied.

Failure criterion
Simultaneous writers, dropped receipts, plaintext exposure, unreviewed hashes, stale active sessions or widening the eligible cohort prevents movement.

Stop point
A conflict can remain quarantined. If writer exclusivity or acknowledgment reconciliation is uncertain, leave the cohort fenced and stop before reopening either side.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```
