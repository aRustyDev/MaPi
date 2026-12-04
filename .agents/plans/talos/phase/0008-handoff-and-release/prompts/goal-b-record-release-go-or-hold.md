# W-008-B · Record the Talos release go or hold

W-008 / W-008-B · Production · [#201](https://github.com/aRustyDev/MaPi/issues/201)

**Execution scope** Decision and explicitly authorized publication

**Evidence at the planning snapshot** Open. Depends on accepted recovery and the wider MaPi release gates.

**Dispatch** DEFERRED · rehearsed release handoff. [Review evidence](../../../refs/mvp-evidence.md)

## Context

Talos hands evidence to the combined MaPi release. #131/#152 own port and ingress, while #185/#188/#189 own wider readiness and rollout decisions.

[Existing Talos engineering plan](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/PLAN.md) · [#131](https://github.com/aRustyDev/MaPi/issues/131) · [#152](https://github.com/aRustyDev/MaPi/issues/152) · [#185](https://github.com/aRustyDev/MaPi/issues/185) · [#188](https://github.com/aRustyDev/MaPi/issues/188) · [#189](https://github.com/aRustyDev/MaPi/issues/189) · [#201](https://github.com/aRustyDev/MaPi/issues/201)

## Goals

- Package exact release evidence, operating limits, ownership, rollback and release disposition.

## Non-goals

- Approving other components or taking public MaPi launch action
- Publishing private receipts, key material or tenant inventory

## Prerequisites

- Accepted predecessor handoffs [W-008-A](../../../phase/0008-handoff-and-release/prompts/goal-a-rehearse-cutover-and-rollback.md).
- Require W-008-A and current #131/#152/#185/#189 release dispositions, a named rollback owner and the exact cohort and candidate.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Review final supported routes, editions, capacity limit, SLOs, RPO/RTO, redaction/retention and support handoff.
2. Record exact release pin, go/hold, open follow-ups and rollback authority. Reconcile issue cross-links and plan/evidence references without changing existing issue ownership.
3. Publish only redacted, explicitly approved information. Stop after the evidence handoff to the combined MaPi release.

## Acceptance criteria

- [ ] A current named-owner disposition links the exact build and sufficient evidence to every Talos gate and sends unresolved release dependencies to their owners.
- [ ] A Talos GO has no missing required evidence, and broader release authority stays with the MaPi program.
- [ ] Link every Talos release gate to an exact artifact and accountable owner. Record any blocker and who can clear it.

## Failure criteria

- Unowned rollback, stale scope or pin, incomplete evidence or publication without authority makes the result HOLD.

## Example

A Talos go with an approved cohort can become an input to #189. The broader rollout has its own decision.

## Outputs and stop point

Deliver release go/hold memo, redacted approval record and MaPi handoff.

Deliver the scoped go/hold memo. Public communication and combined MaPi launch require their own authorization.

Eligible dependent stages after acceptance None.

## Copyable agent prompt

```text
Run stage W-008-B for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Record the Talos release go or hold. Lane: Decision and explicitly authorized publication.
Workstream: W-008 / GitHub #201. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: DEFERRED · rehearsed release handoff.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
Talos hands evidence to the combined MaPi release. #131/#152 own port and ingress, while #185/#188/#189 own wider readiness and rollout decisions.

Goals:
- Package exact release evidence, operating limits, ownership, rollback and release disposition.

Out of scope:
- Approving other components or taking public MaPi launch action
- Publishing private receipts, key material or tenant inventory

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: W-008-A.
- Require W-008-A and current #131/#152/#185/#189 release dispositions, a named rollback owner and the exact cohort and candidate.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Review final supported routes, editions, capacity limit, SLOs, RPO/RTO, redaction/retention and support handoff.
2. Record exact release pin, go/hold, open follow-ups and rollback authority. Reconcile issue cross-links and plan/evidence references without changing existing issue ownership.
3. Publish only redacted, explicitly approved information. Stop after the evidence handoff to the combined MaPi release.

Acceptance:
- A current named-owner disposition links the exact build and sufficient evidence to every Talos gate and sends unresolved release dependencies to their owners.
- A Talos GO has no missing required evidence, and broader release authority stays with the MaPi program.
- Link every Talos release gate to an exact artifact and accountable owner. Record any blocker and who can clear it.

Failure conditions:
- Unowned rollback, stale scope or pin, incomplete evidence or publication without authority makes the result HOLD.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Release go/hold memo, redacted approval record and MaPi handoff.
Stop point: Deliver the scoped go/hold memo. Public communication and combined MaPi launch require their own authorization.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
