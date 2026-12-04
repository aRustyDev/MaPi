# 0017.01 · Verify inputs and scope

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0017 · Verify inputs and scope.
Use .agents/plans/kratos/phase/0017-cohort-cutover/PLAN.md and the current authoritative evidence.

Scope
Read and reconcile only
Current run boundary · Blocked · Wait for the recovery receipt. Use an isolated rehearsal cohort, ledger and writer fence before any reversal exercise.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0016. 0016 recovery proof, approved synthetic cohort and mapping scope, reviewed credential continuity or re-enrollment policy, exact old/new candidate and rollback controls. Capture source/destination owner and schema, import manifest and quarantined conflicts, a durable final-delta watermark, both session epochs and a tested path for reversing one acknowledged destination change.

Tasks
- Read the stage plan and summarize the prerequisites and existing evidence for its first execution task. Leave execution to Goal 02.
- Record primary sources, exact pins and authorization state. Identify any stale or missing upstream deliverable before mutation.

Acceptance criteria
- Required inputs and candidate identity are recorded for stage 0017.
- Every missing input has an owner or decision reference, and the proposed scope matches the stage plan.

Stop point
Stop after the read-only readiness report. Hand off only the eligible slice. Name the missing input for any blocked action.
```
