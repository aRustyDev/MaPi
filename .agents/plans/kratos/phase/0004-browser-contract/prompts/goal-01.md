# 0004.01 · Verify inputs and scope

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0004 · Verify inputs and scope.
Use .agents/plans/kratos/phase/0004-browser-contract/PLAN.md and the current authoritative evidence.

Scope
Read and reconcile only
Current run boundary · Carry forward · Reuse the local route matrix. A changed component, Origin rule or browser adapter can be replayed independently of hosted stages.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0001,0003. 0001 version ledger, 0003 owner contract, the verified @zitadel/components 0.7.0 standalone asset and independent local project fixtures. Record the retained component bytes and hash, two trusted origins, and separate cookie jars. Keep a stock control and capture both ends of an interrupted submit.

Tasks
- Read the stage plan and summarize the prerequisites and existing evidence for its first execution task. Leave execution to Goal 02.
- Record primary sources, exact pins and authorization state. Identify any stale or missing upstream deliverable before mutation.

Acceptance criteria
- Required inputs and candidate identity are recorded for stage 0004.
- Every missing input has an owner or decision reference, and the proposed scope matches the stage plan.

Stop point
Stop after the read-only readiness report. Hand off only the eligible slice. Name the missing input for any blocked action.
```
