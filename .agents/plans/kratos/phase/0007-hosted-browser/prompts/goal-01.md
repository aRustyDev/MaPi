# 0007.01 · Verify inputs and scope

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0007 · Verify inputs and scope.
Use .agents/plans/kratos/phase/0007-hosted-browser/PLAN.md and the current authoritative evidence.

Scope
Read and reconcile only
Current run boundary · Ready to prepare · Prepare missing browser cases in an isolated browser fixture alongside 0009 and 0010. Hosted evidence needs one reserved two-origin window on the selected build.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0004,0005,0006. 0004/0005 contracts, 0006 pins, #147 project-specific matrix and a measured asset hash. Record whether 0009 and 0014 evidence applies to final #143 closure. Use the hosted journey table as the checklist. Pin both origins, component bytes, browser/scope/ingress and engine versions, and independent session readback. Identify how the unavailable check is isolated from healthy staging.

Tasks
- Read the stage plan and summarize the prerequisites and existing evidence for its first execution task. Leave execution to Goal 02.
- Record primary sources, exact pins and authorization state. Identify any stale or missing upstream deliverable before mutation.

Acceptance criteria
- Required inputs and candidate identity are recorded for stage 0007.
- Every missing input has an owner or decision reference, and the proposed scope matches the stage plan.

Stop point
Stop after the read-only readiness report. Hand off only the eligible slice. Name the missing input for any blocked action.
```
