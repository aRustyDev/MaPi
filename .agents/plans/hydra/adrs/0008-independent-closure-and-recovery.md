---
status: proposed
date: 2026-12-08
---

# ADR 0008 · Which authority can prove a closure survives owner loss?

## Context and problem statement

RC1 acknowledges revocation after the Issuer commits a local close. H20 requires a production result that preserves acknowledged online revocation across an older-snapshot restore. The design defines closure append, admission and replay through B18, B20 and B21. It leaves the independent custody boundary and the first recoverable checkpoint for an issuer transitioning from local acknowledgment open. [Approved MVP acknowledgment](../../../../docs/src/adrs/hydra/0004-refresh-rotation-and-revocation.md#decision-outcome) · [Recovery and retention](../docs/recovery.md#five-worker-recovery-evidence-and-retention) · [Recovery task](../delivery/implementation-tasks.md#task-production-restore)

## Considered options

- Place the journal, current hold and proof required to reopen under separately administered custody that survives the declared owner loss. This gives the most direct separation and adds a synchronous dependency for stronger acknowledgment.
- Use the proposed ControlState journal with an independently held authority and checkpoint, and qualify a narrower loss model. This shares infrastructure and requires explicit proof that the selected loss cannot erase both the acknowledgment and the ability to enforce a hold.
- Establish a held baseline from a verified checkpoint before journaled success, or attest complete earlier closure coverage and allow an older checkpoint. The first approach limits restore age. The second depends on evidence that cannot be inferred from deleted credential rows.

## Decision outcome

**Proposed, pending approval.** Retain issuer-local durable closure as the MVP acknowledgment. For Production, promise that an acknowledged online revocation survives the declared owner loss only after Issuer commits the close and receives a durable, idempotent B18 replay receipt under separate custody. An uncertain append uses the original close ID and keeps strong success pending.

Begin coverage at a verified checkpoint taken under hold, after reconciling prior local closes, in-flight work and lineage. Record the earliest recoverable bookmark, contiguous journal and usable key versions. The independent custodian must retain the hold, checkpoint and evidence needed to enforce closure and authorize reopening after owner loss. A restore outside coverage stays held.

## Approval owners

The Hydra recovery owner, application release owner and independently appointed custodian jointly document and attest the proposed failure domain, custody, oldest supported restore point and recovery objectives for each acknowledgment class.

**December 9, 2026 · Open at H20.** The decision criteria are agreed. The Hydra recovery and application release owners must name the independent custodian and document the covered failure domain, oldest supported restore point, and acceptable data loss (RPO) and recovery time (RTO) for each acknowledgment class. The custodian attests custody. The project decision-maker must approve those specific terms at H20 before the release reviewer can accept the stronger recovery claim.

Use the [H20 decision packet](../../../../docs/src/hydra/h20-independent-recovery/decision-packet.md) to sign the recovery terms before dispatch and evaluate each acknowledgment class after the rehearsal.

## Confirmation

- At H20, exercise REVOKE-1 and RESTORE-1 with a grant closed before the baseline and another after journal activation. Restore on both sides of the coverage floor after losing owner state. Require covered grants to stay denied and the out-of-coverage restore to stay held. Verify neighbor continuity.
- Lose the B18 reply after append, remove active rows and resume the same close. Interrupt replay and withhold a required checkpoint or key. Record journal continuity, separate restore and reopen decisions, and elapsed time to authorized reopen against the agreed recovery objectives. [REVOKE-1 and RESTORE-1](../../../../docs/src/hydra/service-contracts.md#compatibility-and-fixtures) · [#165 custody](../docs/existing-work.md#issue-165) · [#170 independent rehearsal](../docs/existing-work.md#issue-170)
