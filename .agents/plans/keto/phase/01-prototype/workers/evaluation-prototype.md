# Keto Evaluation · PROTOTYPE specification

**Status** · Proposed phase contract. **Deployment** · Indexed SQLite component and private split-owner evaluation fixture, each with its own corpus.

[Production Worker](../../../../../../docs/src/keto/workers/evaluation.md) · [Feature track](../../../delivery/index.md#task-evaluation) · [Roadmap](../../../delivery/implementation-roadmap.md#prototype) · [Temporary work](../../../delivery/transitional-work.md)

## Scope and entrypoints

Run the pinned reactor as a bounded private service or a qualified owner-local evaluator, using exact request-bound scoped snapshot bytes.

**Wasm placement.** At K07, after the pinned PoC oracle, use local workerd to compare fresh and prepared execution of the same artifact and list/mutation policies. Use at most two prepared slots per isolate and recycle each after 256 completed evaluations as the experimental defaults. Build a fresh reader and invocation identity per call. [Wasm assessment](../../../../../../docs/src/keto/wasm-assessment/index.md#evaluation) · [Phase handoff](../../../delivery/implementation-roadmap.md#wasm-prototype) · [Benchmark protocol](../../../../../../docs/src/keto/wasm-assessment/split-admin-benchmark.md) · [Capacity #208](https://github.com/aRustyDev/MaPi/issues/208) · [Latency #291](https://github.com/aRustyDev/MaPi/issues/291)

## Dependencies and entry criteria

Reuse the closed SQLite OPL comparison for the pinned policy. On the indexed graph path, test row and byte budgets including legacy oversized tuples before materialization. On the split Admin path, bind the owner's nonce, action and snapshot to the reply. Keep the two test results attributable to their actual readers. [OPL #205](https://github.com/aRustyDev/MaPi/issues/205) · [Indexed reader #263](https://github.com/aRustyDev/MaPi/issues/263)

Enter this phase after the preceding stage's relevant proof, candidate provenance and selected runtime are recorded. Local fixture evidence and hosted evidence remain separately attributable. For an early-stage role implemented inside an existing owner or harness, the role describes responsibility rather than a separate deployment. All deployed Workers follow the scoped observability and privacy requirements. [Observability](../../../../../../docs/src/keto/observability.md)

## Exit criteria

Supported direct, team, nested and policy-rewrite cases match pinned oracle; policy mismatch, invalid proof, timeout or evaluation error including negation fails closed.

**Wasm evidence.** Pass the local corpus in both modes, including alternating policies/projects with overlapping IDs, calls 255–258 on each slot, stale callbacks, traps, bounded failures and failure under negation. Join the K08/K09 owner fixtures for held-create, keyed replay and roster restart before handing the pair to MVP. [K07 case SPEC](../../../../../../docs/src/keto/wasm-assessment/k07-fixture-spec.md)

Record repository revision, actual source and Worker/Wasm artifact digests, policy, schema and migration identity, effective config and bindings, synthetic scope, commands and observed results. Link exact evidence to the existing W/F/C issue criteria. An unsupported clause, unknown outcome or mismatched candidate remains open.

## Temporary components and retirement

Keep fault evaluator and oracle in test scope. Retire any private test proxy from the selected serving composition after negative access checks.

Consult the transition register for per-resource ownership and readback. Preserve product audits, receipts and required recovery evidence through their applicable retention and retry horizons. [Transition register](../../../delivery/transitional-work.md)
