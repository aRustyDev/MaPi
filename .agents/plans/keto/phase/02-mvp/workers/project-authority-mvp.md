# Keto Project Authority · MVP specification

**Status** · Proposed phase contract. **Deployment** · Private scoped graph owner and transaction boundary.

[Production Worker](../../../../../../docs/src/keto/workers/project-authority.md) · [Feature track](../../../delivery/index.md#task-grants) · [Roadmap](../../../delivery/implementation-roadmap.md#mvp) · [Temporary work](../../../delivery/transitional-work.md)

## Scope and entrypoints

The private Nextgen project owner owns grant, revoke, product audit, eligible keyed receipt, indexed list and revision-based continuation.

**Wasm placement.** Use the same Owner build, schema, seed and bounded projection for both staging arms. Time SQL, projection/copy and the actual binding round trip separately. Keep final revalidation and atomic grant, receipt and product-audit writes in the Owner. [Wasm assessment](../../../../../../docs/src/keto/wasm-assessment/index.md#project-authority) · [Phase handoff](../../../delivery/implementation-roadmap.md#wasm-mvp)

## Dependencies and entry criteria

Preserve `NEXTGEN_APPLICATION` and `PROJECT_REGISTRY`, SQLite migrations `v1`/`v2` and the observed schema 2. The split owner projects direct and team Admin grants. Each query is bounded at 100 rows and the serialized projection at 64 KiB. The 25,000-tuple D3 dataset belongs to the indexed graph lane. Exercise live expiry and projection overflow as unavailable. Expanding to expiry or catalog-derived grants requires parity with the native resolver. [Owner config](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/keto-admin/wrangler.split-staging.jsonc) · [Expansion #358](https://github.com/aRustyDev/MaPi/issues/358)

Enter this phase after the preceding stage's relevant proof, candidate provenance and selected runtime are recorded. Local fixture evidence and hosted evidence remain separately attributable. For an early-stage role implemented inside an existing owner or harness, the role describes responsibility rather than a separate deployment. All deployed Workers follow the scoped observability and privacy requirements. [Observability](../../../../../../docs/src/keto/observability.md)

## Exit criteria

On one candidate hold a create across acknowledged revoke and reject it with zero target effects; replay lost keyed create/delete after restart with one receipt and audit. Test conflict, rollback, per-page authorization, authorized empty and stale cursor restart. Run a grant-and-revert with the original actor still authorized. The old write must leave zero grants, audits and receipts, the old cursor must return typed 409 with zero rows, and a new key must succeed. Preserve monotonic revision and audit/receipt history while filtering revoked rows from the decision projection. [Local regression and merge](https://github.com/aRustyDev/MaPi/pull/586)

**Wasm evidence.** Each assembly must pass the integrated matrix and bounded-failure check before qualifying load. Preserve first denial after revoke, exact authorized replay and cursor restart, with no cross-project release or duplicate effect. Attribute point-control traffic to the reader it used.

Record repository revision, actual source and Worker/Wasm artifact digests, policy, schema and migration identity, effective config and bindings, synthetic scope, commands and observed results. Link exact evidence to the existing W/F/C issue criteria. An unsupported clause, unknown outcome or mismatched candidate remains open.

## Temporary components and retirement

Withdraw held-evaluator, storage and receipt fault controls after disarming. Preserve exact owner, schema, receipts and evidence; do not delete a shared synthetic namespace without its approved disposition.

Consult the transition register for per-resource ownership and readback. Preserve product audits, receipts and required recovery evidence through their applicable retention and retry horizons. [Transition register](../../../delivery/transitional-work.md)
