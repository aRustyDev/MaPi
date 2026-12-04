# 0008.01 · Verify inputs and scope

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0008 · Verify inputs and scope.
Use .agents/plans/kratos/phase/0008-operator-reads/PLAN.md and the current authoritative evidence.

Scope
Read and reconcile only
Current run boundary · Carry forward · Reuse the published operator evidence. Read-only binding reconciliation can run with local work. Reserve a window for any reseed or load-producing replay.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0003,0005,0006. 0003/0005 contracts and 0006 for hosted runs, independently scoped operator authority, role verification and two synthetic tenants. Match the operator version, reader grants, tenant/schema and projections to the published hosted receipt. Provide the actual private list operation to the management workload.

Tasks
- Read the stage plan and summarize the prerequisites and existing evidence for its first execution task. Leave execution to Goal 02.
- Record primary sources, exact pins and authorization state. Identify any stale or missing upstream deliverable before mutation.

Acceptance criteria
- Required inputs and candidate identity are recorded for stage 0008.
- Every missing input has an owner or decision reference, and the proposed scope matches the stage plan.

Stop point
Stop after the read-only readiness report. Hand off only the eligible slice. Name the missing input for any blocked action.
```
