# 0009 · Hosted Hydra grant lifecycle · Standalone stage plan

**Milestone** MVP · **Work item** — · **Snapshot** Fixed-case controller and case-input contracts are local. #133 and hosted #142 remain open. · [#142](https://github.com/aRustyDev/MaPi/issues/142) · [#133](https://github.com/aRustyDev/MaPi/issues/133) · [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#220](https://github.com/aRustyDev/MaPi/issues/220) · [#222](https://github.com/aRustyDev/MaPi/issues/222)

## Run status and parallel work

**Ready to prepare.** Implement and review private controller adapters on disposable Hydra/Kratos data alongside 0007 and 0010. Hosted acceptance requires #133 evidence, verified private wiring and a reserved window.

## Goal

Prove valid grant release, revoked and unavailable rejection, and durable grant-scoped cleanup with real hosted Kratos authority and pinned Hydra.

## Scope

Trusted authorization-code/session/grant mapping, MaPi login/consent integration, controlled post-commit pre-release hold, out-of-band revoke, cleanup retry/restart, adjacent grant isolation. Private synthetic staging only. Verify the exact resources and actions before any hosted mutation.

## Non-goals

Public fixture controls, pressure using production grants, broad subject/client cleanup, and changing the first Hydra-only pilot's Nextgen authority are excluded.

## Prerequisites

- Stage inputs · [0005](../0005-live-session-contract/PLAN.md), [0006](../0006-private-staging/PLAN.md).
- 0005 contract, 0006 hosted pin, #133 issuer prerequisite, exact reviewed route-free test harness, explicit staging scope and independent issuer/DB verification. Obtain the applicable #133 hosted issuer qualification. Verify private case input/capabilities, real authorization-code grant and durable exact-grant mapping, shared SessionStore namespace, controller identity, independent token-output observer, adjacent grant, restoration adapter and teardown. Use the known browser baseline without waiting for final #143 closure.
- Verify scope, evidence freshness and resource authority before execution. Record any superseded deployment and the identity of the exact selected candidate.

## Context

The local stock held refresh and restart fixture proves grant-scoped cleanup. The route-free case package, ephemeral Stage A receipt input and fixed-case controller now exist. Their synthetic tests leave grant admission, caller authentication, deployed namespace identity and hosted recovery unproved.

## Example

A held refresh for grant A loses after the stock revoke commits. Grant B for the same subject/client remains usable after cleanup and restart.

## Steps and tasks

1. Pin real private Hydra, Kratos, app authority, relying party and databases. Review exact authorization-code admission and its persisted project/network/session/grant association.
2. Exercise ordinary success and typed unauthenticated/unavailable paths. Verify that the isolated controller can hold only the named synthetic grant at the committed pre-release point.
3. Hold after commit, commit a real Kratos Admin revoke, and resume through the live authority and fence. Verify zero token-bearing output and exact affected grant cleanup.
4. Interrupt observation or cleanup, verify durable intent and use a controlled restart/retry. Query the owning store independently and prove a neighboring same-subject/client grant remains usable.
5. Record outcome and evidence under the owning issue or report. Check the stop point with an independent reviewer.

## Acceptance criteria

- [ ] The losing refresh returns token-free invalid_grant, with permanent closure and scoped cleanup. Actual adjacent grant use succeeds, and foreign or unavailable authority fails closed.
- [ ] Before/after versions, migrations and scoped backing rows match the test contract. The permanent lifecycle behavior does not depend on test control. Capture successful ordinary issuance and cutoff semantics for #143.
- [ ] Prove ordering from the committed mint and held response through deployed Kratos revoke, live observation and a token-free invalid_grant. On restart and retry, only the target grant becomes unusable. A real same-subject/client neighbor refresh succeeds. MaPi-initiated revoke persists closure and cleanup intent before acknowledgment.

## Failure criteria

Any stale token release, missing durable intent, unexpected grant mutation, broad fixture control, invalid public route, or inability to prove real hosted mint and revoke blocks the stage. Record the observed failure, exact affected pin, rollback or cleanup outcome, and evidence needed to resume.

## Handoff and stop point

**Deliverable** Version-bound race transcript, redacted exact grant readback, boundary matrix and a recovery proof for 0015.

If a receipt expires, scope changes, hold/release is ambiguous or cleanup is interrupted, let the hold expire closed, restore the fixture and reconcile the grant and neighbor before retrying. A synthetic controller transcript cannot close #142.

## Agent prompt

Copy this prompt into an explicitly started implementation or goal session.

```text
/goal Complete Kratos stage 0009 — Hosted Hydra grant lifecycle.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0009-hydra-grant-lifecycle/. Replay earlier evidence only when needed to verify this stage.

Scope
Trusted authorization-code/session/grant mapping, MaPi login/consent integration, controlled post-commit pre-release hold, out-of-band revoke, cleanup retry/restart, adjacent grant isolation.
Private synthetic staging only. Verify the exact resources and actions before any hosted mutation.

Run status at the reviewed snapshot
Ready to prepare · Implement and review private controller adapters on disposable Hydra/Kratos data alongside 0007 and 0010. Hosted acceptance requires #133 evidence, verified private wiring and a reserved window.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0005,0006. 0005 contract, 0006 hosted pin, #133 issuer prerequisite, exact reviewed route-free test harness, explicit staging scope and independent issuer/DB verification. Obtain the applicable #133 hosted issuer qualification. Verify private case input/capabilities, real authorization-code grant and durable exact-grant mapping, shared SessionStore namespace, controller identity, independent token-output observer, adjacent grant, restoration adapter and teardown. Use the known browser baseline without waiting for final #143 closure.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- The losing refresh returns token-free invalid_grant, with permanent closure and scoped cleanup. Actual adjacent grant use succeeds, and foreign or unavailable authority fails closed.
- Before/after versions, migrations and scoped backing rows match the test contract. The permanent lifecycle behavior does not depend on test control. Capture successful ordinary issuance and cutoff semantics for #143.
- Prove ordering from the committed mint and held response through deployed Kratos revoke, live observation and a token-free invalid_grant. On restart and retry, only the target grant becomes unusable. A real same-subject/client neighbor refresh succeeds. MaPi-initiated revoke persists closure and cleanup intent before acknowledgment.

Failure criterion
Any stale token release, missing durable intent, unexpected grant mutation, broad fixture control, invalid public route, or inability to prove real hosted mint and revoke blocks the stage.

Stop point
If a receipt expires, scope changes, hold/release is ambiguous or cleanup is interrupted, let the hold expire closed, restore the fixture and reconcile the grant and neighbor before retrying. A synthetic controller transcript cannot close #142.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```

## References

- [Local grant-scoped barrier and cleanup evidence](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/hydra-grant-scoped-barrier-local.md)
- [Hosted Kratos grant lifecycle acceptance](https://github.com/aRustyDev/MaPi/issues/142)
- [Kratos acknowledgment, recovery and cutover contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/recovery.md)
- [Private Stage A receipt and custody](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/hydra-grant-scoped-barrier-local.md#private-stage-a-receipt-input)
- [Fixed-case Hydra controller contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/experiments/hydra-phase0/README.md#fixed-case-controller-prototype)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
