# 0017.03 · Review evidence and disposition

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0017 · Review evidence and disposition.
Use .agents/plans/kratos/phase/0017-cohort-cutover/PLAN.md and the current authoritative evidence.

Scope
Independently audit the exact reviewed revision or reported environment and the stage deliverable.
Current run boundary · Blocked · Wait for the recovery receipt. Use an isolated rehearsal cohort, ledger and writer fence before any reversal exercise.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0016. Read Goal 02 evidence, current issue state and the stop point. Redacted cohort manifest, rehearsed reversal record, single-writer timing and handoff constraints for 0018.

Tasks
- Check each acceptance criterion against exact evidence and review cleanup or rollback.
- Apply the stage failure boundary. Simultaneous writers, dropped receipts, plaintext exposure, unreviewed hashes, stale active sessions or widening the eligible cohort prevents movement.

Acceptance criteria
- Two non-overlapping writer periods, one audited transition, exact imported ownership and conflict quarantine. Old sessions stay invalid after either direction of transition.
- Reversal preserves all acknowledged scoped changes or fails closed with the cohort fenced. Credential continuity is supported by measured verification or approved re-enrollment.
- An independent observer verifies one writable authority at every transition, including reversal. Reconcile verified addresses and the acknowledged post-switch mutation. Old sessions in both directions stay denied.
- The proof states candidate identity, cleanup and remaining dependencies. Give approve, request changes or incomplete-evidence disposition.

Stop point
Stop after the exact-head verdict and handoff. Leave unproved criteria and dependent gates open.
```
