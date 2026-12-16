# Keto PoC tasks

- [K01 · Pin the reproducible fixture and policy](../../delivery-roadmap/issue-tasks.md#task-k01). A fixture manifest with source, native oracle and Wasm digests, policy, toolchain, SQLite schema and scope. The harness supplies setup at this stage.
- [K02 · Capture the synthetic client’s wire oracle](../../delivery-roadmap/issue-tasks.md#task-k02). A replayable native client corpus for the declared SQLite comparison profile.
- [K03 · Replay the pinned policy against native and local graphs](../../delivery-roadmap/issue-tasks.md#task-k03). A direct and nested comparison on one bounded graph, with corresponding denied and foreign-scope inputs.
- [K04 · Witness the first fresh decision after revoke](../../delivery-roadmap/issue-tasks.md#task-k04). A synthetic SQLite graph mutation, rollback and same-store restart fixture.
- [K05 · Record synthetic mutation evidence at the fixture](../../delivery-roadmap/issue-tasks.md#task-k05). A fixture witness distinguishing the committed mutation, a known rollback and what audit data the fixture actually exposes. Delivery is deferred.

**K01–K05 closeout in the local evidence window.** Record per-run state separately from reusable builds. After the restart witness, verify both child exits, closed listeners and run-directory disposition on success, setup failure and interruption. Retain the pinned regression corpus and redacted witness. [Cleanup creation, dependencies and acceptance](../../delivery/transitional-work.md#cleanup-poc)

## ADR qualification tasks

Capture first-request order and agree on safe diagnostic fields before the first Worker deployment. Each task extends its linked K task. Record the candidate, scoped result and evidence with the issue owner. [Approval readiness and decision order](../../../../../docs/reports/keto/adr-approval-readiness.md)

<a id="qualify-immediate-check"></a>
### Witness the first candidate check

**Qualification owner** · Project Authority fixture owner. **Parent work** · [K04](../../delivery-roadmap/issue-tasks.md#task-k04). **Decisions** · [ADR 0002](../../../../../docs/src/adrs/keto/0002-closed-graph-and-revision-coverage.md#remaining-qualification).

**Exit criteria.** Send the candidate check immediately after its acknowledged revoke, then query the native oracle. Require denial on the first attempt, an unchanged neighboring graph and the same result after retained-store restart. Preserve the request order and the pinned policy in the fixture report.

**Issues** · [#252](https://github.com/aRustyDev/MaPi/issues/252) · [#204](https://github.com/aRustyDev/MaPi/issues/204).

<a id="qualify-telemetry-fields"></a>
### Define the safe diagnostic event

**Qualification owner** · Observability lead with Security. **Parent work** · [K01](../../delivery-roadmap/issue-tasks.md#task-k01). **Decisions** · [ADR 0011](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0011).

**Exit criteria.** Approve the synthetic field allowlist, forbidden fields and low-cardinality metric labels. Exercise a denial and a sanitized error locally. Inspect the samples for credentials, raw URLs, principal IDs, graph data and exception text. Carry the reviewed schema to the first deployed Worker for live readback.

**Issues** · [#208](https://github.com/aRustyDev/MaPi/issues/208) · [#211](https://github.com/aRustyDev/MaPi/issues/211).

[Phase exit criteria](plan.md#exit-criteria) · [Task dependencies and acceptance evidence](../../delivery-roadmap/issue-tasks.md) · [Stage specifications](../../delivery/worker-specs.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For PoC, capture local operation, denial and recovery evidence. Require deployed telemetry if hosted. Apply this to each selected role before sign-off. See [Keto OBS-v1](../../observability.md#task-observe).
