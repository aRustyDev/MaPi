# W-007 product requirements · Replacement-primary recovery

## Problem and outcome

Sealed lifecycle evidence and a controlled replacement-primary drill with RPO zero acknowledged access-affecting mutations and RTO at most 60 minutes.

Current evidence posture. Open. Local restart and hosted MVP verification do not prove survival after primary loss.

## Users and reviewers

MaPi operators own authorized scope and release decisions. Implementers build or exercise the scoped contract. Independent reviewers verify isolation, failure behavior and reproducibility. Consumers receive the handoff from this workstream.

## Requirements

- Specify when a mutation can acknowledge, recovery generation ordering, retention and the verified reopen rule.
- Verify zero lost acknowledged access-affecting writes and a verified reopen within the approved time bound.

## Non-goals

- Activating production writers or choosing R2 solely because it is available
- Using same-object PITR as evidence of primary replacement
- Faulting customer data or destroying the independent log/backup
- Activating an unverified replacement

## Evidence for acceptance

- W-007-A supplies reviewed recovery protocol, proof outline and allowed synthetic failure plan.
- W-007-B supplies protected drill evidence and redacted RPO/RTO disposition.

## Dependencies

[W-006-D](../../phase/0006-capacity-and-redaction/prompts/goal-d-decide-mvp-capacity-gate.md). Release authority and exact scope follow the [program authorization matrix](../../AUTH.md).

[Stage sequence](PLAN.md) · [Technical acceptance criteria](SPEC.md)
