# Keto MaPi Ingress · POC specification

**Status** · Proposed phase contract. **Deployment** · Loopback HTTP fixture in local workerd.

[Production Worker](../../../../../../docs/src/keto/workers/ingress.md) · [Feature track](../../../delivery/index.md#task-scope) · [Roadmap](../../../delivery/implementation-roadmap.md#poc) · [Temporary work](../../../delivery/transitional-work.md)

## Scope and entrypoints

Loopback test caller exercises the two PoC routes on fixed synthetic graph selectors; no public deployment is implied.

**Wasm placement.** The loopback caller supplies the native/Worker wire comparison. Keep I01–I04 and I08 in the host and label the route and reader exercised by each fixture. [Wasm assessment](../../../../../../docs/src/keto/wasm-assessment/index.md#ingress) · [Phase handoff](../../../delivery/implementation-roadmap.md#wasm-poc)

## Dependencies and entry criteria

Pinned native oracle, isolated workerd and fixed synthetic identities. Exposes `POST /relation-tuples/check/openapi` and `PATCH /admin/relation-tuples` to the test runner. Evaluation and graph live in the same test object.

Start with the pinned local fixture and record its configuration and scope with the result. All deployed Workers follow the scoped observability and privacy requirements. [Observability](../../../../../../docs/src/keto/observability.md)

## Exit criteria

Native and candidate match declared check and mutation outcomes; two graph selectors remain isolated, invalid input cannot cause partial effects, and the first candidate check denies. The original comparison calls the oracle between the candidate's revoke and check. Capture a candidate-first trace before crediting the stricter timing case. [Timing #252](https://github.com/aRustyDev/MaPi/issues/252)

**Wasm evidence.** Preserve status/body and scope evidence for both fixed selectors. Attribute local client time to the full fixture path.

Record repository revision, actual source and Worker/Wasm artifact digests, policy, schema and migration identity, effective config and bindings, synthetic scope, commands and observed results. Link exact evidence to the existing W/F/C issue criteria. An unsupported clause, unknown outcome or mismatched candidate remains open.

## Temporary components and retirement

Fixed selectors and fault headers stay local. Keep test harness and redacted evidence; remove fixture-only inputs from any promoted package.

Consult the transition register for per-resource ownership and readback. Preserve product audits, receipts and required recovery evidence through their applicable retention and retry horizons. [Transition register](../../../delivery/transitional-work.md)
