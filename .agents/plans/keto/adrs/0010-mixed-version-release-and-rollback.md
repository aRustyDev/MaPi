# ADR 0010 · Decide when Keto releases can coexist and roll back

**Status** · Proposed, pending approval. **Proposed owners** · The MaPi Ingress release owner leads the decision with the Authority, Evaluation, Control and Audit Delivery owners for their retained contracts. Individual approvers remain open. **Scope** · MVP package promotion and Production code and policy release, cohort fallback and retained-state compatibility.

## Recommendation for approval

**Recommended decision.** Promote one manifest-pinned private composition for MVP. In Production, qualify each previous/candidate pair against the same active owner and ship compatible readers before producers. Pin cohort selection once at Ingress. Permit traffic-only fallback while the baseline supports committed state, receipt and cursor contracts, active policy, and retained messages and jobs. Otherwise hold the scope and reconcile through a forward revision or generation.

**First gate.** MVP entry · private package promotion. K35 and K13 need the manifest and private binding readback. K23 policy rollout, K31 cohort selection, K36 mixed-version qualification and K32 retirement use the production rule. K30 tests reversal after a state change and K34 consumes the verdict.

[K35](../delivery-roadmap/issue-tasks.md#task-k35) · [K13](../delivery-roadmap/issue-tasks.md#task-k13) · [K23](../delivery-roadmap/issue-tasks.md#task-k23) · [K31](../delivery-roadmap/issue-tasks.md#task-k31) · [K36](../delivery-roadmap/issue-tasks.md#task-k36) · [K32](../delivery-roadmap/issue-tasks.md#task-k32)

## Decision question and context

Which releases, policies and durable contract versions may share the active graph, and when is a traffic fallback safe? Commit-named scripts can point at incompatible state or outstanding work if the effective configuration and storage identity differ. The contract covers RPC, Queue and Workflow readers along with the generated product wire. [Contract evolution](../../../../docs/src/keto/service-contracts.md#contract-evolution-and-conformance) · [Ingress release](../../../../docs/src/keto/workers/ingress.md#stateful-release-rollback-and-cleanup) · [Runbook](../../../../docs/src/keto/stateful-release.md#promotion-rollback-and-cleanup)

## Proposed direction and alternatives

Use a manifest of the same-environment composition, exact versioned bindings, readers/writers, active digests and state identities. Ship compatible readers and Queue consumers before new producers. Probe policy readiness through Authority and activate a verified digest per graph. Pin Flagship selection once at enrolled Ingress, choose an approved compatible baseline on flag failure or return unavailable. Traffic rollback is eligible only while old readers, writers and policies can safely serve the same committed state and retained messages, receipts and jobs. After a state or policy change outside that envelope, hold, reconcile and advance revision or generation on reversal. Keep required readers and keys through verified drain and retention.

- Release one versioned composition at a time with a scoped maintenance hold. Coordination is simpler. Operational cost and unavailable time rise when rolling releases cannot overlap.
- Use an isolated shadow graph for compatibility observation. Its results complement same-owner qualification and cannot authorize a cohort on shared state.
- Qualify a forward-only release when the prior composition cannot read or safely write the new state. This gives up traffic-only fallback for that change.

<a id="gate-adr-0010"></a>

## Before approval

[Closure matrix · issues, evidence and owners](../delivery-roadmap/adr-closure-matrix.md#closure-0010)

- **Release manifest.** At K35/K13 record private fixture removal, deployed versions, named bindings, namespace and migration identities, policies and effective routes. Identify the selected and fallback compositions for each environment.
- **Staging evidence.** Exercise old callers against new readers and new callers against old readers on one active owner. Include native codecs, RPC, receipt replay, cursor continuation or typed restart, policy digests, queued and dead-lettered events, and sleeping Workflow instances. At K31/K36 test cohort stability, Flagship failure, rejection of retired writers and held scopes, and rollback after a committed write. Rehearse fencing and forward reconciliation when the earlier release cannot read or safely update current state.
- **Approval.** The Ingress release lead and private Worker owners record which pairs can coexist, which can take traffic back and which require forward repair. Show that readers and keys survive the drain, rollback and restore windows. Supply the verified active and rollback script list to K32 for coverage and slot-retirement readback. [Stateful release](../../../../docs/src/keto/stateful-release.md)

[K23](../delivery-roadmap/issue-tasks.md#task-k23) · [K31](../delivery-roadmap/issue-tasks.md#task-k31) · [K36](../delivery-roadmap/issue-tasks.md#task-k36) · [Route composition #61](https://github.com/aRustyDev/MaPi/issues/61) · [Wire release #185](https://github.com/aRustyDev/MaPi/issues/185) · [Handoff #211](https://github.com/aRustyDev/MaPi/issues/211) · [Control evidence and custody ADR](0004-control-evidence-and-custody.md)
