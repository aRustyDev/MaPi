# 0018.01 · Verify inputs and scope

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0018 · Verify inputs and scope.
Use .agents/plans/kratos/phase/0018-production-handoff/PLAN.md and the current authoritative evidence.

Scope
Read and reconcile only
Current run boundary · Blocked · Defer signed release handoff until 0015–0017 complete. Evidence indexing can proceed read-only without consuming a staging lane.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0015,0016,0017. 0015 pilot dossier, 0016 and 0017 signed rehearsal receipts, exact release pins and the release-matrix and cross-store recovery consumers. Require the exact accepted cohort, signed pilot and rehearsal receipts, release-consumer acknowledgment path, port/security owner and supported source/toolchain/patch profile.

Tasks
- Read the stage plan and summarize the prerequisites and existing evidence for its first execution task. Leave execution to Goal 02.
- Record primary sources, exact pins and authorization state. Identify any stale or missing upstream deliverable before mutation.

Acceptance criteria
- Required inputs and candidate identity are recorded for stage 0018.
- Every missing input has an owner or decision reference, and the proposed scope matches the stage plan.

Stop point
Stop after the read-only readiness report. Hand off only the eligible slice. Name the missing input for any blocked action.
```
