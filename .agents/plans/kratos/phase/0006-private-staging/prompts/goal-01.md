# 0006.01 · Verify inputs and scope

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0006 · Verify inputs and scope.
Use .agents/plans/kratos/phase/0006-private-staging/PLAN.md and the current authoritative evidence.

Scope
Read and reconcile only
Current run boundary · Carry forward · Read-only version and binding reconciliation can run next to all local work. Reserve primary and secondary before any hosted rollout, smoke or rollback.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0002,0003. 0002 artifact, 0003 ownership rules, recorded #147 staging approval, an authorized Woven Cloudflare profile, scoped 1Password references and an exact rollback target. Start from the post-comparison deployment receipt. Independently re-read traffic percentages, engine versions, package, schema, verifier, browser asset, private bindings, database roles and TLS settings before allocating either lane. The bounded 0002 feasibility handoff is sufficient for private staging under #147.

Tasks
- Read the stage plan and summarize the prerequisites and existing evidence for its first execution task. Leave execution to Goal 02.
- Record primary sources, exact pins and authorization state. Identify any stale or missing upstream deliverable before mutation.

Acceptance criteria
- Required inputs and candidate identity are recorded for stage 0006.
- Every missing input has an owner or decision reference, and the proposed scope matches the stage plan.

Stop point
Stop after the read-only readiness report. Hand off only the eligible slice. Name the missing input for any blocked action.
```
