# 0011.01 · Verify inputs and scope

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0011 · Verify inputs and scope.
Use .agents/plans/kratos/phase/0011-sustained-capacity/PLAN.md and the current authoritative evidence.

Scope
Read and reconcile only
Current run boundary · Blocked · Hold hosted execution for 0010. Run alone on both pilot lanes, including their verifier, operator and telemetry. No browser smoke, cleanup, deployment or fault exercise may share this measurement window.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0006,0008,0010. 0006 reviewed pins, 0008 private operator traffic, 0010 readiness, proven guarded seed/delete path, a 30-minute test window and complete outcome instrumentation. Match the exact candidate from a passing 0010, including assurance policy, read path and verifier. Confirm a 10,000-owned-identity inventory for each project, independent sentinels and cleanup, both with/without-management modes, and source coverage sufficient to assess resource failures.

Tasks
- Read the stage plan and summarize the prerequisites and existing evidence for its first execution task. Leave execution to Goal 02.
- Record primary sources, exact pins and authorization state. Identify any stale or missing upstream deliverable before mutation.

Acceptance criteria
- Required inputs and candidate identity are recorded for stage 0011.
- Every missing input has an owner or decision reference, and the proposed scope matches the stage plan.

Stop point
Stop after the read-only readiness report. Hand off only the eligible slice. Name the missing input for any blocked action.
```
