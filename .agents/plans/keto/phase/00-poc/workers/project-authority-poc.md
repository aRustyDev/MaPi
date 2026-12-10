# Keto Project Authority · POC specification

**Status** · Proposed phase contract. **Deployment** · Private scoped graph owner and transaction boundary.

[Production Worker](../../../../../../docs/src/keto/workers/project-authority.md) · [Feature track](../../../delivery/index.md#task-grants) · [Roadmap](../../../delivery/implementation-roadmap.md#poc) · [Temporary work](../../../delivery/transitional-work.md)

## Scope and entrypoints

Disposable SQLite-backed KetoGraph DO owns synthetic tuple batches and a complete bounded snapshot.

**Wasm placement.** Use the existing bounded SQLite snapshot to supply the pinned Go/OPL reactor. Keep transaction, graph revision and rollback in the fixture Owner. [Wasm assessment](../../../../../../docs/src/keto/wasm-assessment/index.md#project-authority) · [Phase handoff](../../../delivery/implementation-roadmap.md#wasm-poc)

## Dependencies and entry criteria

Loopback fixture, SQLite storage and pinned evaluator. Acknowledgment follows transactionSync and storage synchronization; test graph is capped at 100 tuples.

Start with the pinned local fixture and record its configuration and scope with the result. All deployed Workers follow the scoped observability and privacy requirements. [Observability](../../../../../../docs/src/keto/observability.md)

## Exit criteria

Grant, revoke and invalid mixed batch match the oracle; injected interruption rolls back; a fresh check denies after revoke and remains denied on restart while the adjacent graph remains intact.

**Wasm evidence.** Record graph size and snapshot bound with the fresh-reactor baseline. Verify atomic rollback, immediate denial after revoke and independent neighbor state.

Record repository revision, actual source and Worker/Wasm artifact digests, policy, schema and migration identity, effective config and bindings, synthetic scope, commands and observed results. Link exact evidence to the existing W/F/C issue criteria. An unsupported clause, unknown outcome or mismatched candidate remains open.

## Temporary components and retirement

Retire the compact tuple fixture and arbitrary graph selectors from the product path after its successor qualifies. Retain the isolated regression.

Consult the transition register for per-resource ownership and readback. Preserve product audits, receipts and required recovery evidence through their applicable retention and retry horizons. [Transition register](../../../delivery/transitional-work.md)
