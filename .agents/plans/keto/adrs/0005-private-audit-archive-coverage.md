# ADR 0005 · Private business audit archive coverage

**Status** · Open question. **Decision lead** · Proposed Product audit owner and Security data custodian, with Project Authority and Audit Delivery responsible for evidence. A named policy approver is open. **Needed before** · Enabling the private archive producer for approved scopes.

## Recommendation for approval

**Recommended decision.** Begin private export at a signed activation watermark per scope and dataset epoch. Keep earlier native audits under their existing policy. Admit historical backfill only under a separately approved interval, purpose and reconstruction plan. The cut-in gives an auditor a precise first covered event.

**First gate.** Production · private business archive activation. MVP K16 verifies source audits independently. K25 needs accepted outbox rows from K22 and an approved coverage start. K26 settlement, K27 redrive, retention-aware cleanup at K32 and the archive claim at K34 depend on this decision.

**Evidence for approval.** Product audit and Security custody should approve fields, readers, source/sink/key retention, deletion holds and the sink-loss recovery objective. Reconcile the last pre-cutover and first covered records on a populated owner. Restore a missing object within the promised horizon, then replay a confirmed duplicate across handoff. Require one matching object, matching owner confirmation before broker settlement and quarantine for divergent bytes. Demonstrate the hold prevents premature deletion.

[K16](../delivery-roadmap/issue-tasks.md#task-k16) · [K25](../delivery-roadmap/issue-tasks.md#task-k25) · [K26](../delivery-roadmap/issue-tasks.md#task-k26) · [K27](../delivery-roadmap/issue-tasks.md#task-k27) · [K32](../delivery-roadmap/issue-tasks.md#task-k32)

## Context

Private-staging MVP retains the native product audit at the owner. The planned production outbox uses a stable logical reference and immutable allowlisted export bytes, then obtains owner confirmation after verifying the sink. A populated owner may contain product audits from before outbox activation. Tenant-visible audit retention and generic queue controls already have their own trackers. The private archive needs a decision on coverage, access, retention and sink-loss recovery. Applying the tenant-visible duration by analogy would leave replay and deletion guarantees undefined. [Outbox contract](../../../../docs/src/keto/service-contracts.md#jobs-approvals-and-outbox-settlement) · [Archive acknowledgment and recovery](../../../../docs/src/keto/stateful-release.md#acknowledgment-barriers) · [Transition inventory](../delivery/transitional-work.md#mvp-to-production)

## Options

| Option | Trade-off |
| --- | --- |
| Start at a signed per-scope activation watermark. Preserve prior owner audits under their existing policy. | Cleanest provenance and smallest new data exposure. Consumers need the explicit coverage start when reading the archive. |
| Backfill a defined eligible historical interval using a deterministic event identity and the same approved format and read/confirm path. | Increases continuity. Requires source completeness, purpose approval, dedup across the boundary, an isolated capacity budget and a way to detect irreproducible historical records. |
| Defer private business export, retaining owner audit and reconciliation. | Preserves the existing native audit for the approved profile. The proposed archive capability and its recovery promise remain out of scope until the decision and tests pass. |

## Evidence to decide

Record per-scope audience and data fields, purpose, activation watermark and any historical interval, custody and read/export authority, numeric source/sink/key retention and purge/hold policy, sink-loss RPO/RTO, and immutable replay horizon. Keep diagnostic R2 and recovery artifacts on their respective policies. On a populated synthetic owner reconcile counts, IDs and exact bytes at both sides of the boundary. If backfill is chosen, run it twice and across handoff. Exercise sink-only loss, duplicate after confirmation, oldest retained replay and a deletion attempt under hold. After recomputing matching bytes and owner confirmation, settle the original reference. A gap in authorized source evidence stays open for the archive custodian.

[K16](../delivery-roadmap/issue-tasks.md#task-k16) · [K25](../delivery-roadmap/issue-tasks.md#task-k25) · [K26–K27](../delivery-roadmap/issue-tasks.md#task-k26) · [Owner audit #63](https://github.com/aRustyDev/MaPi/issues/63) · [Tenant-visible retention #100](https://github.com/aRustyDev/MaPi/issues/100) · [Export scope #101](https://github.com/aRustyDev/MaPi/issues/101) · [Outbox and Queue #102](https://github.com/aRustyDev/MaPi/issues/102)
