# Keto Evaluation · MVP specification

**Status** · Proposed phase contract. **Deployment** · Private, storage-free evaluator Worker reached on the owner's `MAPI_KETO_EVALUATOR` binding.

[Production Worker](../../../../../../docs/src/keto/workers/evaluation.md) · [Feature track](../../../delivery/index.md#task-evaluation) · [Roadmap](../../../delivery/implementation-roadmap.md#mvp) · [Temporary work](../../../delivery/transitional-work.md)

## Scope and entrypoints

The pinned private evaluator serves the selected Admin owner's bounded projection over its service binding.

**Wasm placement.** At K19, qualify each mode on its own pinned split Admin assembly after local correctness, K13–K18 and the release owner's staging hold checks. Run three matched pairs in A/B, B/A, A/B order with five minutes warmup and five minutes measured per arm, then D3 independently on each eligible arm. [Wasm assessment](../../../../../../docs/src/keto/wasm-assessment/index.md#evaluation) · [Phase handoff](../../../delivery/implementation-roadmap.md#wasm-mvp) · [Benchmark protocol](../../../../../../docs/src/keto/wasm-assessment/split-admin-benchmark.md) · [Capacity #208](https://github.com/aRustyDev/MaPi/issues/208) · [Latency #291](https://github.com/aRustyDev/MaPi/issues/291)

## Dependencies and entry criteria

The ordinary split assembly calls `POST /check` with `nonce`, `binding` and serialized `snapshot`. The evaluator bounds the request at 70 KiB, checks its binding to principal, route and action, and returns a digest and decision. Pinned-list requests also receive the policy digest. Record owner/evaluator versions, Wasm digests and fixed policies. The projected v1 RPC requires a separate compatibility test before either side switches. [Evaluator source](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/experiments/keto-sqlite-do/owner-snapshot/evaluator-worker.mjs)

Enter this phase after the preceding stage's relevant proof, candidate provenance and selected runtime are recorded. Local fixture evidence and hosted evidence remain separately attributable. For an early-stage role implemented inside an existing owner or harness, the role describes responsibility rather than a separate deployment. All deployed Workers follow the scoped observability and privacy requirements. [Observability](../../../../../../docs/src/keto/observability.md)

## Exit criteria

Qualify allow, deny, unavailable and stale proof with the normal client. The owner must match the reply and replay the current projection at the protected read or commit. Verify empty 503 on a scoped evaluator fault while the matched healthy control still authorizes. Measure evaluator under qualifying contention.

**Wasm evidence.** Require correctness in both modes. Across three valid pairs, prepared must improve confirmed Admin binding p95 by at least 20% in at least two, with median paired client p95 regression at most 10% for each list/create/delete/control class. Require the prepared arm's qualifying D3 verdict, including point p95 ≤125 ms, acknowledged-write p95 ≤400 ms and isolate headroom ≥25%. Retain fresh on insufficient benefit. Record missing prerequisites as blocked and insufficient measurements as inconclusive. [K18 collector SPEC](../../../../../../docs/src/keto/wasm-assessment/k18-collector-spec.md) · [K19 staging runbook](../../../../../../docs/src/keto/wasm-assessment/k19-staging-runbook.md) · [Readiness audit](../../../../../../docs/reports/keto/k19-staging-readiness/index.md)

Record repository revision, actual source and Worker/Wasm artifact digests, policy, schema and migration identity, effective config and bindings, synthetic scope, commands and observed results. Link exact evidence to the existing W/F/C issue criteria. An unsupported clause, unknown outcome or mismatched candidate remains open.

## Temporary components and retirement

Stop fault wrappers and tails, restore the ordinary evaluator binding and verify its version. Retain local fault/oracle suites and redacted deployed evidence.

Consult the transition register for per-resource ownership and readback. Preserve product audits, receipts and required recovery evidence through their applicable retention and retry horizons. [Transition register](../../../delivery/transitional-work.md)
