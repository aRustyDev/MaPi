# Keto Evaluation · POC specification

**Status** · Proposed phase contract. **Deployment** · Private Keto policy evaluator; initially colocated in the fixture DO.

[Production Worker](../../../../../../docs/src/keto/workers/evaluation.md) · [Feature track](../../../delivery/index.md#task-evaluation) · [Roadmap](../../../delivery/implementation-roadmap.md#poc) · [Temporary work](../../../delivery/transitional-work.md)

## Scope and entrypoints

Pinned Go/Wasm Keto evaluator and OPL execute inside the synthetic graph DO.

**Wasm placement.** Establish the fresh Go/Wasm baseline on the pinned native SQLite policy corpus. Pin the module, policy, host adapter and snapshot limits with K01–K04 before a reactor-lifetime comparison. [Wasm assessment](../../../../../../docs/src/keto/wasm-assessment/index.md#evaluation) · [Phase handoff](../../../delivery/implementation-roadmap.md#wasm-poc)

## Dependencies and entry criteria

Pinned Keto source, policy, native SQLite oracle, bounded complete snapshot and isolated reactor. No separate production evaluator service is assumed.

Start with the pinned local fixture and record its configuration and scope with the result. All deployed Workers follow the scoped observability and privacy requirements. [Observability](../../../../../../docs/src/keto/observability.md)

## Exit criteria

The original two-route Worker and the broader native REST corpus have separate acceptance surfaces. Use the published SQLite corpus for route/SDK parity and retain the remaining PostgreSQL goldens on [#203](https://github.com/aRustyDev/MaPi/issues/203). Direct and nested allow/deny match the oracle; read failure returns unavailable and unsupported behavior is recorded with policy and artifact digests.

**Wasm evidence.** Produce paired native/candidate decisions for direct, nested, denied and failing-read cases. Record the first candidate check after revoke. Hand the vectors and digests to K07 for the local split Admin comparison.

Record repository revision, actual source and Worker/Wasm artifact digests, policy, schema and migration identity, effective config and bindings, synthetic scope, commands and observed results. Link exact evidence to the existing W/F/C issue criteria. An unsupported clause, unknown outcome or mismatched candidate remains open.

## Temporary components and retirement

Retain pinned oracle and regression fixture. Replace the full-graph adapter only when an approved successor matches the exercised cases and its limits are proven.

Consult the transition register for per-resource ownership and readback. Preserve product audits, receipts and required recovery evidence through their applicable retention and retry horizons. [Transition register](../../../delivery/transitional-work.md)
