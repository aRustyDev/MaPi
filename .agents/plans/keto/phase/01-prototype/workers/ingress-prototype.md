# Keto MaPi Ingress · PROTOTYPE specification

**Status** · Proposed phase contract. **Deployment** · Private admission through the native owner or a scoped loopback fixture.

[Production Worker](../../../../../../docs/src/keto/workers/ingress.md) · [Feature track](../../../delivery/index.md#task-scope) · [Roadmap](../../../delivery/implementation-roadmap.md#prototype) · [Temporary work](../../../delivery/transitional-work.md)

## Scope and entrypoints

Use the existing MaPi admission path or bounded loopback private caller to exercise the scoped owner and evaluator.

**Wasm placement.** Exercise the same private admission path for both local evaluator modes. Keep envelope checks and routing in the host and label any early returns before an evaluator call. [Wasm assessment](../../../../../../docs/src/keto/wasm-assessment/index.md#ingress) · [Phase handoff](../../../delivery/implementation-roadmap.md#wasm-prototype)

## Dependencies and entry criteria

Verified identity or synthetic equivalent, origin and project routing, private owner binding, and CSRF for cookie writes. The backend-neutral contract depends on the delegated and platform comparison in #66 and the grant semantics in #72. Pass allow, deny, unavailable, isolation and post-revoke cases on its test double. Hand those fixtures to the hosted client. [Adapter #146](https://github.com/aRustyDev/MaPi/issues/146)

Enter this phase after the preceding stage's relevant proof, candidate provenance and selected runtime are recorded. Local fixture evidence and hosted evidence remain separately attributable. For an early-stage role implemented inside an existing owner or harness, the role describes responsibility rather than a separate deployment. All deployed Workers follow the scoped observability and privacy requirements. [Observability](../../../../../../docs/src/keto/observability.md)

## Exit criteria

Foreign project, forged scope, missing credentials, stale owner and invalid CSRF are rejected before protected effects. Evaluator or owner outage cannot yield protected data.

**Wasm evidence.** Both modes preserve the declared status and disclosure behavior. Record dispatched calls and bypassed requests separately for subsequent timing.

Record repository revision, actual source and Worker/Wasm artifact digests, policy, schema and migration identity, effective config and bindings, synthetic scope, commands and observed results. Link exact evidence to the existing W/F/C issue criteria. An unsupported clause, unknown outcome or mismatched candidate remains open.

## Temporary components and retirement

Remove fixture-only entrypoints and bootstrap permissions from a promoted package. Preserve local race and scope tests.

Consult the transition register for per-resource ownership and readback. Preserve product audits, receipts and required recovery evidence through their applicable retention and retry horizons. [Transition register](../../../delivery/transitional-work.md)
