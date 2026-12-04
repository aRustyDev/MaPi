# W-008-A · Rehearse fenced cutover and rollback

W-008 / W-008-A · Production · [#201](https://github.com/aRustyDev/MaPi/issues/201)

**Execution scope** Isolated release rehearsal

**Evidence at the planning snapshot** Open. Depends on accepted recovery and the wider MaPi release gates.

**Dispatch** DEFERRED · replacement-primary proof. [Review evidence](../../../refs/mvp-evidence.md)

## Context

Only one project authority can admit lifecycle writes across cutover, and rollback still accounts for acknowledgments made after handoff.

[Talos recovery protocol](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/docs/recovery.md) · [#201](https://github.com/aRustyDev/MaPi/issues/201) · [#185](https://github.com/aRustyDev/MaPi/issues/185) · [#189](https://github.com/aRustyDev/MaPi/issues/189)

## Goals

- Prove project-by-project transition, stale-writer refusal and rollback after acknowledged changes.

## Non-goals

- Public production traffic and platform-wide release action
- A rollback that merely starts an older primary

## Prerequisites

- Accepted predecessor handoffs [W-007-B](../../../phase/0007-replacement-primary-recovery/prompts/goal-b-prove-replacement-primary.md).
- Require W-007 recovery pass, exact candidate, independent project-control owner, verified rollback target and explicit rehearsal authorization.
- Require an accepted W-007-B and an authorized isolated rehearsal including a pending mutation, a queued check and an older snapshot.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Fence ingress and capture active generation. Quiesce, inventory and reconcile all accepted mutations, receipts and background work.
2. Activate the selected authority only after verifying lineage, lifecycle, policy, key epochs and the generation fence. Repeat deny and neighbor-project checks.
3. Apply acknowledged synthetic mutations after handoff and rehearse reverse transfer using the same single-writer and reconciliation rule. Measure hold/reopen and expected deny coverage.

## Acceptance criteria

- [ ] Both directions prove one authorized writer and preserve every scoped acknowledgment, revoked key, retained permission and independent project boundary.
- [ ] An unverified transfer leaves admission unavailable. Rollback preserves terminal state and audit history.
- [ ] Reject stale rollback, resolve the admitted mutation exactly once and require fresh authorization for queued checks. Verify one writer, highest acknowledged generation and preserved audit in each direction.

## Failure criteria

- A stale or dual writer, missing mutation, lost revoke, unverifiable rollback or public exposure blocks handoff.

## Example

A revoked key after cutover still denies if authority rolls back after reconciliation and a new generation.

## Outputs and stop point

Deliver rehearsal timeline, protected authority/rollback evidence and unresolved gap list.

Stop at the rehearsed and reconciled handoff. Keep broader release under its own decision.

Eligible dependent stages after acceptance [W-008-B](../../../phase/0008-handoff-and-release/prompts/goal-b-record-release-go-or-hold.md).

## Copyable agent prompt

```text
Run stage W-008-A for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Rehearse fenced cutover and rollback. Lane: Isolated release rehearsal.
Workstream: W-008 / GitHub #201. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: DEFERRED · replacement-primary proof.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
Only one project authority can admit lifecycle writes across cutover, and rollback still accounts for acknowledgments made after handoff.

Goals:
- Prove project-by-project transition, stale-writer refusal and rollback after acknowledged changes.

Out of scope:
- Public production traffic and platform-wide release action
- A rollback that merely starts an older primary

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: W-007-B.
- Require W-007 recovery pass, exact candidate, independent project-control owner, verified rollback target and explicit rehearsal authorization.
- Require an accepted W-007-B and an authorized isolated rehearsal including a pending mutation, a queued check and an older snapshot.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Fence ingress and capture active generation. Quiesce, inventory and reconcile all accepted mutations, receipts and background work.
2. Activate the selected authority only after verifying lineage, lifecycle, policy, key epochs and the generation fence. Repeat deny and neighbor-project checks.
3. Apply acknowledged synthetic mutations after handoff and rehearse reverse transfer using the same single-writer and reconciliation rule. Measure hold/reopen and expected deny coverage.

Acceptance:
- Both directions prove one authorized writer and preserve every scoped acknowledgment, revoked key, retained permission and independent project boundary.
- An unverified transfer leaves admission unavailable. Rollback preserves terminal state and audit history.
- Reject stale rollback, resolve the admitted mutation exactly once and require fresh authorization for queued checks. Verify one writer, highest acknowledged generation and preserved audit in each direction.

Failure conditions:
- A stale or dual writer, missing mutation, lost revoke, unverifiable rollback or public exposure blocks handoff.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Rehearsal timeline, protected authority/rollback evidence and unresolved gap list.
Stop point: Stop at the rehearsed and reconciled handoff. Keep broader release under its own decision.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
