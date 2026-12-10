# Keto Control · POC specification

**Status** · Proposed phase contract. **Deployment** · Private operator and recovery capability; early stages use scoped fixtures and manual procedures.

[Production Worker](../../../../../../docs/src/keto/workers/control.md) · [Feature track](../../../delivery/index.md#task-control) · [Roadmap](../../../delivery/implementation-roadmap.md#poc) · [Temporary work](../../../delivery/transitional-work.md)

## Scope and entrypoints

Local fixture setup and teardown provide fixed policy and synthetic graph control; no separate Control deployment is required.

**Wasm placement.** Use fixture setup to select the immutable policy and record its digest and reactor identity. Keep graph creation, reset and teardown in the host harness. [Wasm assessment](../../../../../../docs/src/keto/wasm-assessment/index.md#control) · [Phase handoff](../../../delivery/implementation-roadmap.md#wasm-poc)

## Dependencies and entry criteria

Pinned policy, local test runner and disposable storage. Fixture-only graph selection and fault controls are restricted to loopback.

Start with the pinned local fixture and record its configuration and scope with the result. All deployed Workers follow the scoped observability and privacy requirements. [Observability](../../../../../../docs/src/keto/observability.md)

## Exit criteria

Record policy digest, source revision, compatibility date and fixture boundaries. A test reset cannot reach an unrelated graph; failed or unsupported decisions never produce an allow.

**Wasm evidence.** Read back the selected policy/artifact and isolate the reset to its declared graph. Carry the manifest into Prototype so both evaluator modes can use the same inputs.

Record repository revision, actual source and Worker/Wasm artifact digests, policy, schema and migration identity, effective config and bindings, synthetic scope, commands and observed results. Link exact evidence to the existing W/F/C issue criteria. An unsupported clause, unknown outcome or mismatched candidate remains open.

## Temporary components and retirement

Keep the reproducible harness; exclude fixture controls, seeded data and local secrets from the later serving package.

Consult the transition register for per-resource ownership and readback. Preserve product audits, receipts and required recovery evidence through their applicable retention and retry horizons. [Transition register](../../../delivery/transitional-work.md)
