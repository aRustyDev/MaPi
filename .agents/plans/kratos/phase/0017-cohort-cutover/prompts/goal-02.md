# 0017.02 · Implement or verify the stage

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0017 · Implement or verify the stage.
Use .agents/plans/kratos/phase/0017-cohort-cutover/PLAN.md and the current authoritative evidence.

Scope
Versioned allowlist, mapping/receipt idempotency, schema and compatible hash policy, conflict quarantine, write fence, final delta, token/session epoch invalidation, and reversal.
Current run boundary · Blocked · Wait for the recovery receipt. Use an isolated rehearsal cohort, ledger and writer fence before any reversal exercise.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0016. 0016 recovery proof, approved synthetic cohort and mapping scope, reviewed credential continuity or re-enrollment policy, exact old/new candidate and rollback controls. Capture source/destination owner and schema, import manifest and quarantined conflicts, a durable final-delta watermark, both session epochs and a tested path for reversing one acknowledged destination change.

Tasks
- Dry-run the versioned allowlist and compare mappings, schema and verified address state. Quarantine conflicts and exercise matching and changed-digest retries.
- Freeze writes, import the verified final delta, reconcile receipts, advance or close the prior session generation, and admit only the reviewed synthetic cohort under one writer.
- Commit a post-switch identity mutation, then reverse. Reconcile acknowledged writes and denies before restarting the old owner, or keep the cohort fenced.

Acceptance criteria
- Two non-overlapping writer periods, one audited transition, exact imported ownership and conflict quarantine. Old sessions stay invalid after either direction of transition.
- Reversal preserves all acknowledged scoped changes or fails closed with the cohort fenced. Credential continuity is supported by measured verification or approved re-enrollment.
- An independent observer verifies one writable authority at every transition, including reversal. Reconcile verified addresses and the acknowledged post-switch mutation. Old sessions in both directions stay denied.

Stop point
A conflict can remain quarantined. If writer exclusivity or acknowledgment reconciliation is uncertain, leave the cohort fenced and stop before reopening either side.
```
