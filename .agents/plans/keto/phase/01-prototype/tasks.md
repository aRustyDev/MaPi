# Keto Prototype tasks

- [K06 · Bind a private product request to its authenticated project](../../delivery-roadmap/issue-tasks.md#task-k06). Private admission fixtures for one bounded Admin action with native session, project selector, origin and write CSRF evidence.
- [K07 · Prove the exact owner/evaluator request under failure](../../delivery-roadmap/issue-tasks.md#task-k07). A versioned bounded projection and proof corpus for the selected owner/evaluator pair.
- [K08 · Make authorization and grant settlement atomic at the owner](../../delivery-roadmap/issue-tasks.md#task-k08). A final native authorization check, monotonic revision guard and scoped receipt at the write transaction.
- [K09 · Return an authorized first roster page](../../delivery-roadmap/issue-tasks.md#task-k09). An ordered first-page fixture read through the current owner and private evaluator.
- [K10 · Bind the source audit and proposed export identity to the effect](../../delivery-roadmap/issue-tasks.md#task-k10). Owner-side source audit, eligible receipt and immutable event identity fixtures for a committed effect and privacy no-op.
- [K11 · Exercise scoped lifecycle steps and fencing manually](../../delivery-roadmap/issue-tasks.md#task-k11). A restricted fixture for pause, fence, status, verify and separately approved reopen under stable operation IDs.
- [K12 · Model journal interruption independently of the owner](../../delivery-roadmap/issue-tasks.md#task-k12). An independent synthetic journal/reader that models the local pending ordinal, append receipt, seal and release.
- [K35 · Verify the promoted private package after removing fixture access](../../delivery-roadmap/issue-tasks.md#task-k35). The fixture-free package digest, selected private configuration and negative probe results for the entrypoints that will serve the MVP.

**K06–K12 fixture closeout and K35 promotion readback.** Register and reconcile held effects and simulator jobs in their creating windows. Withdraw fixture trust and inspection or fault access. At K35 compare the exact build and bindings and verify that ordinary product callers cannot invoke fixture controls before K13 consumes it. [Cleanup creation, dependencies and acceptance](../../delivery/transitional-work.md#cleanup-prototype)

## ADR qualification tasks

These contract and simulator tasks establish what the private package can claim when it enters MVP. Each task extends its linked K task. Record the candidate, scoped result and evidence with the issue owner. [Approval readiness and decision order](../../../../../docs/reports/keto/adr-approval-readiness.md)

<a id="qualify-graph-readers"></a>
### Qualify expanded graph inputs one reader at a time

**Qualification owner** · Evaluation lead with Project Authority. **Parent work** · [K07](../../delivery-roadmap/issue-tasks.md#task-k07). **Decisions** · [ADR 0002](../../../../../docs/src/adrs/keto/0002-closed-graph-and-revision-coverage.md#remaining-qualification).

**Exit criteria.** List each action’s writers, shared inputs, monotonic revision and final expiry check. Compare the selected reader with the native oracle across expiry-at-commit, catalog and tuple-to-userset changes, a held allow across change-and-revert, and failure inside negation. Require zero protected effects on stale or unavailable views. Independently check pre-materialization byte limits on indexed reads, the split-owner projection caps and cancellation through each claimed binding. Record unsupported inputs as excluded.

**Issues** · [#358](https://github.com/aRustyDev/MaPi/issues/358) · [#263](https://github.com/aRustyDev/MaPi/issues/263) · [#346](https://github.com/aRustyDev/MaPi/issues/346) · [#205](https://github.com/aRustyDev/MaPi/issues/205).

<a id="qualify-admin-contract"></a>
### Pin and qualify the private caller contract

**Qualification owner** · MaPi API and identity leads with the project owner. **Parent work** · [K06](../../delivery-roadmap/issue-tasks.md#task-k06). **Decisions** · [ADR 0007](../../../../../docs/src/adrs/keto/0007-native-admin-admission.md#remaining-qualification).

**Exit criteria.** Pin the route/credential/origin matrix and native codecs. Reject forged selectors, absent or revoked sessions, missing or invalid CSRF and disallowed origins and cross-tenant handles on two projects with overlapping IDs. Show unchanged assignments, receipts and audits on rejection. Identify the selected session authority and the evidence required for any additional credential mode.

**Issues** · [#146](https://github.com/aRustyDev/MaPi/issues/146) · [#129](https://github.com/aRustyDev/MaPi/issues/129) · [#67](https://github.com/aRustyDev/MaPi/issues/67) · [#148](https://github.com/aRustyDev/MaPi/issues/148).

<a id="qualify-receipt-format"></a>
### Freeze receipt identity and late-key semantics

**Qualification owner** · Project Authority lead with Admin API and data custodian. **Parent work** · [K08](../../delivery-roadmap/issue-tasks.md#task-k08). **Decisions** · [ADR 0008](../../../../../docs/src/adrs/keto/0008-scoped-terminal-mutation-receipts.md#remaining-qualification).

**Exit criteria.** Publish canonical byte vectors and scope keys for create/delete, eligible no-op and unkeyed transport ambiguity. Agree on TTL, tombstone/retry horizon, disclosure and behavior after expiry. Through the owner show same-key exact replay, changed-input conflict, fresh caller authorization and zero effects on known rollback. Define how operations are investigated when an unkeyed response is lost.

**Issues** · [#206](https://github.com/aRustyDev/MaPi/issues/206) · [#67](https://github.com/aRustyDev/MaPi/issues/67).

<a id="qualify-roster-client"></a>
### Pin the roster and client restart contract

**Qualification owner** · Admin client owner with Project Authority. **Parent work** · [K09](../../delivery-roadmap/issue-tasks.md#task-k09). **Decisions** · [ADR 0009](../../../../../docs/src/adrs/keto/0009-live-roster-continuation.md#remaining-qualification).

**Exit criteria.** Agree on deterministic ordering and tie-breaker, viewer/filter/limit binding, token confidentiality, TTL, signing-key overlap and churn budget. Fixture demonstrates an authorized empty page, concealed denial and distinct handling of an invalid token and a valid obsolete continuation.

**Issues** · [#207](https://github.com/aRustyDev/MaPi/issues/207) · [#72](https://github.com/aRustyDev/MaPi/issues/72).

<a id="qualify-model-hold"></a>
### Model control intent and scoped holds

**Qualification owner** · Control lead with the identity owner. **Parent work** · [K11](../../delivery-roadmap/issue-tasks.md#task-k11). **Decisions** · [ADR 0004](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0004).

**Exit criteria.** Record immutable intent, approval, expected generation and step receipt on a synthetic project. Duplicate or lost step reply yields one effect, and an old writer or unrelated caller cannot reopen the project. Define how a rotation receipt binds the replacement credential generation to this job. Keep actual key material at the identity owner.

**Issues** · [#130](https://github.com/aRustyDev/MaPi/issues/130) · [#210](https://github.com/aRustyDev/MaPi/issues/210).

<a id="qualify-model-history"></a>
### Prove the pending-write protocol in the simulator

**Qualification owner** · Project Authority lead with Control. **Parent work** · [K12](../../delivery-roadmap/issue-tasks.md#task-k12). **Decisions** · [ADR 0001](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0001).

**Exit criteria.** Interrupt after local commit and again after independent acceptance before reply. Require zero protected reads, receipt disclosures or publications while pending, one acceptance for an exact retry, and a held scope for a conflict, gap or sealed writer. Retain the counterexample and remediation if any path escapes. This qualifies the model only.

**Issues** · [#206](https://github.com/aRustyDev/MaPi/issues/206) · [#209](https://github.com/aRustyDev/MaPi/issues/209).

<a id="qualify-package"></a>
### Verify the fixture-free private release package

**Qualification owner** · MaPi Ingress release owner. **Parent work** · [K35](../../delivery-roadmap/issue-tasks.md#task-k35). **Decisions** · [ADR 0010](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0010).

**Exit criteria.** Read back pinned schema, policy, native codecs, script/bindings, namespace and migration lineage. Remove seed/reset, fault, inspector and test approval access. Demonstrate normal allow/deny and negative probes on the actual promotion package. Preserve its digest for MVP K13.

**Issues** · [#148](https://github.com/aRustyDev/MaPi/issues/148) · [#185](https://github.com/aRustyDev/MaPi/issues/185).

[Phase exit criteria](plan.md#exit-criteria) · [Task dependencies and acceptance evidence](../../delivery-roadmap/issue-tasks.md) · [Stage specifications](../../delivery/worker-specs.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For Prototype, verify the active Worker and binding paths on an isolated deployment before exit. Keep non-serving fixtures explicitly scoped. Apply this to each selected role before sign-off. See [Keto OBS-v1](../../observability.md#task-observe).
