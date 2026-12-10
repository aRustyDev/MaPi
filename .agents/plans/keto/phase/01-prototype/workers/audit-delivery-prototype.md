# Keto Audit Delivery · PROTOTYPE specification

**Status** · Proposed phase contract. **Deployment** · Private asynchronous export capability; early stages use the owner audit.

[Production Worker](../../../../../../docs/src/keto/workers/audit-delivery.md) · [Feature track](../../../delivery/index.md#task-audit) · [Roadmap](../../../delivery/implementation-roadmap.md#prototype) · [Temporary work](../../../delivery/transitional-work.md)

## Scope and entrypoints

Product audit is written by the project owner in the same transaction as a real grant or revoke; export is a design/test lane.

**Wasm placement.** Use owner-side witnesses for the fresh/prepared correctness corpus. Pin canonical source event IDs and bytes for future encoder compatibility. Measure correctness at the source transaction boundary. [Wasm assessment](../../../../../../docs/src/keto/wasm-assessment/index.md#audit-delivery) · [Phase handoff](../../../delivery/implementation-roadmap.md#wasm-prototype)

## Dependencies and entry criteria

Authority transaction and restricted audit readback; versioned event identity can be developed on disposable synthetic data.

Enter this phase after the preceding stage's relevant proof, candidate provenance and selected runtime are recorded. Local fixture evidence and hosted evidence remain separately attributable. For an early-stage role implemented inside an existing owner or harness, the role describes responsibility rather than a separate deployment. All deployed Workers follow the scoped observability and privacy requirements. [Observability](../../../../../../docs/src/keto/observability.md)

## Exit criteria

Injected audit failure rolls back mutation; one successful effect produces one owner audit, denied or privacy no-op actions have no success audit. Pin proposed export bytes and IDs separately.

**Wasm evidence.** For both modes, verify one success audit per eligible effect and none for denial, rollback or privacy no-op. Keep export-byte fixtures as prospective vectors for D03.

Record repository revision, actual source and Worker/Wasm artifact digests, policy, schema and migration identity, effective config and bindings, synthetic scope, commands and observed results. Link exact evidence to the existing W/F/C issue criteria. An unsupported clause, unknown outcome or mismatched candidate remains open.

## Temporary components and retirement

Remove fixture-only audit inspectors and seeded events from promotion. Keep audit rollback and idempotency regressions.

Consult the transition register for per-resource ownership and readback. Preserve product audits, receipts and required recovery evidence through their applicable retention and retry horizons. [Transition register](../../../delivery/transitional-work.md)
