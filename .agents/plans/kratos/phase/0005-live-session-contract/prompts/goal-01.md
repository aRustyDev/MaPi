# 0005.01 · Verify inputs and scope

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0005 · Verify inputs and scope.
Use .agents/plans/kratos/phase/0005-live-session-contract/PLAN.md and the current authoritative evidence.

Scope
Read and reconcile only
Current run boundary · Carry forward · Carry the stock WhoAmI and scope-fence baseline forward. Candidate-specific reader parity belongs in the 0010 repair fixture.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0003,0004. 0003 owner and generation rules, 0004 browser flow, two local scope fixtures and controls for invalid and unavailable authority. Pin the authority and release policy, trusted owner/generation, expiry clock and independent stock Admin observer.

Tasks
- Read the stage plan and summarize the prerequisites and existing evidence for its first execution task. Leave execution to Goal 02.
- Record primary sources, exact pins and authorization state. Identify any stale or missing upstream deliverable before mutation.

Acceptance criteria
- Required inputs and candidate identity are recorded for stage 0005.
- Every missing input has an owner or decision reference, and the proposed scope matches the stage plan.

Stop point
Stop after the read-only readiness report. Hand off only the eligible slice. Name the missing input for any blocked action.
```
