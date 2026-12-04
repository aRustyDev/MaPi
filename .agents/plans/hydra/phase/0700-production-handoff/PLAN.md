# Production readiness and handoff · Workstream plan

## Goal

Prove emergency signer retirement, independent recovery and single-writer transitions, then hand the issuer evidence to MaPi release owners.

## Non-goals

Executing a live cutover, production rollback or reopen.

## Context

Production release evidence still needs independent recovery, emergency key retirement, and a single-writer rehearsal. [Production milestone](../../../mapi/hydra/milestone/03-production.md)

## Stage sequence

| Stage | Prerequisites | Required handoff | Dispatch |
| --- | --- | --- | --- |
| [H19](prompts/goal-19-emergency-key-retirement.md) · Qualify emergency signer retirement | [H18](../0600-bearer-mvp/prompts/goal-18-hosted-runtime-mvp-review.md) | emergency rotation and verifier-window receipt | Blocked |
| [H20](prompts/goal-20-independent-recovery.md) · Prove post-backup revocation recovery | [H18](../0600-bearer-mvp/prompts/goal-18-hosted-runtime-mvp-review.md) | independent recovery rehearsal and custody/acknowledgment ledger | Blocked |
| [H21](prompts/goal-21-cutover-handoff.md) · Rehearse single-writer transitions and hand off | [H19](prompts/goal-19-emergency-key-retirement.md), [H20](prompts/goal-20-independent-recovery.md) | issuer-only release handoff and separate live authorization checklist | Blocked |

## Acceptance, failure and stop

Review the workstream when the listed outputs and the [H21](prompts/goal-21-cutover-handoff.md) exit are dispositioned. An unresolved safety, authorization or artifact mismatch holds dependent execution. Link the candidate, evidence and applicable reviewer for each row. Stop at the workstream evidence and return the next eligible stage. [Master plan](../../PLAN.md)
