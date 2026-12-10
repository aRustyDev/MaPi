---
status: accepted
scope: database write fence and recovery key access for the first stage 0016 development rehearsal
qualification: open
date: 2026-12-09
---

# ADR 0008 · Independent acknowledgment evidence and Engine-only replay

**Review owners** · Engine and Control owners, with independent recovery custody

**Bindings** · B11–B12, B25–B28

## Context

Restoring an older primary can remove both a mutation and the same database’s record of acknowledging it. Sensitive examples include a changed password, a revoked session and a completed delivery. The private pilot has a separately scoped primary-commit policy. [Acknowledgment and custody matrix](../../kratos/workers/control.md#recovery-journal-and-acknowledgment-matrix)

## Decision outcome

On December 9, 2026, the project decision-maker approved option A for the first stage 0016 development rehearsal. PostgreSQL must order covered Engine commits and the scoped writer fence at the same database boundary. Once the fence takes effect, a writer carrying the old generation cannot commit, even if it passed admission before the hold. Reconcile every earlier commit and its outbox through the final journal seal, including commits whose success reply was lost. If commit order, writer exclusion or journal coverage cannot be verified, keep the affected scope held. [Stage 0016 fence criteria](../../../../.agents/plans/kratos/phase/0016-recovery-failover/SPEC.md#database-write-fence)

The alternative would rely on tracking every previously dispatched command to a terminal outcome under hold. A missing command would leave the seal unproven. The selected design gives the reviewer a database boundary to test. Recovery qualification remains open pending the two observed orderings on the pinned candidate and the full stage 0016 recovery checks.

### Development recovery key service

On December 9, 2026, the project decision-maker approved a separately retained, protected development key service for the first stage 0016 rehearsal. The generated custodian (R10) retains the required test key versions outside the PostgreSQL primary’s restore domain and verifies the signed checkpoint. After separate restore authorization, grant the generated restoring Engine use of only the decryption key versions required for that operation, scope, generation and seal. The grant conveys no checkpoint-signing, restore-approval or reopen authority.

Withdraw the grant on operation close or a change of generation or seal. Verify that the old grant is denied and the required versions remain recoverable through the measured restore window. If key access or its scope cannot be verified, keep the affected scope held. Recovery qualification, the production key-service provider and the production custodian assignment remain open. [Stage 0016 custody checks](../../../../.agents/plans/kratos/phase/0016-recovery-failover/SPEC.md#development-key-service)

## Journal and replay design

For the stronger profile, Engine checks writer admission through B26 and commits mutation, receipt, sequence and owner-encrypted outbox together. B25 submits the signed envelope to Control. Only Control’s journal handler binds the independent B28 JournalState DO. Covered success waits for both the owner commit and its ordered independent append receipt. A lost SQL response is read back at the original owner. A lost append response is retried with the identical sequence, ciphertext and digest. On restore, the Workflow sends a scoped B12 command. Only the authorized restoring Engine reads B27 pages between the verified checkpoint and seal, decrypts them and applies each sequence once. Workflow history carries progress or completion receipts only. Replay includes contiguous committed records through the seal even when the client never received success. Preserve the original operation receipt for client readback. [Ambiguous mutation contract](../../kratos/stateful-release.md#ambiguous-mutation-and-journal-protocol)

## Alternatives and trade-offs

Primary-only receipts suffice for the pilot’s narrower claim. An independent journal makes writes depend on another restore domain and on recoverable keys. Giving a Workflow replay pages would widen access to credential material. A later sequence waits while Engine drains an earlier outbox entry. A conflicting digest, unresolvable gap, stale writer or missing custody evidence keeps the affected lane held.

## Consequences and qualification

Qualification for an enabled acknowledgment class includes its independent restore result and supported restore horizon. A protocol fixture can demonstrate ordered append and replay before the production custody decision. Stage 0016 uses the [acknowledgment coverage matrix](../../../../.agents/plans/kratos/phase/0016-recovery-failover/SPEC.md#acknowledgment-coverage) to qualify the approved profile, including commits whose success replies were lost.

The co-located journal handler describes the isolated protocol fixture. Production qualification uses the separate private journal deployment selected in ADR 0013. Verify the physical reach of B28 and the privileges shared at the account boundary. [Deployment isolation ADR 0013](0013-journal-deployment-isolation.md)

Build the isolated foundation, integrate Courier receipts, then qualify identity writes, session issuance/revocation and Courier enqueue/terminal dispositions together. Verify identical append retry, pending outboxes, per-page grants and independent usable keys/checkpoints. Record the activation generation and earliest covered checkpoint. Earlier pilot receipts keep their original guarantee. Select the provider, protected key mechanism, custodian, fault model and retention windows in the qualified release. [Binding matrix](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#journal) · [Journal foundation](../../../../.agents/plans/kratos/delivery/implementation-tasks.md#task-journal-foundation) · [Journal qualification](../../../../.agents/plans/kratos/delivery/implementation-tasks.md#task-journal)
