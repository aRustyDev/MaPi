# 0003.02 · Implement or verify the stage

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0003 · Implement or verify the stage.
Use .agents/plans/kratos/phase/0003-identity-ownership/PLAN.md and the current authoritative evidence.

Scope
Scoped owner resolution, versioned schema validation, idempotent mutation and receipt rollback using isolated PostgreSQL fixtures.
Current run boundary · Carry forward · Reuse the local ownership receipts. Replay affected owner, schema or identifier lookup rules in a separate database when they change.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0001,0002. The 0001 reference contract, 0002 transaction semantics and two isolated project or organization fixtures with a stable ownership fixture. Record the stock and owner-map revisions, schema digest and network assignments. Include both sibling projects and a different organization using the same synthetic identifier.

Tasks
- Define uniqueness and the allowed sibling-project relationship. Test matching external identifiers across two separately owned scopes and shared ownership where policy permits it.
- Bind exact project, organization, network, database, schema and generation before lookup or write. Exercise invalid traits, stale generation, wrong schema and missing mapping.
- Simulate a lost successful response, replay the exact mutation key with equal and changed body, and interrupt receipt persistence to check rollback.

Acceptance criteria
- Each scope returns its expected identity and no cross-owner result. Invalid schema or changed digest creates no extra identity or mapping.
- Exact retry returns the original result and a single durable receipt. A receipt failure rolls back the owned write or exposes a verified equivalent reconciliation boundary.
- The fixture proves intentional sibling ownership and cross-organization isolation independently. Document the tested normalization profile and track the existing Unicode parity gap in #392.

Stop point
Publish the exact supported identity profile. A changed lookup needs a stock comparison before its results can be used for release.
```
