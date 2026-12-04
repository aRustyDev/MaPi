# W-004 workstream plan · Expiry and maintenance fencing

**Milestone** Prototype · [#197](https://github.com/aRustyDev/MaPi/issues/197)

## Goal

Verify against current lifecycle and clock while delayed usage maintenance stays scoped and unable to change eligibility.

## Context and entry

Combined local prototype evidence exists. #197 remained open in the issue snapshot.

External prerequisites [W-002-C](../../phase/0002-lifecycle-replay/prompts/goal-c-hosted-admin-replay.md), [W-003-B](../../phase/0003-scoped-inventory/prompts/goal-b-verify-filter-and-cursor.md). Verify the exact evidence and authorizations applicable to each stage. Keep accepted historical runs and new runs attributable.

## Fenced stages

| Stage | Must follow | Execution scope | Handoff |
| --- | --- | --- | --- |
| [W-004-A · Verify synchronous expiry and revocation](prompts/goal-a-verify-synchronous-expiry.md) | [W-002-C](../../phase/0002-lifecycle-replay/prompts/goal-c-hosted-admin-replay.md), [W-003-B](../../phase/0003-scoped-inventory/prompts/goal-b-verify-filter-and-cursor.md) | Local synthetic | Clock and terminal-state matrix with synthetic timestamps. |
| [W-004-B · Fence delayed maintenance and restart](prompts/goal-b-delay-flush-across-restart.md) | [W-004-A](../../phase/0004-expiry-and-maintenance/prompts/goal-a-verify-synchronous-expiry.md) | Local synthetic | Restart and delayed-work evidence with documented limits and W-004 disposition. |

## Non-goals

- Expiry grace-period changes and new background persistence
- Hosted performance qualification
- Guaranteeing lossless usage counters
- Recovery after primary replacement and retention policy redesign

## Acceptance and failure

The workstream passes when each required stage has a reviewed pass for the same applicable scope and its evidence has been handed off. Missing evidence or permission yields HOLD. A failed invariant yields FAIL with affected scope and remediation. Repeat only the stages invalidated by a source, deployment, policy, scope, fault-model or evidence change.

**Handoff** Expiry transition evidence, delayed-work and restart matrix.

**Downstream** [W-005-A](../../phase/0005-hosted-admission/prompts/goal-a-verify-machine-admission-boundary.md).

[Workstream specification](SPEC.md) · [Orchestrator prompt](PROMPT.md) · [Run notes](NOTES.md)
