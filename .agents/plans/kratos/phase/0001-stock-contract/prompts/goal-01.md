# 0001.01 · Verify inputs and scope

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0001 · Verify inputs and scope.
Use .agents/plans/kratos/phase/0001-stock-contract/PLAN.md and the current authoritative evidence.

Scope
Read and reconcile only
Current run boundary · Carry forward · Read-only reference. Replay in a disposable stock fixture only if the release, flags or normalization changes.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · —. Checksum-verified stock binaries or images for both versions, the release pin ledger, using a disposable database and client/browser fixture. Use the same strategy flags, schema and identity shape on v1.3.1 and v26.2.0. Pin the v26.2.0 source used by downstream tests.

Tasks
- Read the stage plan and summarize the prerequisites and existing evidence for its first execution task. Leave execution to Goal 02.
- Record primary sources, exact pins and authorization state. Identify any stale or missing upstream deliverable before mutation.

Acceptance criteria
- Required inputs and candidate identity are recorded for stage 0001.
- Every missing input has an owner or decision reference, and the proposed scope matches the stage plan.

Stop point
Stop after the read-only readiness report. Hand off only the eligible slice. Name the missing input for any blocked action.
```
