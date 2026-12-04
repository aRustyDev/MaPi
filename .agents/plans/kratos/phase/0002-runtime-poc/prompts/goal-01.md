# 0002.01 · Verify inputs and scope

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0002 · Verify inputs and scope.
Use .agents/plans/kratos/phase/0002-runtime-poc/PLAN.md and the current authoritative evidence.

Scope
Read and reconcile only
Current run boundary · Ready locally · Run outstanding W-002 probes in a disposable PostgreSQL/DO fixture alongside 0007, 0009 and 0010 development. Allocate separate ports and load windows for resource measurements.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0001. 0001 oracle and fixture, pinned upstream source and build tools, disposable PostgreSQL and DO fixtures. Hosted PoC replay requires scoped staging authorization and cleanup. Use the packed two-backend build and an interruptible workerd fixture. Read the later PostgreSQL cancellation section before assigning work. Define how to measure whole-isolate peak and verifier concurrency.

Tasks
- Read the stage plan and summarize the prerequisites and existing evidence for its first execution task. Leave execution to Goal 02.
- Record primary sources, exact pins and authorization state. Identify any stale or missing upstream deliverable before mutation.

Acceptance criteria
- Required inputs and candidate identity are recorded for stage 0002.
- Every missing input has an owner or decision reference, and the proposed scope matches the stage plan.

Stop point
Stop after the read-only readiness report. Hand off only the eligible slice. Name the missing input for any blocked action.
```
