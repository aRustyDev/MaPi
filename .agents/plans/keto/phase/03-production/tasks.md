# Keto Production tasks

- [K21 · Qualify journal custody, genesis and the append capability](../../delivery-roadmap/issue-tasks.md#task-k21). For the journal candidate, verify the independently administered backend, scoped append/lookup, separate seal/replay identities and genesis for a populated owner.
- [K22 · Gate strong success and outbox release on journal acceptance](../../delivery-roadmap/issue-tasks.md#task-k22). For the journal candidate, co-commit the effect, audit, receipt, outbox, pending redo and serving fence before exact append and owner settlement. A replicated-primary candidate uses the whole-transaction durability gate in the [Production SPEC](spec.md#acceptance).
- [K23 · Qualify compatible evaluator versions for policy activation](../../delivery-roadmap/issue-tasks.md#task-k23). Reader-compatible old and candidate policy/ABI releases and a measured rollback envelope.
- [K24 · Bootstrap held routing and automate scoped policy jobs](../../delivery-roadmap/issue-tasks.md#task-k24). Private Routing and administrative capabilities, closed bootstrap and resumable per-scope activation.
- [K25 · Define archive coverage and enable the accepted outbox](../../delivery-roadmap/issue-tasks.md#task-k25). A scoped outbox/relay, stable logical event reference, exact owner export read/confirm methods and a coverage decision for pre-outbox MVP audits. Project Authority owns the source transaction and export API.
- [K26 · Verify immutable archive bytes and settle each Queue item](../../delivery-roadmap/issue-tasks.md#task-k26). A private consumer using the exact owner export, immutable R2 object, confirmation and per-message acknowledgment.
- [K27 · Authorize and reconcile DLQ redrive](../../delivery-roadmap/issue-tasks.md#task-k27). A scoped approved operator job that looks up the original unresolved event before re-enqueue.
- [K28 · Transfer a consistent checkpoint and restore it under hold](../../delivery-roadmap/issue-tasks.md#task-k28). A bounded signed manifest, protected checkpoint transfer or verified provider-native restore, stable Recovery job and restricted candidate owner restore.
- [K29 · Prove an acknowledged revoke survives primary loss](../../delivery-roadmap/issue-tasks.md#task-k29). Lose the primary before its local fence. Verify independent exclusion and the accepted point, then perform a timed restore against the external witness.
- [K30 · Rehearse stateful transfer and reconciled reversal](../../delivery-roadmap/issue-tasks.md#task-k30). A scoped forward and reverse handoff with old/new namespace, epoch, generation, policy and migration readback.
- [K31 · Qualify public routes, cohort selection and fallback](../../delivery-roadmap/issue-tasks.md#task-k31). An approved routing manifest and two compatible same-environment bindings on a protected Stage composition.
- [K32 · Qualify observability and retention-aware cleanup across all five roles](../../delivery-roadmap/issue-tasks.md#task-k32). The release inventory, alarm ownership and cross-role evidence packet for actual serving and rollback scripts.
- [K33 · Repeat the capacity gate with strong acknowledgments enabled](../../delivery-roadmap/issue-tasks.md#task-k33). A benchmark report for the exact release with its candidate durability path enabled and isolated dependency-fault controls for separate runs.
- [K34 · Package release evidence and record the promotion decision](../../delivery-roadmap/issue-tasks.md#task-k34). A signed-off profile, rollback disposition, named operational and key custodians, and the exact release manifest with links to each gate.
- [K36 · Qualify mixed versions and binding privileges on the release pair](../../delivery-roadmap/issue-tasks.md#task-k36). A caller/reader matrix for the previous and candidate releases in the same environment, including actual named entrypoints, version/size/time limits and rollback eligibility.
- [K37 · Recover accepted Control jobs and completed lifecycle steps](../../delivery-roadmap/issue-tasks.md#task-k37). A protected custody record for each acknowledgment class listing surviving record, writer, reader, numeric retention, historical key custodian, replay, covered loss, approved RPO/RTO and maximum supported restore age.
- [K38 · Decide the supported backend for wider Admin delivery](../../delivery-roadmap/issue-tasks.md#task-k38). The feasibility report and adoption ADR linked to the port and Admin trackers, with the selected profile, evidence gaps and delivery disposition.

**K32/K34 retirement and custody evidence.** Each creating or rollback window supplies its inventory, authorized operator and independent readback. Use K36 to clear live reader references and K37 to verify restore and retention coverage before physical expiry. Reconcile unresolved originals under hold. K38 owns any alternate provider residue or retirement. [Cleanup creation, dependencies and acceptance](../../delivery/transitional-work.md#cleanup-production)

## ADR qualification tasks

Select the candidate before its durability and load drills. Hold each new capability until its own evidence and decision owner are recorded. Each task extends its linked K task. Record the candidate, scoped result and evidence with the issue owner. [Approval readiness and decision order](../../../../../docs/reports/keto/adr-approval-readiness.md)

<a id="qualify-profile"></a>
### Choose the candidate for wider qualification

**Qualification owner** · @aRustyDev with runtime and authorization maintainers. **Parent work** · [K38](../../delivery-roadmap/issue-tasks.md#task-k38). **Decisions** · [ADR 0006](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0006).

**Exit criteria.** Use the five-engineer-day #149 comparison for create/delete/list against the native path. Publish scoped semantics, persistence and restart findings for the PostgreSQL comparison or its precise failure, and record #140/#148 disposition for the selected profile. Name maintainers, approved workload/budgets, licensing and upkeep. Select candidate, narrower scope or hold. The final #150 adoption disposition also consumes the loss and strong-load results. The comparison may start in private MVP.

**Issues** · [#149](https://github.com/aRustyDev/MaPi/issues/149) · [#150](https://github.com/aRustyDev/MaPi/issues/150) · [#140](https://github.com/aRustyDev/MaPi/issues/140) · [#148](https://github.com/aRustyDev/MaPi/issues/148).

<a id="qualify-journal"></a>
### Qualify the independent journal or whole-transaction primary

**Qualification owner** · Storage lead with Security and Project Authority. **Parent work** · [K21](../../delivery-roadmap/issue-tasks.md#task-k21), [K22](../../delivery-roadmap/issue-tasks.md#task-k22). **Decisions** · [ADR 0001](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0001), [ADR 0006](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0006), [ADR 0008](../../../../../docs/src/adrs/keto/0008-scoped-terminal-mutation-receipts.md#remaining-qualification).

**Exit criteria.** For the selected backend, document the primary, surviving store, failure domains, administrator and key/deletion grants. Prove genesis on a populated graph, expected-head append, exact lookup after reply loss, exclusion of a retired generation, no publication before verified owner settlement, and measured sizes, latency and cost. A replicated-primary alternative must preserve the entire protected transaction on failover. Reuse the accepted-history plan for its backend-specific proof.

**Issues** · [#209](https://github.com/aRustyDev/MaPi/issues/209) · [#150](https://github.com/aRustyDev/MaPi/issues/150) · [#206](https://github.com/aRustyDev/MaPi/issues/206).

<a id="qualify-custody"></a>
### Recover Control acceptance and prove independent custody

**Qualification owner** · Control lead with Security and independent recovery custodian. **Parent work** · [K24](../../delivery-roadmap/issue-tasks.md#task-k24), [K37](../../delivery-roadmap/issue-tasks.md#task-k37). **Decisions** · [ADR 0004](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0004).

**Exit criteria.** Approve named principals and alternates and the record, writer/reader, retention, key, RPO/RTO and restore age for each job/step/hold class. Read back actual grants; split deployment if serving or its deployer can unilaterally seal, recover, delete or reopen. Lose Control before and after an applied step. Restore original intent, approvals, job ID and exactly one effect. Reject retired writer and stale rotation receipt. Require independent reopening, and keep the affected graph held if a witness or key is missing.

**Issues** · [#209](https://github.com/aRustyDev/MaPi/issues/209) · [#210](https://github.com/aRustyDev/MaPi/issues/210) · [#188](https://github.com/aRustyDev/MaPi/issues/188).

<a id="qualify-restore"></a>
### Witness abrupt project loss and fenced reversal

**Qualification owner** · Recovery lead with Project Authority and Product. **Parent work** · [K28](../../delivery-roadmap/issue-tasks.md#task-k28), [K29](../../delivery-roadmap/issue-tasks.md#task-k29), [K30](../../delivery-roadmap/issue-tasks.md#task-k30). **Decisions** · [ADR 0001](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0001), [ADR 0002](../../../../../docs/src/adrs/keto/0002-closed-graph-and-revision-coverage.md#remaining-qualification), [ADR 0004](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0004), [ADR 0008](../../../../../docs/src/adrs/keto/0008-scoped-terminal-mutation-receipts.md#remaining-qualification), [ADR 0009](../../../../../docs/src/adrs/keto/0009-live-roster-continuation.md#remaining-qualification).

**Exit criteria.** Lose the primary before its local fence, seal the independent head and replay an older checkpoint. Witness post-base 201, effective/no-op 202, 204, an unkeyed effect and supported dependency writers. Verify original receipt/audit/outbox, fresh deny, healthy neighbor and no delayed old-writer effect. Exercise missing history/key and bases at and beyond approved age. Product, Security and Operations sign numeric objectives and a maximum restore age ≤ the shortest verified history, receipt, tombstone, hold and key window minus recovery, retry and clock margin. Hold on a gap even within that age. Measure RTO from detection through authorized reopening. On separate same-epoch transfer and reversal preserve keyed replay, reject the old cursor and verify signing-key rotation.

**Issues** · [#209](https://github.com/aRustyDev/MaPi/issues/209) · [#210](https://github.com/aRustyDev/MaPi/issues/210) · [#188](https://github.com/aRustyDev/MaPi/issues/188) · [#206](https://github.com/aRustyDev/MaPi/issues/206) · [#207](https://github.com/aRustyDev/MaPi/issues/207).

<a id="qualify-archive"></a>
### Prove archive cut-in, redelivery and sink rebuild

**Qualification owner** · Product audit owner with Audit Delivery and Security. **Parent work** · [K25](../../delivery-roadmap/issue-tasks.md#task-k25), [K26](../../delivery-roadmap/issue-tasks.md#task-k26), [K27](../../delivery-roadmap/issue-tasks.md#task-k27). **Decisions** · [ADR 0005](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0005).

**Exit criteria.** Approve purpose, field list, readers, signed per-scope watermark, source/sink/key retention, hold/deletion and sink-loss RPO/RTO. Compare the last pre-cutover and first covered records, enforce the accepted-outbox barrier, verify actual bytes before confirming/acking duplicates across handoff, quarantine mismatches, and redrive only the approved original. Rebuild the oldest covered event after sink loss and prove holds prevent premature deletion. If backfill is requested, approve an interval and run it twice with identical IDs/digests before promising that coverage.

**Issues** · [#63](https://github.com/aRustyDev/MaPi/issues/63) · [#100](https://github.com/aRustyDev/MaPi/issues/100) · [#101](https://github.com/aRustyDev/MaPi/issues/101) · [#102](https://github.com/aRustyDev/MaPi/issues/102).

<a id="qualify-public-route"></a>
### Qualify native Admin on public Ingress

**Qualification owner** · MaPi Ingress release owner with Identity. **Parent work** · [K31](../../delivery-roadmap/issue-tasks.md#task-k31). **Decisions** · [ADR 0007](../../../../../docs/src/adrs/keto/0007-native-admin-admission.md#remaining-qualification), [ADR 0010](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0010).

**Exit criteria.** Pin the approved host/method aliases, session authority, generated codecs, same-environment binding and cohort/fallback. Run the real client for authorized, denied, foreign-scope, CSRF, malformed and unavailable cases. Verify owner reauthentication, concealed denial, 500 rollback/503 unavailable, zero unauthorized effects, and zero public routes to private capabilities.

**Issues** · [#61](https://github.com/aRustyDev/MaPi/issues/61) · [#148](https://github.com/aRustyDev/MaPi/issues/148) · [#185](https://github.com/aRustyDev/MaPi/issues/185).

<a id="qualify-release-pair"></a>
### Qualify mixed-version policies, readers and state moves

**Qualification owner** · MaPi release owner with private Worker owners. **Parent work** · [K23](../../delivery-roadmap/issue-tasks.md#task-k23), [K36](../../delivery-roadmap/issue-tasks.md#task-k36), [K30](../../delivery-roadmap/issue-tasks.md#task-k30). **Decisions** · [ADR 0010](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0010), [ADR 0002](../../../../../docs/src/adrs/keto/0002-closed-graph-and-revision-coverage.md#remaining-qualification).

**Exit criteria.** On the actual previous/candidate pair cover HTTP-to-RPC transition, exact proof bytes, dual policy digests, native codecs, retained receipts, Queue/DLQ messages, pending history and sleeping Workflow steps in both supported directions. Prove per-scope policy rollback at a new revision, stale writer rejection, same-environment fallback and reconciliation after new writes. Hold or roll forward on incompatible state. Read back drained slots and retained readers/keys before retiring rollback access.

**Issues** · [#185](https://github.com/aRustyDev/MaPi/issues/185) · [#210](https://github.com/aRustyDev/MaPi/issues/210) · [#211](https://github.com/aRustyDev/MaPi/issues/211).

<a id="qualify-monitor"></a>
### Qualify alert delivery, privacy and retirement

**Qualification owner** · Observability lead with Security, Release and on-call owners. **Parent work** · [K32](../../delivery-roadmap/issue-tasks.md#task-k32). **Decisions** · [ADR 0011](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0011).

**Exit criteria.** Approve sampling, numeric retention and holds separately for diagnostic R2; verify bucket permissions, expiry and redaction for active and rollback scripts. Exercise each alert with its staging test, query, named recipient, mitigation and clearing evidence. Remove the export selection and separately suppress two monitor heartbeats. Require distinct independent notifications and verified recovery. Retire temporary tails only after ordinary coverage is restored.

**Issues** · [#208](https://github.com/aRustyDev/MaPi/issues/208) · [#211](https://github.com/aRustyDev/MaPi/issues/211).

<a id="qualify-machine"></a>
### Order the machine dispatch and both revocations

**Qualification owner** · MaPi protected-resource owner and Keto policy owner jointly, with Talos and Security. **Parent work** · [K31](../../delivery-roadmap/issue-tasks.md#task-k31), [K36](../../delivery-roadmap/issue-tasks.md#task-k36). **Decisions** · [ADR 0003](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0003).

**Exit criteria.** When enrolling this route, identify all policy writers, pin the dedicated caller, audience, principal/action/resource and exact resource-owner/Talos/Keto versions. Keep raw keys out of Keto and telemetry. Witness both policy-revoke/dispatch orderings on held requests with valid keys, plus independent key revoke/expiry, lost fence reply, restart, foreign scope and unavailability. Require zero rejected handler starts/effects and a healthy neighbor. Measure dispatch and revoke-ack latency/availability against signed budgets. Hand results to Talos W-005/W-006 if the private integration enrolls sooner.

**Issues** · [#199](https://github.com/aRustyDev/MaPi/issues/199) · [#130](https://github.com/aRustyDev/MaPi/issues/130) · [#198](https://github.com/aRustyDev/MaPi/issues/198) · [#205](https://github.com/aRustyDev/MaPi/issues/205).

<a id="qualify-adoption"></a>
### Decide wider adoption and release scope

**Qualification owner** · @aRustyDev for adoption, with Release, Product, Storage and Security. **Parent work** · [K33](../../delivery-roadmap/issue-tasks.md#task-k33), [K34](../../delivery-roadmap/issue-tasks.md#task-k34), [K38](../../delivery-roadmap/issue-tasks.md#task-k38). **Decisions** · [ADR 0006](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0006), [ADR 0001](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0001), [ADR 0002](../../../../../docs/src/adrs/keto/0002-closed-graph-and-revision-coverage.md#remaining-qualification).

**Exit criteria.** Run the same qualifying workload with the actual durability mechanism enabled. Compare to MVP throughput, p95 and headroom, measure pending-age, cost and cold-project isolation during faults. Reconcile recovery, scope, compatibility, monitoring, custody, cleanup and any enabled archive/machine evidence. Require named signatories and alternates for all enabled roles, custody and release authority. Record approved scope, narrower go or no-go in #150, with exact manifest and owners. Record the separate application cutover disposition under #189.

**Issues** · [#150](https://github.com/aRustyDev/MaPi/issues/150) · [#187](https://github.com/aRustyDev/MaPi/issues/187) · [#188](https://github.com/aRustyDev/MaPi/issues/188) · [#189](https://github.com/aRustyDev/MaPi/issues/189) · [#211](https://github.com/aRustyDev/MaPi/issues/211).

[Phase exit criteria](plan.md#exit-criteria) · [Task dependencies and acceptance evidence](../../delivery-roadmap/issue-tasks.md) · [Stage specifications](../../delivery/worker-specs.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For Production, verify service objectives, continuous monitoring, incident recovery, rollback and retention on the selected build. Apply this to each selected role before sign-off. See [Keto OBS-v1](../../observability.md#task-observe).
