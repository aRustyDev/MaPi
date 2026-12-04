# 0007 · Hosted ZITADEL journey qualification · Standalone stage plan

**Milestone** MVP · **Work item** — · **Snapshot** Hosted baseline passed. Adopted browser matrix remains partial. · [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#147](https://github.com/aRustyDev/MaPi/issues/147) · [#220](https://github.com/aRustyDev/MaPi/issues/220) · [#222](https://github.com/aRustyDev/MaPi/issues/222)

## Run status and parallel work

**Ready to prepare.** Prepare missing browser cases in an isolated browser fixture alongside 0009 and 0010. Hosted evidence needs one reserved two-origin window on the selected build.

## Goal

Qualify every approved password and session browser journey on the exact two-origin private candidate and document retained and deferred journeys.

## Scope

Official ZITADEL standalone password UI, secure project flow routing, login, invalid credentials, scoped listing, logout, expiry, direct revoke, unavailable authority and denied routes. Private synthetic staging only. Verify the exact resources and actions before any hosted mutation.

## Non-goals

Email-dependent cases live in 0014 and grant/consent composition in 0009. Public signup and deferred features stay disabled.

## Prerequisites

- Stage inputs · [0004](../0004-browser-contract/PLAN.md), [0005](../0005-live-session-contract/PLAN.md), [0006](../0006-private-staging/PLAN.md).
- 0004/0005 contracts, 0006 pins, #147 project-specific matrix and a measured asset hash. Record whether 0009 and 0014 evidence applies to final #143 closure. Use the hosted journey table as the checklist. Pin both origins, component bytes, browser/scope/ingress and engine versions, and independent session readback. Identify how the unavailable check is isolated from healthy staging.
- Verify scope, evidence freshness and resource authority before execution. Record any superseded deployment and the identity of the exact selected candidate.

## Context

Hosted synthetic basic lifecycle is already documented. Full #143 also needs applicable negative and list cases and composed ownership via MaPi-managed Hydra consent.

## Example

A foreign-Origin sign-out returns 403. A valid sign-out invalidates its prior application cookie while the neighboring session continues to return 200.

## Steps and tasks

1. Mark each journey supported, retained or deferred using the approved matrix. Pin the official asset and both private service-binding paths.
2. Replay sign-in, fresh session, expiry, revoke, same-origin sign-out and wrong-Origin denial. Add invalid password, unavailable read, empty and foreign listing, and disabled-route cases.
3. Publish an outcome-by-journey ledger with candidate versions, schema, remaining composed tests and physical cleanup.
4. Record outcome and evidence under the owning issue or report. Check the stop point with an independent reviewer.

## Acceptance criteria

- [ ] The exact UI pin reaches the valid scoped application and applies the expected typed denial or outcome for each adopted browser row. Unrelated sessions survive.
- [ ] Expired/revoked handles receive immediate denial. Foreign scopes and deferred routes issue no new session. The report identifies the same-build Hydra and mail evidence still required for umbrella closure.
- [ ] Give invalid password, foreign scope, missing/expired session, available-empty list, unavailable read/list, and disabled direct links their own expected outcome and observation. Verify absence of unauthorized sessions or account creation. Preserve positive login, first-read 401 and neighbor 200 on the selected build.

## Failure criteria

A matrix gap, silent fallback to the existing authority, unreviewed frontend, changed tenant context, or missing cleanup requires correction. Record the observed failure, exact affected pin, rollback or cleanup outcome, and evidence needed to resume.

## Handoff and stop point

**Deliverable** A two-origin browser acceptance ledger for 0015 and cross-workstream #220/#222.

Hand off the browser-only rows. Missing route implementation or a missing hosted case stays open. Final #143 needs MaPi-owned Hydra login/consent and the applicable activation/reset rows.

## Agent prompt

Copy this prompt into an explicitly started implementation or goal session.

```text
/goal Complete Kratos stage 0007 — Hosted ZITADEL journey qualification.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0007-hosted-browser/. Replay earlier evidence only when needed to verify this stage.

Scope
Official ZITADEL standalone password UI, secure project flow routing, login, invalid credentials, scoped listing, logout, expiry, direct revoke, unavailable authority and denied routes.
Private synthetic staging only. Verify the exact resources and actions before any hosted mutation.

Run status at the reviewed snapshot
Ready to prepare · Prepare missing browser cases in an isolated browser fixture alongside 0009 and 0010. Hosted evidence needs one reserved two-origin window on the selected build.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0004,0005,0006. 0004/0005 contracts, 0006 pins, #147 project-specific matrix and a measured asset hash. Record whether 0009 and 0014 evidence applies to final #143 closure. Use the hosted journey table as the checklist. Pin both origins, component bytes, browser/scope/ingress and engine versions, and independent session readback. Identify how the unavailable check is isolated from healthy staging.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- The exact UI pin reaches the valid scoped application and applies the expected typed denial or outcome for each adopted browser row. Unrelated sessions survive.
- Expired/revoked handles receive immediate denial. Foreign scopes and deferred routes issue no new session. The report identifies the same-build Hydra and mail evidence still required for umbrella closure.
- Give invalid password, foreign scope, missing/expired session, available-empty list, unavailable read/list, and disabled direct links their own expected outcome and observation. Verify absence of unauthorized sessions or account creation. Preserve positive login, first-read 401 and neighbor 200 on the selected build.

Failure criterion
A matrix gap, silent fallback to the existing authority, unreviewed frontend, changed tenant context, or missing cleanup requires correction.

Stop point
Hand off the browser-only rows. Missing route implementation or a missing hosted case stays open. Final #143 needs MaPi-owned Hydra login/consent and the applicable activation/reset rows.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```

## References

- [ZITADEL journey matrix and two-lane staging proof](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-synthetic-composition-local.md)
- [Kratos private staging adoption decision](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/decisions/kratos-private-staging.md)
- [Cross-workstream gates](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/docs/workstream-dependencies.md)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
