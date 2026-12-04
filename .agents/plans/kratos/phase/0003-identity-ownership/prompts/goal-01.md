# 0003.01 · Verify inputs and scope

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0003 · Verify inputs and scope.
Use .agents/plans/kratos/phase/0003-identity-ownership/PLAN.md and the current authoritative evidence.

Scope
Read and reconcile only
Current run boundary · Carry forward · Reuse the local ownership receipts. Replay affected owner, schema or identifier lookup rules in a separate database when they change.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0001,0002. The 0001 reference contract, 0002 transaction semantics and two isolated project or organization fixtures with a stable ownership fixture. Record the stock and owner-map revisions, schema digest and network assignments. Include both sibling projects and a different organization using the same synthetic identifier.

Tasks
- Read the stage plan and summarize the prerequisites and existing evidence for its first execution task. Leave execution to Goal 02.
- Record primary sources, exact pins and authorization state. Identify any stale or missing upstream deliverable before mutation.

Acceptance criteria
- Required inputs and candidate identity are recorded for stage 0003.
- Every missing input has an owner or decision reference, and the proposed scope matches the stage plan.

Stop point
Stop after the read-only readiness report. Hand off only the eligible slice. Name the missing input for any blocked action.
```
