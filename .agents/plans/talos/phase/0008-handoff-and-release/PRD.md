# W-008 product requirements · Authority handoff and release decision

## Problem and outcome

One-writer cutover and rollback evidence plus a specific Talos go or hold for the combined release.

Current evidence posture. Open. Depends on accepted recovery and the wider MaPi release gates.

## Users and reviewers

MaPi operators own authorized scope and release decisions. Implementers build or exercise the scoped contract. Independent reviewers verify isolation, failure behavior and reproducibility. Consumers receive the handoff from this workstream.

## Requirements

- Prove project-by-project transition, stale-writer refusal and rollback after acknowledged changes.
- Package exact release evidence, operating limits, ownership, rollback and release disposition.

## Non-goals

- Public production traffic and platform-wide release action
- A rollback that merely starts an older primary
- Approving other components or taking public MaPi launch action
- Publishing private receipts, key material or tenant inventory

## Evidence for acceptance

- W-008-A supplies rehearsal timeline, protected authority/rollback evidence and unresolved gap list.
- W-008-B supplies release go/hold memo, redacted approval record and MaPi handoff.

## Dependencies

[W-007-B](../../phase/0007-replacement-primary-recovery/prompts/goal-b-prove-replacement-primary.md). Release authority and exact scope follow the [program authorization matrix](../../AUTH.md).

[Stage sequence](PLAN.md) · [Technical acceptance criteria](SPEC.md)
