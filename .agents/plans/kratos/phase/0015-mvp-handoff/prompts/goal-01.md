# 0015.01 · Verify inputs and scope

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0015 · Verify inputs and scope.
Use .agents/plans/kratos/phase/0015-mvp-handoff/PLAN.md and the current authoritative evidence.

Scope
Read and reconcile only
Current run boundary · Blocked · Maintain a read-only evidence ledger in parallel if useful. Hold pilot sign-off until every required hosted gate has compatible receipts.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0006,0007,0008,0009,0011,0012 · 0013/0014 for invitation and any project with qualified reset, subject to a recorded scope decision. Reviewed handoff receipts from all required prerequisites, explicit #147 decision for each conditional journey, current GitHub issue/milestone state, and an independent reviewer. Identify the actual target cohort and whether its launch includes invitation and qualified reset. Pin one manifest for Workers, schema, browser, authority policy, verifier and topology. Record each evidence window and any replay decision.

Tasks
- Read the stage plan and summarize the prerequisites and existing evidence for its first execution task. Leave execution to Goal 02.
- Record primary sources, exact pins and authorization state. Identify any stale or missing upstream deliverable before mutation.

Acceptance criteria
- Required inputs and candidate identity are recorded for stage 0015.
- Every missing input has an owner or decision reference, and the proposed scope matches the stage plan.

Stop point
Stop after the read-only readiness report. Hand off only the eligible slice. Name the missing input for any blocked action.
```
