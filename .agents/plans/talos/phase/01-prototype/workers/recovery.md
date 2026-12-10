# Talos Recovery · Prototype SPEC

**Prototype placement.** Recovery’s journal and failure semantics first need a design and disposable fixtures here. The standalone private Recovery Worker first appears at MVP for staging exercises.

[PoC](../../00-poc/workers/recovery.md) → **Prototype** → [MVP](../../02-mvp/workers/recovery.md) → [Production](../../../../../../docs/src/talos/workers/recovery.md)

## Stage contract

Move beyond PoC restart evidence by specifying how a project journal distinguishes applied, rejected, cancelled and still-uncertain operations. A missing journal row after a timeout cannot clear the owner barrier. Record the identity needed by a future independent seal, including the project, admitted writer/generation, nonce, canonical argument digest, expected sequence and prior head. Design checkpoint and redo fixtures containing redacted receipts, epoch references and terminal history.

## Callers, bindings and state

The MaPi Owner fixture holds the pending intent. Authority owns the only live project journal, audit and durable cancellation tombstone. An isolated recovery test driver can reconstruct a synthetic fixture, compare it to expected history and mark it held when evidence is missing. Keys in fixtures are disposable. A draft manifest carries key references only. No hosted Control, recovery bucket or Workflow is required for this variant. [Records and reply-loss transitions](../../../../../../docs/src/talos/recovery-protocol.md#settlement-and-reply-loss)

## Qualification for MVP

Demonstrate same-nonce resolution or continued hold after lost reply, restart and cancellation racing a delayed commit. Preserve the adjacent project’s state. For the MVP drill, provide reproducible canonical delta/manifest fixtures, distinct operator and writer scopes, and a case with a missing version. Record which outcomes depended on the original primary. Replacement-primary survival belongs to W-007.

[Delivery plan](../../../delivery/index.md#worker-specifications-by-stage) · [Feature matrix](../../../delivery/feature-tracks.md#key-custody-and-recovery) · [Owning task](../../../delivery/implementation-tasks.md#task-staging-recovery) · [Stage gate](../../../delivery/implementation-tasks.md#gate-prototype)
