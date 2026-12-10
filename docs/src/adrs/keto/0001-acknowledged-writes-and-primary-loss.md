---
status: accepted
scope: D1-first development and synthetic staging qualification
qualification: open
date: 2026-12-08
---

# Keto ADR 0001 · Recover acknowledged writes after project primary loss

## Decision

On December 8, 2026, the project decision-maker approved D1 as the first accepted-history journal for development and staging qualification. A native binding lets the team develop the journal without provisioning a second database provider or rotating a PostgreSQL connection secret. Project Authority remains the sole product-state writer. Only the separately administered private journal Worker holds the raw D1 binding. Evaluate Neon hosted PostgreSQL if D1 fails the custody, capacity or recovery gates, or if the required failure boundary expands across providers. [Storage comparison and decision packet](../../keto/adr-0001-decision-packet.md)

For each protected mutation, the Owner commits the effect or privacy no-op, receipt when applicable, audit, outbox and pending redo together. It releases success and dependent reads or publication only after the journal durably accepts the exact redo and the Owner verifies the receipt. Replay uses the original operation and event identities, including an accepted append whose reply was lost. [Write and release protocol](../../../../.agents/plans/keto/adrs/0001-acknowledged-writes-and-primary-loss.md#dec-journal-barrier)

## Approved failure boundary

Qualify permanent loss or unreachability of **one active project Owner SQLite database** for a closed graph, including loss before local fencing and the later return of a stale Owner. The independent journal and latest head, decryptable checkpoint and redo, independent writer-exclusion authority, identity and historical keys must survive. Keep the logical dataset epoch and advance the physical writer generation. Account suspension, deletion or owner compromise, correlated DO/D1 provider or regional failure, and joint loss of required survivors are outside this recovery target. Hold the affected graph whenever the latest accepted point, exclusion of the old writer or completeness of replay cannot be proved.

## Approved custody roles

| Duty | Authority |
| --- | --- |
| Promise and retry | Product and the Admin owner own supported graph scope, receipt visibility and retry policy. The Project Authority identity gets scoped append and exact lookup. |
| Journal, checkpoints and historical keys | R8 Storage administers journal and checkpoint storage independently of the serving deployment. Security assigns independent key and seal custody. An approved recovery job gets bounded reads of the sealed range and time-limited decryption. |
| Restore and reopen | R7 requests the hold and restore. R8 verifies the manifest, seal and replay. A different authorized opener approves the successor after verification. |
| Purge, credentials and review | The data owner approves eligibility and release of holds. A separate maintenance principal performs deletion. R9 issues scoped credentials. R10 independently reviews redacted evidence with read-only access. |

For the staging candidate, record the named primary and alternate for each duty and verify effective privileges, including script deployment, binding changes, backup restore and key access. [Custody and required evidence](../../keto/adr-0001-decision-packet.md#approved-custody-roles)

## Approved retention and recovery targets

| Record or objective | Staging qualification requirement |
| --- | --- |
| Checkpoints and accepted history | Capture and verify a scoped checkpoint at least daily. Keep each checkpoint and manifest for at least **35 days from capture**. Keep contiguous redo, original receipts, tombstones and reconstructable audit/outbox for at least **35 days from acceptance**, including no-ops. Retain unresolved outbox sources until disposition. |
| Retry and generation evidence | Allow **72 hours from acceptance** for currently authorized exact keyed retry. Keep current genesis and head anchors for the active dataset lifetime. Keep live holds until release. Retain superseded seals, exclusion proofs, step receipts and reopen approvals for at least **35 days after supersession or closure**, longer while referenced. |
| Keys, codecs and witnesses | Keep required keys, verification roots and codecs usable until **seven days after the last dependent expiry**, longer under hold. Retain the restricted redacted witness and drill or incident dossier for **90 days after closure**, longer under hold. |
| Maximum restore age | **30 days at the recovery decision.** Reserve 72 hours for retry, one hour for recovery and one hour for clock uncertainty within the shortest verified 35-day evidence window. Require a compatible base and every ordinal from base + 1 through the independently sealed head. A gap, over-age base or unreadable key keeps the scope held. |
| Recovery point and time | **Zero acknowledged scoped mutations lost. At most 60 minutes from detection through successful post-reopen product probes**, including human verification and approval. A safe hold past the deadline misses the time objective. |

The 35-day recovery floor applies independently of the rolling 90-day tenant-visible audit read window. [Tenant-visible retention](../tenant-visible-audit-retention.md)

## Production release gate

Production strong acknowledgments remain disabled pending the **exact-candidate staging primary-loss drill (W-008 / K29)** and a separate production release decision. Lose the active Owner before fencing, restore from a pre-revoke base through the sealed head and compare against the independent client witness. Require zero lost acknowledgments or duplicate effects, original receipt/audit/outbox identities, fresh denial after revoke, rejection of the returning stale writer and isolation of a healthy neighboring graph. Exercise the oldest supported base and verify that incomplete evidence and an over-age base keep the scope held. Record the measured recovery time, effective custody grants and barrier-enabled D3 capacity for the same candidate. A failed or incomplete run keeps the gate closed. [Operator runbook](../../keto/primary-loss-drill/index.md) · [#209 evidence template](../../keto/primary-loss-drill/evidence-template.md) · [Staging drill and pass criteria](../../../../.agents/plans/keto/adrs/0001-acknowledged-writes-and-primary-loss.md#gate-primary-loss) · [Qualification plan](../../../../.agents/plans/keto/delivery/accepted-history-qualification.md) · [Primary-loss evidence #209](https://github.com/aRustyDev/MaPi/issues/209)
