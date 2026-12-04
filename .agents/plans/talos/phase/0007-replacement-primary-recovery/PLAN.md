# W-007 workstream plan · Replacement-primary recovery

**Milestone** Production · [#200](https://github.com/aRustyDev/MaPi/issues/200)

## Goal

Sealed lifecycle evidence and a controlled replacement-primary drill with RPO zero acknowledged access-affecting mutations and RTO at most 60 minutes.

## Context and entry

Open. Local restart and hosted MVP verification do not prove survival after primary loss.

External prerequisites [W-006-D](../../phase/0006-capacity-and-redaction/prompts/goal-d-decide-mvp-capacity-gate.md). Verify the exact evidence and authorizations applicable to each stage. Keep accepted historical runs and new runs attributable.

## Fenced stages

| Stage | Must follow | Execution scope | Handoff |
| --- | --- | --- | --- |
| [W-007-A · Design acknowledgments and recovery fencing](prompts/goal-a-design-acknowledgement-and-fence.md) | [W-006-D](../../phase/0006-capacity-and-redaction/prompts/goal-d-decide-mvp-capacity-gate.md) | Design and isolated preparation | Reviewed recovery protocol, proof outline and allowed synthetic failure plan. |
| [W-007-B · Prove replacement-primary survival](prompts/goal-b-prove-replacement-primary.md) | [W-007-A](../../phase/0007-replacement-primary-recovery/prompts/goal-a-design-acknowledgement-and-fence.md) | Isolated recovery drill | Protected drill evidence and redacted RPO/RTO disposition. |

## Non-goals

- Activating production writers or choosing R2 solely because it is available
- Using same-object PITR as evidence of primary replacement
- Faulting customer data or destroying the independent log/backup
- Activating an unverified replacement

## Acceptance and failure

The workstream passes when each required stage has a reviewed pass for the same applicable scope and its evidence has been handed off. Missing evidence or permission yields HOLD. A failed invariant yields FAIL with affected scope and remediation. Repeat only the stages invalidated by a source, deployment, policy, scope, fault-model or evidence change.

**Handoff** Approved recovery protocol, isolated drill results and signed reopen evidence.

**Downstream** [W-008-A](../../phase/0008-handoff-and-release/prompts/goal-a-rehearse-cutover-and-rollback.md).

[Workstream specification](SPEC.md) · [Orchestrator prompt](PROMPT.md) · [Run notes](NOTES.md)
