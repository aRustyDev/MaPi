# 0006 · Private staging and common candidate · Standalone stage plan

**Milestone** MVP · **Work item** — · **Snapshot** Hosted common baseline restored. #138 closed. · [#138](https://github.com/aRustyDev/MaPi/issues/138) · [#147](https://github.com/aRustyDev/MaPi/issues/147) · [#49](https://github.com/aRustyDev/MaPi/issues/49)

## Run status and parallel work

**Carry forward.** Read-only version and binding reconciliation can run next to all local work. Reserve primary and secondary before any hosted rollout, smoke or rollback.

## Goal

Pin a common Kratos artifact and identity schema on two private Worker lanes with separate verified PostgreSQL and Hyperdrive bindings.

## Scope

The approved Woven Neon project, dedicated synthetic databases, staging topology, migration and credential roles, stock verifier continuity, deployment pins, rollback and readback. Read-only reconciliation by default. Use a separately scoped private staging replay to refresh evidence after candidate changes.

## Non-goals

Public routes, production authority, arbitrary profile selection, sweeping database changes and changing the existing stable engine secret are outside this stage.

## Prerequisites

- Stage inputs · [0002](../0002-runtime-poc/PLAN.md), [0003](../0003-identity-ownership/PLAN.md).
- 0002 artifact, 0003 ownership rules, recorded #147 staging approval, an authorized Woven Cloudflare profile, scoped 1Password references and an exact rollback target. Start from the post-comparison deployment receipt. Independently re-read traffic percentages, engine versions, package, schema, verifier, browser asset, private bindings, database roles and TLS settings before allocating either lane. The bounded 0002 feasibility handoff is sufficient for private staging under #147.
- Verify scope, evidence freshness and resource authority before execution. Record any superseded deployment and the identity of the exact selected candidate.

## Context

The common engines measured 41,817,731 bytes each, with 113/94 ms platform startup. After the failed streamed comparison, primary returned to e4ba7a70-58b0-4608-a187-b22c40438345 at 100% in deployment 2c95bf32-1371-4add-adb8-61cf8002bd78. Secondary retained ac8cffd4-a045-4a08-a06b-68b21eafd22b. These are published observations.

## Example

The 338-entry stock migration ledger through 20260114175904000000 is historical evidence. A different candidate needs actual ledger and artifact observations.

## Steps and tasks

1. Read the approved account and database references, generated package and current versions. Confirm distinct database roles, exact CA, verify-full and disabled cache.
2. Prepare and dry-run the exact private Worker configs. Compare asset, runtime, Wasm and schema digests, all runtime bindings, package sizes and platform startup.
3. When authorized to activate, roll out one isolated lane at a time and prove login, immediate revoke and no neighbor impact. Record version/deployment IDs and independent ledger counts. Keep rollback reviewed and observe final state.
4. Record outcome and evidence under the owning issue or report. Check the stop point with an independent reviewer.

## Acceptance criteria

- [ ] Two isolated private engines serve a reviewed common build/schema with verified bindings, 100% desired versions, explicit routes policy, and compatible rollback. Candidate size and startup meet 55 MiB and 750 ms.
- [ ] Pinned lifecycle smoke, migration head/count, privilege separation, isolation and cleanup all pass with a redacted run record.
- [ ] After any change or rollback, read the active deployment back and verify the retained browser sign-in, targeted first-read 401, live neighbor, expiry and sign-out. Record both database cleanup counts and the migration ledger.

## Failure criteria

Wrong account/database, TLS downgrade, caching on security lookups, unsupported migrations, pin drift, unsafe route, credential discontinuity or failing smoke keeps the change out of service. Record the observed failure, exact affected pin, rollback or cleanup outcome, and evidence needed to resume.

## Handoff and stop point

**Deliverable** Reviewed topology and pin manifest, rollback target, and exact staging proof for hosted browser, operator and capacity lanes.

A dry run or submitted rollback is insufficient. Hold the lane until the serving versions, lifecycle and physical cleanup are observed, then release the reservation.

## Agent prompt

Copy this prompt into an explicitly started implementation or goal session.

```text
/goal Complete Kratos stage 0006 — Private staging and common candidate.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0006-private-staging/. Replay earlier evidence only when needed to verify this stage.

Scope
The approved Woven Neon project, dedicated synthetic databases, staging topology, migration and credential roles, stock verifier continuity, deployment pins, rollback and readback.
Read-only reconciliation by default. Use a separately scoped private staging replay to refresh evidence after candidate changes.

Run status at the reviewed snapshot
Carry forward · Read-only version and binding reconciliation can run next to all local work. Reserve primary and secondary before any hosted rollout, smoke or rollback.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0002,0003. 0002 artifact, 0003 ownership rules, recorded #147 staging approval, an authorized Woven Cloudflare profile, scoped 1Password references and an exact rollback target. Start from the post-comparison deployment receipt. Independently re-read traffic percentages, engine versions, package, schema, verifier, browser asset, private bindings, database roles and TLS settings before allocating either lane. The bounded 0002 feasibility handoff is sufficient for private staging under #147.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- Two isolated private engines serve a reviewed common build/schema with verified bindings, 100% desired versions, explicit routes policy, and compatible rollback. Candidate size and startup meet 55 MiB and 750 ms.
- Pinned lifecycle smoke, migration head/count, privilege separation, isolation and cleanup all pass with a redacted run record.
- After any change or rollback, read the active deployment back and verify the retained browser sign-in, targeted first-read 401, live neighbor, expiry and sign-out. Record both database cleanup counts and the migration ledger.

Failure criterion
Wrong account/database, TLS downgrade, caching on security lookups, unsupported migrations, pin drift, unsafe route, credential discontinuity or failing smoke keeps the change out of service.

Stop point
A dry run or submitted rollback is insufficient. Hold the lane until the serving versions, lifecycle and physical cleanup are observed, then release the reservation.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```

## References

- [Kratos private staging adoption decision](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/decisions/kratos-private-staging.md)
- [Common private staging build evidence](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#common-engine-build-in-private-staging)
- [Private staging runbook](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/workers/kratos/staging-smoke.md)
- [Hosted streamed comparison and restored primary](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#streamed-wasm-memory-comparison)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
