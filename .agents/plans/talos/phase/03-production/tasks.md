# Talos Production tasks

Record the [protected window manifest](../../delivery/transitional-work.md#window-manifest-and-closeout) before allocating or changing resources. Close out each attempted evidence window below.

- [Establish project key custody and recovery contracts](../../delivery/implementation-tasks.md#task-custody). Cohort-scoped binding manifest and custody approvals, held-genesis bootstrap, epoch change receipts and retained-version inventory. Qualify canonical delta/manifest readers and recovery keys with the Recovery owner.
- [Prove independent seal and replacement](../../delivery/implementation-tasks.md#task-recovery). Independently scoped Control DO, encrypted immutable R2 redo and head, reserve/apply/seal/activate contract, snapshot/restore Workflows and primary-loss drill report.
- [Qualify Jobs and audit export](../../delivery/implementation-tasks.md#task-audit-jobs). Transactional outbox, `AuditEventV1`, source Queue, DLQ, private Jobs consumer and scoped audit R2 projection.
- [W-007 recovery gate](../../delivery/implementation-tasks.md#gate-recovery). Authenticated independent receipts, ordered state and key custody prove the supported primary-loss RPO/RTO and all negative cases. **Blocks** · Production reopening and release.
- [Rehearse four-Worker handoff and reversal](../../delivery/implementation-tasks.md#task-release). Exact four-Worker release manifest, staged namespace transfer and rollback rehearsal, on-call/alerts and artifact retirement record.
- [W-008 production disposition](../../delivery/implementation-tasks.md#gate-production). Each gate points to the exact artifact and scoped evidence, rollback owner and operating cohort. Record [#373](../../delivery/admin-tasks.md#task-admin-production-reconcile) if the cohort requires unattended operation, or name its manual reconciliation owner. Attach cleanup evidence or a retained-resource owner, reason and expiry. [Release issue #201](https://github.com/aRustyDev/MaPi/issues/201) **Blocks** · Four-Worker production release and the combined MaPi release decision.
- [Close out the replacement-primary drill](../../delivery/implementation-tasks.md#task-recovery-closeout). Attach independent resource readback or an explicit retained/open disposition for the original attempt, including failed runs.
- [Close out Jobs, handoff and reversal](../../delivery/implementation-tasks.md#task-release-closeout). Attach independent resource readback or an explicit retained/open disposition for the original attempt, including failed runs.

[Phase exit criteria](plan.md#exit-criteria) · [Task dependencies and acceptance evidence](../../delivery/implementation-tasks.md) · [Delivery tasks and gates](../../delivery/implementation-tasks.md#production)

<!-- OBS-v1 -->
## Worker observability acceptance

For Production, verify service objectives, continuous monitoring, incident recovery, rollback and retention on the selected build. Apply this to each selected role before sign-off. See [Talos OBS-v1](../../observability.md#task-observe).
