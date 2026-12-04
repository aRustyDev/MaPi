# W-007-A · Design acknowledgments and recovery fencing

W-007 / W-007-A · Production · [#200](https://github.com/aRustyDev/MaPi/issues/200)

**Execution scope** Design and isolated preparation

**Evidence at the planning snapshot** Open. Local restart and hosted MVP verification do not prove survival after primary loss.

**Dispatch** DEFERRED · MVP capacity gate. [Review evidence](../../../refs/mvp-evidence.md)

## Context

For DO SQLite, replacement requires a verified snapshot and independently placed authenticated lifecycle redo and control authority. Off-primary continuity is part of the fault model.

[Talos recovery protocol](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/docs/recovery.md) · [#188](https://github.com/aRustyDev/MaPi/issues/188) · [#200](https://github.com/aRustyDev/MaPi/issues/200)

## Goals

- Specify when a mutation can acknowledge, recovery generation ordering, retention and the verified reopen rule.

## Non-goals

- Activating production writers or choosing R2 solely because it is available
- Using same-object PITR as evidence of primary replacement

## Prerequisites

- Accepted predecessor handoffs [W-006-D](../../../phase/0006-capacity-and-redaction/prompts/goal-d-decide-mvp-capacity-gate.md).
- Require an accepted W-006-D scope and the recovery responsibilities from #145/#188. An MVP HOLD cannot launch this workstream.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Specify snapshot manifest, ordered terminal and receipt records, seal/head CAS or equivalent, key epochs, one writer and control generation.
2. Model failure at each step from commit to external seal to reply, including ambiguous seal responses. Define replays, rollback and deny/unavailable conditions.
3. Specify the fault envelope, start/finish clocks for RTO, verification cases and review the authorization of isolated destructive drills.

## Acceptance criteria

- [ ] No success is possible until relevant state, redacted receipt and committed generation are reconstructable within the approved fault envelope.
- [ ] One-writer rule and fail-closed mismatch behavior have executable probes and a reviewed recovery charter.
- [ ] Specify how each acknowledged access-affecting mutation and policy generation can be reconstructed from independent evidence under one writer.

## Failure criteria

- Acknowledge-before-seal, unverified backups, circular authority, forgotten key epoch or ambiguous dual writers block the drill.

## Example

An R2 candidate can use immutable create-only records and a conditional ordered head. Recovery advances only from the verified head.

## Outputs and stop point

Deliver reviewed recovery protocol, proof outline and allowed synthetic failure plan.

Stop at protocol review. A separate authorized drill is required to change a primary.

Eligible dependent stages after acceptance [W-007-B](../../../phase/0007-replacement-primary-recovery/prompts/goal-b-prove-replacement-primary.md).

## Copyable agent prompt

```text
Run stage W-007-A for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Design acknowledgments and recovery fencing. Lane: Design and isolated preparation.
Workstream: W-007 / GitHub #200. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: DEFERRED · MVP capacity gate.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
For DO SQLite, replacement requires a verified snapshot and independently placed authenticated lifecycle redo and control authority. Off-primary continuity is part of the fault model.

Goals:
- Specify when a mutation can acknowledge, recovery generation ordering, retention and the verified reopen rule.

Out of scope:
- Activating production writers or choosing R2 solely because it is available
- Using same-object PITR as evidence of primary replacement

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: W-006-D.
- Require an accepted W-006-D scope and the recovery responsibilities from #145/#188. An MVP HOLD cannot launch this workstream.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Specify snapshot manifest, ordered terminal and receipt records, seal/head CAS or equivalent, key epochs, one writer and control generation.
2. Model failure at each step from commit to external seal to reply, including ambiguous seal responses. Define replays, rollback and deny/unavailable conditions.
3. Specify the fault envelope, start/finish clocks for RTO, verification cases and review the authorization of isolated destructive drills.

Acceptance:
- No success is possible until relevant state, redacted receipt and committed generation are reconstructable within the approved fault envelope.
- One-writer rule and fail-closed mismatch behavior have executable probes and a reviewed recovery charter.
- Specify how each acknowledged access-affecting mutation and policy generation can be reconstructed from independent evidence under one writer.

Failure conditions:
- Acknowledge-before-seal, unverified backups, circular authority, forgotten key epoch or ambiguous dual writers block the drill.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Reviewed recovery protocol, proof outline and allowed synthetic failure plan.
Stop point: Stop at protocol review. A separate authorized drill is required to change a primary.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
