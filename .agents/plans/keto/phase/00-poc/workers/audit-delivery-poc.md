# Keto Audit Delivery · POC specification

**Status** · Proposed phase contract. **Deployment** · Private asynchronous export capability; early stages use the owner audit.

[Production Worker](../../../../../../docs/src/keto/workers/audit-delivery.md) · [Feature track](../../../delivery/index.md#task-audit) · [Roadmap](../../../delivery/implementation-roadmap.md#poc) · [Temporary work](../../../delivery/transitional-work.md)

## Scope and entrypoints

The synthetic graph fixture observes mutation state. Audit Delivery has no deployable or Queue in this stage.

**Wasm placement.** The local observer checks effect and rollback in the host fixture. There is no independent audit encoder to compare at this stage. [Wasm assessment](../../../../../../docs/src/keto/wasm-assessment/index.md#audit-delivery) · [Phase handoff](../../../delivery/implementation-roadmap.md#wasm-poc)

## Dependencies and entry criteria

Local synthetic graph and owner transaction; inspect audit only if the fixture exposes it. No export acknowledgment is promised.

Start with the pinned local fixture and record its configuration and scope with the result. All deployed Workers follow the scoped observability and privacy requirements. [Observability](../../../../../../docs/src/keto/observability.md)

## Exit criteria

Record one committed effect and failed-batch rollback. Describe the observed audit surface explicitly and leave product audit qualification to the owner Prototype.

**Wasm evidence.** Retain the fixture's before/after mutation counts and scope. Identify product success-audit and private sink behavior as later qualification cases.

Record repository revision, actual source and Worker/Wasm artifact digests, policy, schema and migration identity, effective config and bindings, synthetic scope, commands and observed results. Link exact evidence to the existing W/F/C issue criteria. An unsupported clause, unknown outcome or mismatched candidate remains open.

## Temporary components and retirement

Keep synthetic regression and observation notes. Retire any fixture-only audit inspection binding from promoted configurations.

Consult the transition register for per-resource ownership and readback. Preserve product audits, receipts and required recovery evidence through their applicable retention and retry horizons. [Transition register](../../../delivery/transitional-work.md)
