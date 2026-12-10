# Keto Audit Delivery · MVP specification

**Status** · Proposed phase contract. **Deployment** · Private asynchronous export capability; early stages use the owner audit.

[Production Worker](../../../../../../docs/src/keto/workers/audit-delivery.md) · [Feature track](../../../delivery/index.md#task-audit) · [Roadmap](../../../delivery/implementation-roadmap.md#mvp) · [Temporary work](../../../delivery/transitional-work.md)

## Scope and entrypoints

The owner-committed product audit and restricted readback satisfy the private Admin MVP. Queue/R2 export fixtures can be prepared independently after the source event format is stable.

**Wasm placement.** The benchmark uses the existing private source-audit observer and owner-committed records. Keep any Queue/R2 preparation on its separate archive track. [Wasm assessment](../../../../../../docs/src/keto/wasm-assessment/index.md#audit-delivery) · [Phase handoff](../../../delivery/implementation-roadmap.md#wasm-mvp)

## Dependencies and entry criteria

Project Authority commit, native audit query and receipt observer. Isolated outbox/event fixtures may be prepared but are not on the MVP success path.

Enter this phase after the preceding stage's relevant proof, candidate provenance and selected runtime are recorded. Local fixture evidence and hosted evidence remain separately attributable. For an early-stage role implemented inside an existing owner or harness, the role describes responsibility rather than a separate deployment. All deployed Workers follow the scoped observability and privacy requirements. [Observability](../../../../../../docs/src/keto/observability.md)

## Exit criteria

Verify one durable success audit per actual create and revoke across retries and restart, with zero success audit on denied or rolled-back operations. Use the private receipt observer to distinguish resolved, duplicate and unresolved identifier creates. Each initial and replay reply is empty 202. An effective create has one success audit, and duplicate or unresolved no-ops leave grant and success-audit counts unchanged. [Hosted matrix](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-integrated-admin-ae4ac16.md#observed-matrix)

**Wasm evidence.** For both arms compare committed outcomes, stable IDs and counts across create, revoke, privacy no-op, retries and interruptions. A duplicate success audit or an audit for rejected work fails correctness.

Record repository revision, actual source and Worker/Wasm artifact digests, policy, schema and migration identity, effective config and bindings, synthetic scope, commands and observed results. Link exact evidence to the existing W/F/C issue criteria. An unsupported clause, unknown outcome or mismatched candidate remains open.

## Temporary components and retirement

Disarm audit fault triggers and stop observers after restoration. Remove isolated export resources only after draining and recording references. Retain owner audit and approved receipt history.

Consult the transition register for per-resource ownership and readback. Preserve product audits, receipts and required recovery evidence through their applicable retention and retry horizons. [Transition register](../../../delivery/transitional-work.md)
