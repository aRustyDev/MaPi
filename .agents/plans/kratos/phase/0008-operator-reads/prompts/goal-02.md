# 0008.02 · Implement or verify the stage

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0008 · Implement or verify the stage.
Use .agents/plans/kratos/phase/0008-operator-reads/PLAN.md and the current authoritative evidence.

Scope
Read-only operator binding, list and point detail, sort/cursor semantics, zero-child identity, authorized scope, and hosted evidence.
Current run boundary · Carry forward · Reuse the published operator evidence. Read-only binding reconciliation can run with local work. Reserve a window for any reseed or load-producing replay.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0003,0005,0006. 0003/0005 contracts and 0006 for hosted runs, independently scoped operator authority, role verification and two synthetic tenants. Match the operator version, reader grants, tenant/schema and projections to the published hosted receipt. Provide the actual private list operation to the management workload.

Tasks
- Check the private operator auth context, enabled binding, dedicated reader roles and permitted projection fields.
- Seed exact identities with tied timestamps, a zero-child row and foreign or wrong-schema rows. Compare ordered pages, cursor continuation, exact detail and absent results.
- Reject foreign scope, foreign or malformed cursor, unapproved expansions and credentials access. Confirm direct readback and zero synthetic rows after cleanup.

Acceptance criteria
- List and detail return exactly the permitted identities and fields, with deterministic tied-timestamp order and continuation. Empty and absent outcomes are represented distinctly.
- Both private named bindings prove tenant and schema denial without exposing secrets or credential configuration.
- Distinguish private operator identity reads from browser session listing. Record both lane bindings, expected field set and deterministic page order. For changed pins, identify affected projections and rerun the affected cases.

Stop point
Transfer the operator contract to 0010/0011. Management overlap and throughput remain separate acceptance observations.
```
