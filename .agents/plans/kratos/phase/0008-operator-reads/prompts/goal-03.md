# 0008.03 · Review evidence and disposition

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0008 · Review evidence and disposition.
Use .agents/plans/kratos/phase/0008-operator-reads/PLAN.md and the current authoritative evidence.

Scope
Independently audit the exact reviewed revision or reported environment and the stage deliverable.
Current run boundary · Carry forward · Reuse the published operator evidence. Read-only binding reconciliation can run with local work. Reserve a window for any reseed or load-producing replay.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0003,0005,0006. Read Goal 02 evidence, current issue state and the stop point. Scope/projection evidence for the actual Console and the management workload branch of 0010/0011.

Tasks
- Check each acceptance criterion against exact evidence and review cleanup or rollback.
- Apply the stage failure boundary. Broad route exposure, unstable cursor, unexpected fields, cross-tenant visibility, use of a credential-reading runtime profile or uncertain cleanup blocks even a read-only pass.

Acceptance criteria
- List and detail return exactly the permitted identities and fields, with deterministic tied-timestamp order and continuation. Empty and absent outcomes are represented distinctly.
- Both private named bindings prove tenant and schema denial without exposing secrets or credential configuration.
- Distinguish private operator identity reads from browser session listing. Record both lane bindings, expected field set and deterministic page order. For changed pins, identify affected projections and rerun the affected cases.
- The proof states candidate identity, cleanup and remaining dependencies. Give approve, request changes or incomplete-evidence disposition.

Stop point
Stop after the exact-head verdict and handoff. Leave unproved criteria and dependent gates open.
```
