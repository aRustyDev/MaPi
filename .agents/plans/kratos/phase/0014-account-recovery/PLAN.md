# 0014 · Conditional verification and recovery journeys · Standalone stage plan

**Milestone** MVP · **Work item** W-007 · **Snapshot** Local code flows exist. Hosted invitation and qualifying-project reset remain open. · [#225](https://github.com/aRustyDev/MaPi/issues/225) · [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#147](https://github.com/aRustyDev/MaPi/issues/147)

## Run status and parallel work

**Ready to prepare.** Prepare negative cases and cross-project fixtures locally alongside 0013, using synthetic code delivery. Hosted execution consumes the representative browser binding and 0013 sender proof.

## Goal

Qualify approved one-time invitation, verification and password recovery outcomes on each eligible pilot project and document excluded journeys.

## Scope

Admin-provisioned invitation, approved address/code verification, restricted recovery/settings, anti-enumeration, session retirement/reauthentication and provider-backed synthetic evidence. Local and synthetic by default. External delivery depends on per-project journey, sender and recipient approval.

## Non-goals

Public registration, arbitrary invitation-created users, unsupported password/history/MFA features and real user mail are excluded.

## Prerequisites

- Stage inputs · [0005](../0005-live-session-contract/PLAN.md) for local preparation · [0007](../0007-hosted-browser/PLAN.md) browser baseline and [0013](../0013-courier-delivery/PLAN.md) for adopted hosted journeys.
- Name a pre-provisioned account, two sibling projects sharing its organization, and a foreign organization with the same synthetic login identifier. For hosted proof record the project decision, retained browser asset, enabled route and approved delivery receipt.
- Verify scope, evidence freshness and resource authority before execution. Record any superseded deployment and the identity of the exact selected candidate.

## Context

The launch matrix adopts one-time activation of an existing admin-provisioned account. Reset applies only to projects with qualified recovery. Local stock/Worker PostgreSQL code flows supply the oracle. No hosted provider or frontend result follows from that local fixture.

## Example

A valid reset grants permission to set a replacement password once. A replay cannot change the password or regain a prior application session.

## Steps and tasks

1. Record which journeys apply by project and outcome. Bind the one-time code to the exact intended identity, purpose, project and expiry.
2. Use the retained browser and approved sender to test valid, consumed, expired, foreign, wrong purpose, disabled account and retry cases. Compare public failures for known and unknown addresses.
3. Verify the recovery session grants only restricted settings, successful reset closes prior sessions and fresh sign-in works with new credentials. Verify independent store state and cleanup.
4. Record outcome and evidence under the owning issue or report. Check the stop point with an independent reviewer.

## Acceptance criteria

- [ ] An approved code is consumed once and only changes the expected account state. Wrong scope, expiry and replay cause no second activation or credential change.
- [ ] Hosted proof covers every selected project/journey with restricted recovery and required prior-session revocation. Excluded rows have a recorded decision and no advertised entry.
- [ ] Invitation can activate only the pre-existing account once. For a qualified reset, compare public known/unknown outcomes, verify restricted settings only, reject old credentials, revoke old sessions in both sibling projects, preserve the foreign organization's session and require fresh sign-in. Independently read back the changes.

## Failure criteria

Reusable recovery credential, user enumeration outside the approved policy, a valid old session after required revocation, unapproved provider use, or counting local smoke as hosted blocks the row. Record the observed failure, exact affected pin, rollback or cleanup outcome, and evidence needed to resume.

## Handoff and stop point

**Deliverable** Return the per-project activation and recovery matrix, candidate, courier and session receipts, and any documented scope exception.

Keep an adopted invitation blocked if delivery is missing. Mark reset excluded only for a project without qualified recovery, with disabled route evidence. Hand each exact project/journey outcome to #143.

## Agent prompt

Copy this prompt into an explicitly started implementation or goal session.

```text
/goal Complete Kratos stage 0014 — Conditional verification and recovery journeys.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0014-account-recovery/. Replay earlier evidence only when needed to verify this stage.

Scope
Admin-provisioned invitation, approved address/code verification, restricted recovery/settings, anti-enumeration, session retirement/reauthentication and provider-backed synthetic evidence.
Local and synthetic by default. External delivery depends on per-project journey, sender and recipient approval.

Run status at the reviewed snapshot
Ready to prepare · Prepare negative cases and cross-project fixtures locally alongside 0013, using synthetic code delivery. Hosted execution consumes the representative browser binding and 0013 sender proof.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0005 for local preparation · 0007 browser baseline and 0013 for adopted hosted journeys. Name a pre-provisioned account, two sibling projects sharing its organization, and a foreign organization with the same synthetic login identifier. For hosted proof record the project decision, retained browser asset, enabled route and approved delivery receipt.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- An approved code is consumed once and only changes the expected account state. Wrong scope, expiry and replay cause no second activation or credential change.
- Hosted proof covers every selected project/journey with restricted recovery and required prior-session revocation. Excluded rows have a recorded decision and no advertised entry.
- Invitation can activate only the pre-existing account once. For a qualified reset, compare public known/unknown outcomes, verify restricted settings only, reject old credentials, revoke old sessions in both sibling projects, preserve the foreign organization's session and require fresh sign-in. Independently read back the changes.

Failure criterion
Reusable recovery credential, user enumeration outside the approved policy, a valid old session after required revocation, unapproved provider use, or counting local smoke as hosted blocks the row.

Stop point
Keep an adopted invitation blocked if delivery is missing. Mark reset excluded only for a project without qualified recovery, with disabled route evidence. Hand each exact project/journey outcome to #143.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```

## References

- [ZITADEL journey matrix and two-lane staging proof](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-synthetic-composition-local.md)
- [Local courier scan, lease and scheduled relay](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-courier-scan.md)
- [Kratos Workers PoC results and code-flow evidence](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-workers-poc.md)
- [Kratos private staging adoption decision](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/decisions/kratos-private-staging.md)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
