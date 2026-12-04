# 0008 · Private operator reads · Standalone stage plan

**Milestone** MVP · **Work item** W-008 · **Snapshot** Hosted private operator reads accepted (#223 closed) · [#223](https://github.com/aRustyDev/MaPi/issues/223) · [#228](https://github.com/aRustyDev/MaPi/issues/228)

## Run status and parallel work

**Carry forward.** Reuse the published operator evidence. Read-only binding reconciliation can run with local work. Reserve a window for any reseed or load-producing replay.

## Goal

Qualify private operator identity list and detail behavior with exact tenant projection, stable pagination and no credential exposure.

## Scope

Read-only operator binding, list and point detail, sort/cursor semantics, zero-child identity, authorized scope, and hosted evidence. Read-only reconciliation by default. Use a separately scoped private staging replay to refresh evidence after candidate changes.

## Non-goals

Public Admin, writes, unrestricted filter/detail expansion, command console behavior and routine production access are excluded.

## Prerequisites

- Stage inputs · [0003](../0003-identity-ownership/PLAN.md), [0005](../0005-live-session-contract/PLAN.md), [0006](../0006-private-staging/PLAN.md).
- 0003/0005 contracts and 0006 for hosted runs, independently scoped operator authority, role verification and two synthetic tenants. Match the operator version, reader grants, tenant/schema and projections to the published hosted receipt. Provide the actual private list operation to the management workload.
- Verify scope, evidence freshness and resource authority before execution. Record any superseded deployment and the identity of the exact selected candidate.

## Context

W-008 has hosted evidence and #223 completion on the reported pins. Reuse that proof only after checking the current operator bindings, projections and schema.

## Example

Two rows tied on timestamp page in stable order and a known identity without credential or session children remains visible.

## Steps and tasks

1. Check the private operator auth context, enabled binding, dedicated reader roles and permitted projection fields.
2. Seed exact identities with tied timestamps, a zero-child row and foreign or wrong-schema rows. Compare ordered pages, cursor continuation, exact detail and absent results.
3. Reject foreign scope, foreign or malformed cursor, unapproved expansions and credentials access. Confirm direct readback and zero synthetic rows after cleanup.
4. Record outcome and evidence under the owning issue or report. Check the stop point with an independent reviewer.

## Acceptance criteria

- [ ] List and detail return exactly the permitted identities and fields, with deterministic tied-timestamp order and continuation. Empty and absent outcomes are represented distinctly.
- [ ] Both private named bindings prove tenant and schema denial without exposing secrets or credential configuration.
- [ ] Distinguish private operator identity reads from browser session listing. Record both lane bindings, expected field set and deterministic page order. For changed pins, identify affected projections and rerun the affected cases.

## Failure criteria

Broad route exposure, unstable cursor, unexpected fields, cross-tenant visibility, use of a credential-reading runtime profile or uncertain cleanup blocks even a read-only pass. Record the observed failure, exact affected pin, rollback or cleanup outcome, and evidence needed to resume.

## Handoff and stop point

**Deliverable** Scope/projection evidence for the actual Console and the management workload branch of 0010/0011.

Transfer the operator contract to 0010/0011. Management overlap and throughput remain separate acceptance observations.

## Agent prompt

Copy this prompt into an explicitly started implementation or goal session.

```text
/goal Complete Kratos stage 0008 — Private operator reads.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0008-operator-reads/. Replay earlier evidence only when needed to verify this stage.

Scope
Read-only operator binding, list and point detail, sort/cursor semantics, zero-child identity, authorized scope, and hosted evidence.
Read-only reconciliation by default. Use a separately scoped private staging replay to refresh evidence after candidate changes.

Run status at the reviewed snapshot
Carry forward · Reuse the published operator evidence. Read-only binding reconciliation can run with local work. Reserve a window for any reseed or load-producing replay.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0003,0005,0006. 0003/0005 contracts and 0006 for hosted runs, independently scoped operator authority, role verification and two synthetic tenants. Match the operator version, reader grants, tenant/schema and projections to the published hosted receipt. Provide the actual private list operation to the management workload.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- List and detail return exactly the permitted identities and fields, with deterministic tied-timestamp order and continuation. Empty and absent outcomes are represented distinctly.
- Both private named bindings prove tenant and schema denial without exposing secrets or credential configuration.
- Distinguish private operator identity reads from browser session listing. Record both lane bindings, expected field set and deterministic page order. For changed pins, identify affected projections and rerun the affected cases.

Failure criterion
Broad route exposure, unstable cursor, unexpected fields, cross-tenant visibility, use of a credential-reading runtime profile or uncertain cleanup blocks even a read-only pass.

Stop point
Transfer the operator contract to 0010/0011. Management overlap and throughput remain separate acceptance observations.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```

## References

- [Private operator read evidence](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-operator-reads.md#hosted-evidence)
- [Canonical Kratos source specification](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/source-spec.md)
- [Cross-workstream gates](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/docs/workstream-dependencies.md)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
