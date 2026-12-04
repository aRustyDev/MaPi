# W-008 workstream plan · Authority handoff and release decision

**Milestone** Production · [#201](https://github.com/aRustyDev/MaPi/issues/201)

## Goal

One-writer cutover and rollback evidence plus a specific Talos go or hold for the combined release.

## Context and entry

Open. Depends on accepted recovery and the wider MaPi release gates.

External prerequisites [W-007-B](../../phase/0007-replacement-primary-recovery/prompts/goal-b-prove-replacement-primary.md). Verify the exact evidence and authorizations applicable to each stage. Keep accepted historical runs and new runs attributable.

## Fenced stages

| Stage | Must follow | Execution scope | Handoff |
| --- | --- | --- | --- |
| [W-008-A · Rehearse fenced cutover and rollback](prompts/goal-a-rehearse-cutover-and-rollback.md) | [W-007-B](../../phase/0007-replacement-primary-recovery/prompts/goal-b-prove-replacement-primary.md) | Isolated release rehearsal | Rehearsal timeline, protected authority/rollback evidence and unresolved gap list. |
| [W-008-B · Record the Talos release go or hold](prompts/goal-b-record-release-go-or-hold.md) | [W-008-A](../../phase/0008-handoff-and-release/prompts/goal-a-rehearse-cutover-and-rollback.md) | Decision and explicitly authorized publication | Release go/hold memo, redacted approval record and MaPi handoff. |

## Non-goals

- Public production traffic and platform-wide release action
- A rollback that merely starts an older primary
- Approving other components or taking public MaPi launch action
- Publishing private receipts, key material or tenant inventory

## Acceptance and failure

The workstream passes when each required stage has a reviewed pass for the same applicable scope and its evidence has been handed off. Missing evidence or permission yields HOLD. A failed invariant yields FAIL with affected scope and remediation. Repeat only the stages invalidated by a source, deployment, policy, scope, fault-model or evidence change.

**Handoff** Approved cutover/rollback rehearsal, release decision, combined-release handoff.

**Downstream** None.

[Workstream specification](SPEC.md) · [Orchestrator prompt](PROMPT.md) · [Run notes](NOTES.md)
