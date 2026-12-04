# 0004 · Retained browser adapter · Standalone stage plan

**Milestone** Prototype · **Work item** W-004 · **Snapshot** Retained component and local adapter contract accepted (#216 closed) · [#216](https://github.com/aRustyDev/MaPi/issues/216) · [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#217](https://github.com/aRustyDev/MaPi/issues/217)

## Run status and parallel work

**Carry forward.** Reuse the local route matrix. A changed component, Origin rule or browser adapter can be replayed independently of hosted stages.

## Goal

Freeze the MaPi-to-Kratos browser adapter contract and replay the exact retained ZITADEL password component on two isolated origins.

## Scope

Project and Origin validation, method/path matrix, flow ownership, redirects, cookie and CSRF boundaries, accepted password flow and recovery from interrupted submit. Local and disposable fixtures. Use published hosted evidence at its original scope. Confirm explicit action authority for any hosted replay.

## Non-goals

Live staging certification, Hydra login/consent, broader self-service, and unlisted native/admin routes are separate.

## Prerequisites

- Stage inputs · [0001](../0001-stock-contract/PLAN.md), [0003](../0003-identity-ownership/PLAN.md).
- 0001 version ledger, 0003 owner contract, the verified @zitadel/components 0.7.0 standalone asset and independent local project fixtures. Record the retained component bytes and hash, two trusted origins, and separate cookie jars. Keep a stock control and capture both ends of an interrupted submit.
- Verify scope, evidence freshness and resource authority before execution. Record any superseded deployment and the identity of the exact selected candidate.

## Context

MaPi maps the trusted host to scope and adapts allowed flow fields. Kratos owns the flow and validates credentials. The retained component consumes the resulting browser contract.

## Example

A foreign flow ID fails without consuming the valid flow in its owning origin. A fresh local flow succeeds after an interrupted submit.

## Steps and tasks

1. Publish the allowlisted methods and paths, approved returns and expected response taxonomy. Reconcile the contract with upstream and ZITADEL component behavior.
2. Exercise local Chromium with two origins, independent cookie jars, real flow form submission and scoped arrival at the application.
3. Try missing CSRF, foreign flow/cookie, expired flow, unsafe returns, trailing slashes, wrong methods, public native/admin routes and interrupted submit. A fresh flow must recover safely.
4. Record outcome and evidence under the owning issue or report. Check the stop point with an independent reviewer.

## Acceptance criteria

- [ ] Both official component sign-ins create a session only in the correct scope, with the expected cookie and return behavior.
- [ ] Each negative route has a typed denial or controlled retry. No successful unauthorized release, unsafe redirect or unintended upstream dispatch occurs.
- [ ] For denied and interrupted flows, record the HTTP outcome, absence of a released usable cookie and fresh-flow recovery. Track unreleased stock sessions after an admission change separately under #306.

## Failure criteria

An open redirect, cross-project cookie or flow acceptance, reused interrupted flow, unexpected admin forwarding or an unpinned frontend asset blocks handoff. Record the observed failure, exact affected pin, rollback or cleanup outcome, and evidence needed to resume.

## Handoff and stop point

**Deliverable** Route and adapter matrix, retained asset checksum, independent browser results, and a handoff to 0005 and hosted browser qualification.

Hand off the local route contract. Refer any backing-session cleanup gap to #306 before claiming that stronger property.

## Agent prompt

Copy this prompt into an explicitly started implementation or goal session.

```text
/goal Complete Kratos stage 0004 — Retained browser adapter.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0004-browser-contract/. Replay earlier evidence only when needed to verify this stage.

Scope
Project and Origin validation, method/path matrix, flow ownership, redirects, cookie and CSRF boundaries, accepted password flow and recovery from interrupted submit.
Local and disposable fixtures. Use published hosted evidence at its original scope. Confirm explicit action authority for any hosted replay.

Run status at the reviewed snapshot
Carry forward · Reuse the local route matrix. A changed component, Origin rule or browser adapter can be replayed independently of hosted stages.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0001,0003. 0001 version ledger, 0003 owner contract, the verified @zitadel/components 0.7.0 standalone asset and independent local project fixtures. Record the retained component bytes and hash, two trusted origins, and separate cookie jars. Keep a stock control and capture both ends of an interrupted submit.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- Both official component sign-ins create a session only in the correct scope, with the expected cookie and return behavior.
- Each negative route has a typed denial or controlled retry. No successful unauthorized release, unsafe redirect or unintended upstream dispatch occurs.
- For denied and interrupted flows, record the HTTP outcome, absence of a released usable cookie and fresh-flow recovery. Track unreleased stock sessions after an admission change separately under #306.

Failure criterion
An open redirect, cross-project cookie or flow acceptance, reused interrupted flow, unexpected admin forwarding or an unpinned frontend asset blocks handoff.

Stop point
Hand off the local route contract. Refer any backing-session cleanup gap to #306 before claiming that stronger property.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```

## References

- [Local Prototype evidence and requirements](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/milestone/01-prototype.md)
- [ZITADEL journey matrix and two-lane staging proof](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-synthetic-composition-local.md)
- [Canonical Kratos source specification](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/source-spec.md)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
