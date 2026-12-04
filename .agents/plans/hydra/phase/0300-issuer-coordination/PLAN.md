# C · Issuer transaction and fences · Workstream plan

## Goal

Prove that mutation, durable receipts, strict rotation, scoped revocation and cleanup follow the issuer transaction and fence.

## Non-goals

Opening the settlement barrier on an existing hosted namespace.

## Context

Local results cover 128 grants, strict replay and confirmed closed-fence status. Existing namespace drain remains separate. [Mint settlement and barrier design](../../../../../docs/src/reports/hydra-mvp-settlement.md)

## Stage sequence

| Stage | Prerequisites | Required handoff | Dispatch |
| --- | --- | --- | --- |
| [H05](prompts/goal-05-atomic-mint-release.md) · Prove atomic mutation and release fencing | [H00](../0000-feasibility/prompts/goal-00-adoption-evidence.md) | transaction and receipt invariant report | Evidenced locally |
| [H06](prompts/goal-06-rotation-and-revocation.md) · Qualify strict rotation and scoped revocation | [H05](prompts/goal-05-atomic-mint-release.md) | refresh/revocation matrix with bounded cleanup results | Evidenced locally |
| [H07](prompts/goal-07-unknown-attempt-recovery.md) · Settle uncertain attempts and bound startup recovery | [H05](prompts/goal-05-atomic-mint-release.md) | local fault/recovery receipts and event-order matrix | Evidenced locally |

## Acceptance, failure and stop

Review the workstream when the listed outputs and the [H07](prompts/goal-07-unknown-attempt-recovery.md) exit are dispositioned. An unresolved safety, authorization or artifact mismatch holds dependent execution. Link the candidate, evidence and applicable reviewer for each row. Stop at the workstream evidence and return the next eligible stage. [Master plan](../../PLAN.md)
