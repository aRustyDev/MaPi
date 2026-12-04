# 0016.01 · Verify inputs and scope

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0016 · Verify inputs and scope.
Use .agents/plans/kratos/phase/0016-recovery-failover/PLAN.md and the current authoritative evidence.

Scope
Read and reconcile only
Current run boundary · Blocked · Defer the rehearsal until 0011 and 0012 establish W-009. Once qualified, it may use an independent recovery environment alongside 0015 dossier review. The production decision stays separate.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0011,0012 (W-009). Exact qualified candidate, declared provider loss model and verified WAL/replica behavior, reviewer, private failover authorization and independent redacted receipts. Confirm the selected provider tier actually supports the declared loss model and backup/WAL lineage. Define acknowledgment and independently durable receipts, an isolated writer fence, a clock origin and the 60-minute objective.

Tasks
- Read the stage plan and summarize the prerequisites and existing evidence for its first execution task. Leave execution to Goal 02.
- Record primary sources, exact pins and authorization state. Identify any stale or missing upstream deliverable before mutation.

Acceptance criteria
- Required inputs and candidate identity are recorded for stage 0016.
- Every missing input has an owner or decision reference, and the proposed scope matches the stage plan.

Stop point
Stop after the read-only readiness report. Hand off only the eligible slice. Name the missing input for any blocked action.
```
