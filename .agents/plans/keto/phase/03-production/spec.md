# Keto Production specification

Qualify the proposed five-role target, its versioned bindings and event paths, durable audit delivery, independently durable recovery, fenced cutover and reversal, observability, custody and approved retention. Production adoption and the supported storage envelope require a recorded disposition under [ADR 0006 and #150](../../adrs/0006-wider-delivery-profile.md). The synthetic indexed SQLite selection governs Prototype and private-staging MVP. [Project storage decision](../../../../../docs/src/adrs/keto/private-staging.md)

**Audit Delivery.** Export the committed audit through the outbox, queue and sink with replay-safe settlement. [Worker specification](../../../../../docs/src/keto/workers/audit-delivery.md)

**Control.** Bind approved operator actions and independent fencing evidence to the current authority generation. For a journal-backed candidate, bind the accepted-history receipts to that generation as well. [Worker specification](../../../../../docs/src/keto/workers/control.md)

**Evaluation.** Evaluate the pinned scoped graph within its policy, resource and time limits. [Worker specification](../../../../../docs/src/keto/workers/evaluation.md)

**Ingress.** Admit the authenticated product action and bind its project and resource scope. [Worker specification](../../../../../docs/src/keto/workers/ingress.md)

**Project Authority.** Recheck the decision at the owning transaction, commit audit and receipts, and fence stale writers. [Worker specification](../../../../../docs/src/keto/workers/project-authority.md)

**Optional private machine route.** The proposed credential-free PointCheck binding and durable MaPi dispatch fence apply only to the enrolled project-status route. Keep both bindings disabled pending joint MaPi/Keto approval and exact-candidate qualification, including both revoke/dispatch orderings and the separate Talos key-revoke and expiry controls. [PointCheck and dispatch contract](../../../../../docs/src/keto/service-contracts.md#machine-pointcheck-and-dispatch-fence) · [Keto ADR 0003](../../adrs/0003-machine-point-check-trust-boundary.md#recommendation-for-approval)

## Acceptance

Pass the older-backup W-008 drill with loss before local fencing and the candidate's production durability path enabled. Run the same durability path during D3. In both profiles verify zero lost witnessed operations against the proposed scope, exact receipt and audit reconciliation, fresh revoke denial, old-writer exclusion and reopening within the approved objective. [Primary-loss drill](../../adrs/0001-acknowledged-writes-and-primary-loss.md#gate-primary-loss) · [Loss before fencing](../../adrs/0001-acknowledged-writes-and-primary-loss.md#gate-loss-before-fencing)

| Candidate durability mechanism | Additional evidence required |
| --- | --- |
| SQLite with independent ordered journal | Exercise the synchronous append or exact lookup, independently sealed head, owner release watermark and production barrier during D3. Restore through the sealed head from an older checkpoint. |
| Qualified synchronously replicated primary | Exercise the synchronous durability setting on every writer during D3. Prove that the surviving commit and failover timeline cover the whole protected transaction, including grant effect, revision, eligible receipt, product audit and outbox. Restore the older base through the independently verified terminal commit position using compatible retained WAL where applicable. |

Pass separate loss of accepted Control jobs and applied steps, fenced W-009 forward/reverse handoff, Queue settlement, and the Stage mixed-version, alert, rollback and cleanup checks. Record the selected mechanism, fault boundary, named custodians, supported restore age and approved objectives for the actual configuration. Candidate qualification supplies evidence for the adoption decision. Serving waits for the recorded approval. [Cutover gate](../../delivery/index.md#gate-cutover) · [Export gate](../../delivery/index.md#gate-audit)

[Qualification tasks](tasks.md) · [Phase plan](plan.md) · [Workstream specification](../../SPEC.md) · [Delivery contracts](../../delivery/index.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For Production, verify service objectives, continuous monitoring, incident recovery, rollback and retention on the selected build. Apply this to each selected role before sign-off. See [Keto OBS-v1](../../observability.md#task-observe).
