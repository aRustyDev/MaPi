# 0012.01 · Verify inputs and scope

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0012 · Verify inputs and scope.
Use .agents/plans/kratos/phase/0012-origin-outage/PLAN.md and the current authoritative evidence.

Scope
Read and reconcile only
Current run boundary · Ready to prepare · Check the disposable topology, adapters and teardown locally while 0010 proceeds. A hosted fault window requires its own approved database, tunnel, Hyperdrive, Worker and healthy control. Serialize with 0011 if any measured dependency or observer is shared.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0006 for design · 0010 matching candidate for combined #227 acceptance. Prepare without waiting for full load. For hosted execution verify authorization for disposable resources and credential handoff, a dedicated resolver and tunnel, VPC CA/hostname and cache-disabled Hyperdrive, an unchanged neighbor and independent before/during/after observers. Pin the container identity, engine input hashes and expected session count before inducing the fault.

Tasks
- Read the stage plan and summarize the prerequisites and existing evidence for its first execution task. Leave execution to Goal 02.
- Record primary sources, exact pins and authorization state. Identify any stale or missing upstream deliverable before mutation.

Acceptance criteria
- Required inputs and candidate identity are recorded for stage 0012.
- Every missing input has an owner or decision reference, and the proposed scope matches the stage plan.

Stop point
Stop after the read-only readiness report. Hand off only the eligible slice. Name the missing input for any blocked action.
```
