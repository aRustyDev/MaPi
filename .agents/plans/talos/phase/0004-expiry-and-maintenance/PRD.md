# W-004 product requirements · Expiry and maintenance fencing

## Problem and outcome

Verify against current lifecycle and clock while delayed usage maintenance stays scoped and unable to change eligibility.

Current evidence posture. Combined local prototype evidence exists. #197 remained open in the issue snapshot.

## Users and reviewers

MaPi operators own authorized scope and release decisions. Implementers build or exercise the scoped contract. Independent reviewers verify isolation, failure behavior and reproducibility. Consumers receive the handoff from this workstream.

## Requirements

- Set deterministic before, at and after expiry expectations and hold all maintenance while verifying.
- Prove delayed work cannot update another project, restore terminal eligibility or cross a generation fence.

## Non-goals

- Expiry grace-period changes and new background persistence
- Hosted performance qualification
- Guaranteeing lossless usage counters
- Recovery after primary replacement and retention policy redesign

## Evidence for acceptance

- W-004-A supplies clock and terminal-state matrix with synthetic timestamps.
- W-004-B supplies restart and delayed-work evidence with documented limits and W-004 disposition.

## Dependencies

[W-002-C](../../phase/0002-lifecycle-replay/prompts/goal-c-hosted-admin-replay.md), [W-003-B](../../phase/0003-scoped-inventory/prompts/goal-b-verify-filter-and-cursor.md). Release authority and exact scope follow the [program authorization matrix](../../AUTH.md).

[Stage sequence](PLAN.md) · [Technical acceptance criteria](SPEC.md)
