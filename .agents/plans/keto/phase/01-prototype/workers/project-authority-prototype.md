# Keto Project Authority · PROTOTYPE specification

**Status** · Proposed phase contract. **Deployment** · Private scoped graph owner and transaction boundary.

[Production Worker](../../../../../../docs/src/keto/workers/project-authority.md) · [Feature track](../../../delivery/index.md#task-grants) · [Roadmap](../../../delivery/implementation-roadmap.md#prototype) · [Temporary work](../../../delivery/transitional-work.md)

## Scope and entrypoints

Use the real project owner transaction to capture, evaluate and revalidate a scoped authorization view.

**Wasm placement.** For the K07 local pair, feed fresh and prepared reactors equivalent scoped inputs. At K08/K09 measure per-query rows, projection bytes, copies and binding time by list/create/delete. Keep protected revalidation, receipt matching and commits in the Owner. [Wasm assessment](../../../../../../docs/src/keto/wasm-assessment/index.md#project-authority) · [Phase handoff](../../../delivery/implementation-roadmap.md#wasm-prototype)

## Dependencies and entry criteria

Private evaluator, owner SQLite transaction and trusted project route. Native actor/session checks, covered revision, policy and current fence are required.

Enter this phase after the preceding stage's relevant proof, candidate provenance and selected runtime are recorded. Local fixture evidence and hosted evidence remain separately attributable. For an early-stage role implemented inside an existing owner or harness, the role describes responsibility rather than a separate deployment. All deployed Workers follow the scoped observability and privacy requirements. [Observability](../../../../../../docs/src/keto/observability.md)

## Exit criteria

Valid grant and revoke commit with product audit; injected failure rolls back both. Held stale proof and changed-then-reverted revision cannot commit. Eligible keyed retry resolves the original outcome after restart.

**Wasm evidence.** Both modes enforce the split reader's 100-row query and 64 KiB projection bounds. An overtaken proof or stale cursor releases no protected rows or effects. Preserve the Owner's expected receipts and revision evidence for MVP.

Record repository revision, actual source and Worker/Wasm artifact digests, policy, schema and migration identity, effective config and bindings, synthetic scope, commands and observed results. Link exact evidence to the existing W/F/C issue criteria. An unsupported clause, unknown outcome or mismatched candidate remains open.

## Temporary components and retirement

Retain race and rollback harnesses. Exclude fault headers and inspection capabilities from serving configs, preserve original owner namespace and migrations.

Consult the transition register for per-resource ownership and readback. Preserve product audits, receipts and required recovery evidence through their applicable retention and retry horizons. [Transition register](../../../delivery/transitional-work.md)
