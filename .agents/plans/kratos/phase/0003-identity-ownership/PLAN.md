# 0003 · Identity ownership and schema · Standalone stage plan

**Milestone** Prototype · **Work item** W-003 · **Snapshot** Scoped ownership contract accepted locally (#214 closed) · [#214](https://github.com/aRustyDev/MaPi/issues/214) · [#129](https://github.com/aRustyDev/MaPi/issues/129)

## Run status and parallel work

**Carry forward.** Reuse the local ownership receipts. Replay affected owner, schema or identifier lookup rules in a separate database when they change.

## Goal

Prove that project, organization, database, network, schema and generation select one authoritative identity scope and one mutation receipt.

## Scope

Scoped owner resolution, versioned schema validation, idempotent mutation and receipt rollback using isolated PostgreSQL fixtures. Local and disposable fixtures. Use published hosted evidence at its original scope. Confirm explicit action authority for any hosted replay.

## Non-goals

Admin Console rollout, hosted read projection, legacy identity import and production migration are excluded.

## Prerequisites

- Stage inputs · [0001](../0001-stock-contract/PLAN.md), [0002](../0002-runtime-poc/PLAN.md).
- The 0001 reference contract, 0002 transaction semantics and two isolated project or organization fixtures with a stable ownership fixture. Record the stock and owner-map revisions, schema digest and network assignments. Include both sibling projects and a different organization using the same synthetic identifier.
- Verify scope, evidence freshness and resource authority before execution. Record any superseded deployment and the identity of the exact selected candidate.

## Context

Kratos owns identity and credential storage. MaPi owns scoped routing and its policy mapping. An email or client-provided ID alone confers no authority.

## Example

The same external identifier can correspond to different stock UUIDs under separate organizations. Replay under a different owner has an independent result.

## Steps and tasks

1. Define uniqueness and the allowed sibling-project relationship. Test matching external identifiers across two separately owned scopes and shared ownership where policy permits it.
2. Bind exact project, organization, network, database, schema and generation before lookup or write. Exercise invalid traits, stale generation, wrong schema and missing mapping.
3. Simulate a lost successful response, replay the exact mutation key with equal and changed body, and interrupt receipt persistence to check rollback.
4. Record outcome and evidence under the owning issue or report. Check the stop point with an independent reviewer.

## Acceptance criteria

- [ ] Each scope returns its expected identity and no cross-owner result. Invalid schema or changed digest creates no extra identity or mapping.
- [ ] Exact retry returns the original result and a single durable receipt. A receipt failure rolls back the owned write or exposes a verified equivalent reconciliation boundary.
- [ ] The fixture proves intentional sibling ownership and cross-organization isolation independently. Document the tested normalization profile and track the existing Unicode parity gap in #392.

## Failure criteria

Ambiguous identity ownership, leakage across organization or network, or acknowledging a mutation without durable ownership and receipt semantics blocks the stage. Record the observed failure, exact affected pin, rollback or cleanup outcome, and evidence needed to resume.

## Handoff and stop point

**Deliverable** A scoped identity contract, migration and receipt constraints, and fixtures for browser and operator stages.

Publish the exact supported identity profile. A changed lookup needs a stock comparison before its results can be used for release.

## Agent prompt

Copy this prompt into an explicitly started implementation or goal session.

```text
/goal Complete Kratos stage 0003 — Identity ownership and schema.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0003-identity-ownership/. Replay earlier evidence only when needed to verify this stage.

Scope
Scoped owner resolution, versioned schema validation, idempotent mutation and receipt rollback using isolated PostgreSQL fixtures.
Local and disposable fixtures. Use published hosted evidence at its original scope. Confirm explicit action authority for any hosted replay.

Run status at the reviewed snapshot
Carry forward · Reuse the local ownership receipts. Replay affected owner, schema or identifier lookup rules in a separate database when they change.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0001,0002. The 0001 reference contract, 0002 transaction semantics and two isolated project or organization fixtures with a stable ownership fixture. Record the stock and owner-map revisions, schema digest and network assignments. Include both sibling projects and a different organization using the same synthetic identifier.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- Each scope returns its expected identity and no cross-owner result. Invalid schema or changed digest creates no extra identity or mapping.
- Exact retry returns the original result and a single durable receipt. A receipt failure rolls back the owned write or exposes a verified equivalent reconciliation boundary.
- The fixture proves intentional sibling ownership and cross-organization isolation independently. Document the tested normalization profile and track the existing Unicode parity gap in #392.

Failure criterion
Ambiguous identity ownership, leakage across organization or network, or acknowledging a mutation without durable ownership and receipt semantics blocks the stage.

Stop point
Publish the exact supported identity profile. A changed lookup needs a stock comparison before its results can be used for release.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```

## References

- [Local Prototype evidence and requirements](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/milestone/01-prototype.md)
- [Native PostgreSQL identity ownership harness](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/workers/kratos/identity-postgres.md)
- [Canonical Kratos source specification](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/source-spec.md)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
