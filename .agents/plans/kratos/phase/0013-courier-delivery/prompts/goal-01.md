# 0013.01 · Verify inputs and scope

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0013 · Verify inputs and scope.
Use .agents/plans/kratos/phase/0013-courier-delivery/PLAN.md and the current authoritative evidence.

Scope
Read and reconcile only
Current run boundary · Ready locally · Develop fenced completion, provider ambiguity and dead-letter tests with a synthetic local sender in parallel with 0007, 0009 and 0010. Real sending needs a named authorized sender and recipient policy.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0003,0004 · 0006 for hosted sender. 0003/0004 contracts. For sending, a recorded approved test sender, permitted synthetic destinations, role boundary, suspension gate and authorized staging scope. Use a disposable network and fixture where the stock courier cannot independently dispatch the same job. For external sending verify the selected project, sender, recipient, provider retry/dedup contract and authority first.

Tasks
- Read the stage plan and summarize the prerequisites and existing evidence for its first execution task. Leave execution to Goal 02.
- Record primary sources, exact pins and authorization state. Identify any stale or missing upstream deliverable before mutation.

Acceptance criteria
- Required inputs and candidate identity are recorded for stage 0013.
- Every missing input has an owner or decision reference, and the proposed scope matches the stage plan.

Stop point
Stop after the read-only readiness report. Hand off only the eligible slice. Name the missing input for any blocked action.
```
