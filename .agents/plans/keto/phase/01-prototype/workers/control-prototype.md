# Keto Control · PROTOTYPE specification

**Status** · Proposed phase contract. **Deployment** · Private operator and recovery capability; early stages use scoped fixtures and manual procedures.

[Production Worker](../../../../../../docs/src/keto/workers/control.md) · [Feature track](../../../delivery/index.md#task-control) · [Roadmap](../../../delivery/implementation-roadmap.md#prototype) · [Temporary work](../../../delivery/transitional-work.md)

## Scope and entrypoints

Use scoped manual owner commands. A separate proposed journal simulator supplies recovery design evidence for Production.

**Wasm placement.** Pin the two policy digests and serving artifact in the local fixture. Use host-controlled policy replacement and recovery after a failed preparation to test each evaluator mode. Keep lifecycle commands and the journal simulator scoped to their existing fixtures. [Wasm assessment](../../../../../../docs/src/keto/wasm-assessment/index.md#control) · [Phase handoff](../../../delivery/implementation-roadmap.md#wasm-prototype)

## Dependencies and entry criteria

Manual operations require a verified owner/fence, policy, synthetic operator identity and stable operation ID. The simulator also needs the proposed receipt and redo formats.

Enter this phase after the preceding stage's relevant proof, candidate provenance and selected runtime are recorded. Local fixture evidence and hosted evidence remain separately attributable. For an early-stage role implemented inside an existing owner or harness, the role describes responsibility rather than a separate deployment. All deployed Workers follow the scoped observability and privacy requirements. [Observability](../../../../../../docs/src/keto/observability.md)

## Exit criteria

Wrong policy, stale generation and duplicate command cannot advance authority. For the independent journal track, interrupt local commit, append, reply and seal. Prove recovery of the accepted prefix or a safe hold before advancing that track. Hosted Admin qualification can proceed independently.

**Wasm evidence.** An invalid replacement yields unavailable and zero protected effects. A later valid policy can start a clean reactor. Retain the fixture and digests with the local comparison.

Record repository revision, actual source and Worker/Wasm artifact digests, policy, schema and migration identity, effective config and bindings, synthetic scope, commands and observed results. Link exact evidence to the existing W/F/C issue criteria. An unsupported clause, unknown outcome or mismatched candidate remains open.

## Temporary components and retirement

Retain deterministic interruption tests and checkpoint fixtures. Remove arbitrary append controls, fake approver keys and simulator bindings from candidate deployments.

Consult the transition register for per-resource ownership and readback. Preserve product audits, receipts and required recovery evidence through their applicable retention and retry horizons. [Transition register](../../../delivery/transitional-work.md)
