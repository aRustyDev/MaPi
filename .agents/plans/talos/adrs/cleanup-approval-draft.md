# Talos cleanup approval draft

**Status · Pending approval.** The values below are proposed. Complete the evidence and assignment checklists for the affected scope before recording a decision. Keep actual identities, account and resource identifiers, and raw evidence in the protected approval record or window manifest. Use redacted references in the roadmap and issue handoffs. [Cleanup decision tasks](../delivery-roadmap/index.md#cleanup-decision-tasks) · [Cleanup awareness review](../../../../docs/reports/talos/cleanup-awareness-review.md)

**Evidence review · December 8, 2026.** Checked boxes identify recorded evidence within the stated scope. Open boxes identify the named assignment, decision, fresh readback or new verification run still needed for the selected candidate and window. This review used existing repository evidence.

## 1. Telemetry retention · Pending approval

Expire redacted Logpush objects in private R2 after **30 days in Production** and **7 days in Stage and Dev**, from object creation. For raw captures made by Talos operators, use a separate **7-day default from the end of capture**. Keep the redacted qualification record through release acceptance and the rollback window. A named incident, legal, or qualification hold preserves scoped evidence with a custodian and review date. Confirm effective retention on the hosting account for provider-managed data. Cloudflare documents a seven-day default for Workers logs and traces. Authoritative lifecycle audit and recovery evidence follow their own custody rules. [Telemetry ADR](0017-independent-telemetry-and-diagnostic-archive.md) · [Cloudflare Observability retention](https://developers.cloudflare.com/observability/pricing/) · [R2 lifecycle and holds](https://developers.cloudflare.com/r2/buckets/bucket-locks/)

### Evidence checklist

- [x] Record the proposed diagnostic export fields, script allowlist requirement and per-environment R2 destination in the telemetry contract. [Telemetry and alert evaluation](../../../../docs/src/talos/stateful-release.md#sig-diagnostics)
- [x] Validate version and UTC-window attribution, sentinel redaction and monitor behavior with offline W-006-C and local fixtures. [Offline preflight results](../../../../docs/reports/talos/w-006-local-preflight.md#local-checks) · [Local monitor and redaction](../../../../docs/reports/talos/adr-contract-experiments.md#adr-0017-local-evidence)
- [ ] **Fresh readback and new hosted verification.** Before live W-006, record the exact Stage candidate and UTC window, script and field allowlists, redaction findings, and effective expiry and access for operator captures, provider diagnostics and the R2 archive. The recorded Woven readback found a deployment mismatch and `logpush=false` on all seven inspected held-profile Workers. Reconcile the serving pin and verify archive delivery, redaction and access on the selected Stage candidate. [Woven readback](../../../../docs/reports/talos/cloudflare-permissions-map.md#passed-reads-and-observed-gaps) · [W-006 preflight](../../../../docs/reports/talos/w-006-local-preflight.md#launch-prerequisites)
- [ ] **Named owners.** Record who can place and release each type of hold, the scope preserved, its review date and where the redacted qualification record will survive temporary access.
- [ ] **New hosted verification.** Before Production enablement, attach release-specific measurements of archive volume, delivery lag and cost for Security and cost review. Recent repository evidence covers local monitors and historical Stage measurements. [W-008 telemetry evidence gap](../../../../docs/reports/talos/adr-0014-0017-evidence/index.md#gate-0017-release)
- [ ] **New hosted verification.** Have the named independent observer verify in an isolated prefix that an eligible object expires, evidence under hold stays readable through authorized custody, and the withdrawn temporary reader loses access. The local memory-backed archive exercised missing delivery and clearing. [Local monitor limits](../../../../docs/reports/talos/adr-contract-experiments.md#adr-0017-local-evidence) · [Hosted telemetry tests](../../../../docs/reports/talos/cloudflare-permissions-map.md#staging-tests-required-for-effective-authority)

### Assignment and approval checklist

- [ ] **Named owners.** Name the Observability owner, archive custodian, Security reviewer, cost reviewer and independent observer in the protected record. [Open assignments](../../../../docs/reports/talos/w-006-local-preflight.md#launch-prerequisites)
- [ ] **Approval pending.** Record the Stage window owner's decision before live W-006-B/C and the named Production approver's decision before W-008 enablement. Record date, scope, effective periods and exceptions, and evidence references for each.

[Stage telemetry task](../delivery/implementation-tasks.md#task-telemetry-retention-stage) · [Production telemetry task](../delivery/implementation-tasks.md#task-telemetry-retention-production) · [W-006 · #199](https://github.com/aRustyDev/MaPi/issues/199) · [W-008 · #201](https://github.com/aRustyDev/MaPi/issues/201)

## 2. Recovery retention and restore age · Pending approval

Support restoring a verified checkpoint up to **30 days old**, measured from the UTC time it covers. Retain authenticated redo, acknowledgment receipts, cancellation tombstones and required key versions for **at least 45 days**. Keep each complete eligible checkpoint and its parts while it supports restore or rollback. Extend retention through live credentials, unsettled work, retries, rollback, audit or holds where they still depend on the evidence. Before pruning, verify a newer usable base and continuous readable evidence through the latest acknowledgment. A checkpoint outside the approved limit, a gap in the tail or a missing key keeps the affected project held. [Independent recovery ADR](0009-independent-recovery-and-one-writer-handoff.md) · [Acknowledgments and retention](../../../../docs/src/talos/recovery-protocol.md#acknowledgments-and-retention)

### Evidence checklist

- [x] Document the proposed 30-day maximum checkpoint age, 45-day evidence floor, single-primary-loss scope and per-class retention model as inputs to W-007-A. [Recovery protocol](../../../../docs/src/talos/recovery-protocol.md#acknowledgment-custody-and-retention)
- [x] Exercise negative restore cases in local models. A changed checkpoint, corrupt or missing tail, missing retained key or base older than modeled evidence left the affected project held. [Journal model](../../../../docs/reports/talos/tadr-03-local-qualification/index.md#gate-unverified-tail) · [Custody model](../../../../docs/reports/talos/adr-0015-evidence/index.md#run-custody)
- [x] Verify local retirement guards. The custody model required clear dependency inventories, elapsed modeled retention and separate Security authorization before removing a retired reference. [Retirement model and remaining rehearsal](../../../../docs/reports/talos/adr-0015-evidence/index.md#gate-0015-retirement)
- [ ] **Named owners and charter decision.** In W-007-A, record the proposed restore age, per-class evidence and key horizons, single-primary-loss fault scope, and authorized cohort in the drill charter after accepted W-006-D. The proposed limits supply inputs for this decision. [W-007-A charter gap](../../../../docs/reports/talos/tadr-03-local-qualification/index.md#gate-w007a-charter)
- [ ] **Fresh readback and new hosted verification.** In W-007-B, read back effective retention and hold settings on the selected stores. Verify the oldest eligible authenticated checkpoint, continuous tail, readable key versions and receipts through the newest acknowledgment.
- [ ] **New hosted verification.** Witness a replacement-primary restore on the selected stores. Verify **zero lost acknowledged access-affecting changes** and **verified reopening within 60 minutes** under the approved fault scope. Attach real fault-to-reopen timing and the independent receipt comparison. The local model supplies writer exclusion as an input and measures fixture runtime. [W-007-B drill gap](../../../../docs/reports/talos/tadr-03-local-qualification/index.md#gate-w007b-replacement)
- [ ] **New hosted verification.** Test a checkpoint just outside the approved drill limit, a missing tail and an unreadable key on the selected target. Verify each keeps the affected scope held. [Remaining qualification](../../../../docs/reports/talos/adr-0015-evidence/index.md#gate-0015-replacement)
- [ ] **Fresh readback and new hosted verification.** Before dependent pruning, verify a newer usable base, continued coverage, and clearance of each live reference, pending operation or hold. Carry the approved bounds into W-008 and test retained readers through reversal. [Handoff and retirement](../../../../docs/reports/talos/adr-0015-evidence/index.md#gate-0015-handoff)

### Assignment and approval checklist

- [ ] **Named owners.** Name the Recovery operator, Security key custodian, independent recovery reviewer, release owner and custody-policy approver in the protected record. [Charter and assignments](../../../../docs/reports/talos/adr-0015-evidence/index.md#gate-0015-charter)
- [ ] **Approval pending.** Record the release owner's approval or hold for the measured bounds, with date, scope, evidence and exceptions. Record any narrower proven limit in the W-007 result and W-008 handoff.

[W-007-A recovery policy task](../delivery/recovery-tasks.md#task-recovery-production-policy) · [W-007-B retention proof](../delivery/recovery-tasks.md#task-recovery-production-retention) · [Recovery · #200](https://github.com/aRustyDev/MaPi/issues/200) · [Handoff · #201](https://github.com/aRustyDev/MaPi/issues/201)

## 3. Hosted custodians and verifiers · Pending approval

### Named assignment checklist

Complete the applicable entries in the protected manifest before hosted changes begin. The permissions map records role templates and expressly leaves human assignment open. [Proposed credentials and assignments](../../../../docs/reports/talos/cloudflare-permissions-map.md#proposed-credential-inventory-for-review)

- [ ] **Named owners · Admin replay and admission.** Name the MaPi Owner custodian for identities and pending intents, the Authority custodian for Talos keys, the Keto custodian for permission fixtures, and an independent qualification reviewer with scoped owner-side and deployment readback.
- [ ] **Named owners · Capacity and telemetry.** Name the load writer for issued keys and grants, the Observability archive custodian for captures, and the W-006-C observer as independent verifier. Assign the observer separately from the load writer.
- [ ] **Named owners · Primary-loss drill and handoff.** Name the Recovery operator for target and hold, the Security custodian for retained keys, the release operator for routing and reversal, and an independent recovery reviewer with access to authenticated receipts and owning-system readback.
- [ ] **Named owners · Jobs export rehearsal.** Name the Jobs operator for consumer, Queue and DLQ, the Authority custodian for outbox, and an independent audit operator authorized to read the sink and attest the exact digest. The signed confirmation and gap-aware pruning fixtures are local. [Jobs hosted verification gap](../../../../docs/reports/talos/tadr-06-local-qualification/index.md#gate-w008a-drain)
- [ ] **Named owners · W-008 Admin reconciliation.** Name the manual reconciliation owner or attach the evidence qualifying unattended reconciliation for the selected cohort. [Unattended Admin · #373](https://github.com/aRustyDev/MaPi/issues/373)

### Evidence and approval checklist

- [x] Read deployment metadata, namespace ownership and private exposure for the seven inspected Woven held-profile Workers. The reader used the existing OAuth session. The check recorded version and binding-digest drift against the recorded candidates. [Woven inventory results and scope](../../../../docs/reports/talos/cloudflare-permissions-map.md#passed-reads-and-observed-gaps)
- [x] Locate historical hosted references for trusted Admin replay and for retirement of the compact and diagnostic load fixtures. The handoff ties these records to their recorded candidates and reports that the compact run missed capacity targets. [MVP evidence ledger](../refs/mvp-evidence.md)
- [ ] **Named owner and fresh readback.** For each window, record exact account, environment, candidate, authorized window and resource scope in the protected manifest. Have the qualification owner resolve the reported deployment drift and compare the selected pin before hosted work. [Hosted prerequisites](../../../../docs/reports/talos/w-006-local-preflight.md#launch-prerequisites)
- [ ] **Named owner and new hosted verification.** Verify each custodian's effective permissions to reconcile and retire only the assigned resources. Check target access, sibling denial and grant withdrawal using the designated credentials. Record grant expiry and who can recover authorized access after an interruption. [Staging authority tests](../../../../docs/reports/talos/cloudflare-permissions-map.md#staging-tests-required-for-effective-authority)
- [ ] **Named verifier and new hosted verification.** Verify each independent reviewer can read back the relevant settlement, retirement or retained evidence through the owning system under their own scope. Name who takes over an unresolved effect.
- [ ] **Approval and closeout pending.** Record window-owner approval of the named assignments before the hosted action. At closeout, attach independent readback or the retained or unresolved disposition with its owner and next review date.

[Hosted assignment task](../delivery/implementation-tasks.md#task-hosted-cleanup-custodians) · [Talos authority rules](../AUTH.md) · [Window manifest and closeout](../delivery/transitional-work.md#window-manifest-and-closeout) · [Interrupted cleanup · #558](https://github.com/aRustyDev/MaPi/issues/558)
