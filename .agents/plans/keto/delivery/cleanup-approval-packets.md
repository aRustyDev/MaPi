# Keto cleanup and retention approval packets

Reviewed December 8, 2026 against Cloudflare product documentation, the recorded Woven allocations, and MaPi's audit and indexed staging decisions. The previous 45-day recovery evidence and seven-day keyed retry proposals conflicted with the ADR 0001 qualification proposal. Use 35 days of application recovery evidence and 72 hours of keyed retry for qualification. The 30-day maximum checkpoint age still requires measured recovery at that age. The revised diagnostics proposal applies the 30-day production window to exported records in private R2. [ADR 0001 retention proposal](../../../../docs/src/keto/adr-0001-decision-packet.md#retention-and-restore-age-proposal) · [Woven account readback](../../../../docs/reports/keto/cloudflare-permissions-map.md#woven-account-verification)

The 90-day tenant-visible audit read window and the indexed fixture retirement triggers are recorded MaPi decisions. Physical purge, the other proposed windows, and account-specific configuration still need their own validation or approval. Woven values come from the December 8 account readback. This review used published documentation and existing account evidence. [MaPi audit policy](../../../../docs/src/adrs/tenant-visible-audit-retention.md) · [Indexed fixture ADR 0015](../adrs/0015-indexed-fixture-lifecycle.md) · [Roadmap sign-offs](implementation-roadmap.md#cleanup-retention-signoffs) · [Cleanup review](../../../../docs/reports/keto/cleanup-awareness-review.md)

Use one decision record per packet and candidate. Enter the environment and scope, revision and artifact, policy and schema/migration versions, effective Worker configuration and data stores, evidence links, approved time values and the start of each clock. Name each accountable signatory, independent verifier and custodian or alternate where applicable. Record the decision, date, scope and any hold or exception with its owner and review deadline. Keep identifiers, resource lists and key references in the protected evidence packet. For a change to an approved window, recheck live dependencies and rollback and restore coverage before applying expiry. Record a proposal or a missing decision as open in the linked issue.

| Packet | Decision needed before |
| --- | --- |
| [PoC interruption](#packet-poc-interruption) | P4 and K04/K05 operational closeout |
| [Staging fixture disposition](#packet-staging-disposition) | K17 rehearsal before the K19 launch decision, and verified closeout for each occupied slot |
| [Project and Control recovery](#packet-recovery) | Strong acknowledgments, durable Control acceptance and reopening for the relevant loss profile |
| [Receipts, tombstones and cursors](#packet-receipts-cursors) | Expansion of the keyed replay and paging contract for the candidate |
| [Tenant-visible audit expiry](#packet-tenant-audit) | Acceptance of the #100 audit parity requirement |
| [Private archive and outbox](#packet-archive) | K25 private archive activation |
| [Diagnostic retention](#packet-diagnostics) | Qualification of the effective telemetry profile and K32/K34 release sign-off |
| [Rollback and reader retirement](#packet-rollback) | K36/K34 release-pair approval and subsequent retirement |

<a id="packet-poc-interruption"></a>
## PoC interruption and local teardown

**Decision requested.** Name a harness maintainer and a separate verifier. For the local oracle/workerd comparison, propose **10 seconds** from parent signal or observed setup failure for graceful child exit and **15 seconds total** to complete any forced exit and independently verify process and listener shutdown. Remove run-owned state at verified closeout. An abrupt kill that prevents closeout leaves the run incomplete. Reconcile recorded children, paths and dispatched work before reuse. Both timings are **new proposals** to validate on the supported local test profile. [PoC closeout](implementation-roadmap.md#cleanup-poc-interruption)

| Approver | Evidence needed |
| --- | --- |
| Project Authority | K04/K05 packet shows an ordinary run, a partial-setup failure, and separate parent-only SIGINT and SIGTERM runs, including dispatched work. The same-store restart witness precedes teardown on the ordinary run. Each run has a terminal outcome or an explicit unresolved disposition. |
| Harness maintainer and independent verifier | Timed shutdown transcript, process and listener readback for the oracle, Worker and inspector, and absence of the exact run-owned directory. A separate fixture and pinned regression inputs remain usable. The maintainer records the procedure for abrupt-kill leftovers and the verifier checks its scope. |

The proposed deadlines measure local process shutdown. Validate them on the supported workerd/Wrangler combinations and attach the local evidence to K04/K05. Use #277 as the indexed harness shutdown reference and #252 for candidate-first revoke timing. [Shutdown #277](https://github.com/aRustyDev/MaPi/issues/277) · [Timing #252](https://github.com/aRustyDev/MaPi/issues/252)

<a id="packet-staging-disposition"></a>
## Private-staging fixture disposition

**Decision requested.** Apply ADR 0015's event-based rules to the indexed fixtures. Keep the fixed smoke structure through both same-store phases and remove only the completed run's edges after reconciliation. Keep the four run-scoped indexed soak objects through persistence checks, evidence review and active holds. Propose a **7-day** inspection window only for isolated split Admin fixture data, measured from the last evidence capture, and a **24-hour** review deadline for unresolved residue from detection. Retire fixture-only access during closeout and revoke the teardown capability after readback. [Indexed fixture ADR 0015](../adrs/0015-indexed-fixture-lifecycle.md) · [Staging closeout](implementation-roadmap.md#cleanup-staging-disposition)

Track active owner state removal, scheduled work and backup expiry separately. SQLite Durable Object PITR can recover prior contents for up to 30 days. Verify that a restore applies fixture revocation and disposition before reopening, and record who can access residual recovery copies. [Durable Object SQLite PITR](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/#pitr-point-in-time-recovery-api)

| Approver | Evidence needed |
| --- | --- |
| Control and staging operator | K17 dry run and actual closeout manifest for success, abort, deferment and retry. Identify original and replacement fixtures separately, reconcile unknown writes by original key, disarm probes, restore ordinary bindings and versions and verify all 40 assertions through a fresh relay before releasing the slot. |
| Identity and data custodians | Independent readback of revoked or expired fixture access, secret references, pending alarms and exact project/registry/graph dispositions. Show that shared namespaces, ordinary keys, held receipts and unrelated fixtures survive. Exercise a disposable restore and prove fixture access stays withdrawn. Sign any retention exception with a trigger, expiry or next review. |
| Independent staging verifier and Sol | The verifier checks live allocation, fault/tail withdrawal and run-scoped readbacks. Sol reviews the K17 prerequisites with the same-assembly functional and bounded evidence for D3 hold-lift and signs the capacity verdict. Fixture disposition remains with the named custodians. |

Track integrated Admin and D3 windows separately from indexed fixtures. [Admin #148](https://github.com/aRustyDev/MaPi/issues/148) · [D3 #208](https://github.com/aRustyDev/MaPi/issues/208) · [Fixed smoke #244](https://github.com/aRustyDev/MaPi/issues/244) · [Indexed soak #290](https://github.com/aRustyDev/MaPi/issues/290)

<a id="packet-recovery"></a>
## Production project and Control recovery

**Decision requested.** Qualify project-primary loss with the ADR 0001 proposal of daily verified application checkpoints, **35 days minimum** of continuous evidence and a checkpoint age of at most **30 days**. The reserve is **72 hours** for keyed retry, **1 hour** for recovery and **1 hour** for clock uncertainty. At the proposed floor this leaves **31 days 22 hours** before the 30-day cap. Require complete accepted history through the independent sealed head and check actual record and key expiry at recovery time. [ADR 0001 retention proposal](../../../../docs/src/keto/adr-0001-decision-packet.md#retention-and-restore-age-proposal) · [Restore-age rule](../../../../docs/src/keto/stateful-release.md#maximum-restore-age-and-reopening)

Measure checkpoint age from the covered state watermark and proposed checkpoint retention from capture. Measure accepted redo, protected receipt, tombstone and audit/outbox recovery history from durable acceptance. Retain superseded seals, step receipts, and proof of hold release and writer exclusion for at least **35 days** after verified closure or supersession, and keep active records while needed. Under the ADR 0001 proposal, keep recovery keys and readers through the last dependent eligibility period plus **7 days** for held restore work, subject to longer holds. Verify that every eligible checkpoint remains reconstructable before its evidence expires.

**Cloudflare limit.** SQLite DO PITR reaches up to **30 days** into the same object's history. D1 Time Travel reaches **30 days on Paid** and **7 days on Free**. The 35-day floor requires verified exported checkpoints and application-owned retained history, including current independently attested evidence after any journal rewind. On D1 Paid, one accepted record/s for 35 days at 2,048 bytes per record uses about **6.19 GB** before indexes, overhead or other writers, against the **10 GB** per-database cap. Measure peak record size, retained holds, all writers, partition size and replay rate. Qualify the D1 candidate or compare Neon if the envelope or failure-domain separation fails. [DO PITR](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/#pitr-point-in-time-recovery-api) · [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) · [ADR 0001 sizing and provider comparison](../../../../docs/src/keto/adr-0001-decision-packet.md#why-start-with-d1)

- **Project-primary loss.** ADR 0001 proposes zero lost acknowledged scoped operations and verified reopening within **60 minutes** of detection. Keep the usable base and complete redo/seals, receipt and tombstone history, product audit and outbox reconstruction, independent holds, compatible codecs and readable key versions for the approved restore and replay horizon.
- **Control-store loss.** Keep the separate proposal of zero lost independently accepted intents and completed steps and verified recovery or resumption within **2 hours** of detection. Propose **35 days minimum** of independent Control evidence after terminal disposition or supersession. If also claiming a 30-day base for this profile, test it separately. With the 72-hour retry window, 2-hour recovery and 1-hour clock reserve, 35 days leaves **31 days 21 hours** of theoretical coverage. Woven's recorded finished-Workflow ceiling is **30 days**. Current new Paid instances default to **7 days**, and Free allows **3 days**. Keep job intent, approved step outcome, and hold evidence in independent application-owned records. Verify resumption or reconciliation by original logical job ID when native instance state has expired. Simultaneous store or key loss requires its own qualification. [Workflows limits](https://developers.cloudflare.com/workflows/reference/limits/) · [Woven finished-instance allocation](../../../../docs/reports/keto/cloudflare-permissions-map.md#woven-account-verification)

| Approver | Evidence needed |
| --- | --- |
| Product authority | Covered acknowledgment classes and loss profile, measured window and objectives, witness of exact outcomes and fresh revoke denial across an older base, and documented behavior under hold. Approve each promise and retention scope separately. |
| Security and independent custodians | Effective append/lookup, seal, replay, backup, purge and separate reopen privileges. Read back former writer exclusion and prove that historical keys and data survive loss. Name primary and alternate custodians. |
| Storage, Project Authority and Control | Verified base, sealed head and contiguous evidence on the selected provider. Read back actual account tiers, D1 partition and backup settings, Workflow success/error retention and external record writers. Test a lost primary before fencing, ambiguous append, and separately lost Control intent and applied step. Verify original IDs and exactly one effect after the native Workflow history expires. |
| Operations and Release | Time the normal daily base and oldest supported base from detection to verified reopening or resumption. Test a base beyond the cap, a missing or rewound tail and an unavailable key. In unverified cases preserve the surviving hold, fence reads and writes and verify the neighboring scope. Obtain separate authorization to reopen after reconciliation. |

Keep the affected promise unavailable while the evidence or custody approval is open. [Project-loss ADR 0001](../adrs/0001-acknowledged-writes-and-primary-loss.md#recommendation-for-approval) · [Control custody ADR 0004](../adrs/0004-control-evidence-and-custody.md#evidence-to-decide) · [K37](../delivery-roadmap/issue-tasks.md#task-k37) · [Recovery #209](https://github.com/aRustyDev/MaPi/issues/209) · [Assembled recovery #188](https://github.com/aRustyDev/MaPi/issues/188)

<a id="packet-receipts-cursors"></a>
## Mutation receipts, tombstones and roster cursors

**Decision requested.** Use ADR 0001's proposed **72 hours from scoped acceptance** for authorized exact keyed responses. Retain restricted reconstruction copies and tombstones under the **35-day** application evidence proposal, with longer holds and live dependencies protected. Reject known expired keys without a new effect. Establish how retired keys are distinguished from unused keys before promising rejection beyond the retained index. Leave unresolved or unkeyed operations for scoped reconciliation. Keep the draft **15-minute** cursor TTL and **30-minute minimum** verification-key overlap after its last issuance. Extend overlap for approved reader dependencies, reauthorize each page and restart when view or authority changes. [ADR 0001 retention proposal](../../../../docs/src/keto/adr-0001-decision-packet.md#retention-and-restore-age-proposal) · [Receipt ADR 0008](../adrs/0008-scoped-terminal-mutation-receipts.md#before-approval) · [Cursor ADR 0009](../adrs/0009-live-roster-continuation.md#before-approval)

| Approver | Evidence needed |
| --- | --- |
| MaPi Admin API and client owners | Exact eligible results at the replay boundary, expired-key behavior, and permitted recovery when the client loses the response. Paging tests cover expiry, typed restart, authorization loss, ordered complete results and the restart rate under churn. |
| Project Authority | Same-key, changed-body, foreign scope, lost reply, restart and same-epoch handoff tests. At receipt and tombstone retirement prove duplicate prevention within the approved window. Verify cursor rotation and graph or policy changes against the previous and current readers. |
| Data custodian and Security | Confirm separate public and recovery access, actual historical key availability after rotation, and the inventory that prevents retirement while supported retries, restores or active holds still require a record or key. Exercise the oldest version on both sides of the signed cursor rollover and prove retention survives a restore. |

[Receipt replay #206](https://github.com/aRustyDev/MaPi/issues/206) · [Roster continuation #207](https://github.com/aRustyDev/MaPi/issues/207) · [Recovery #209](https://github.com/aRustyDev/MaPi/issues/209)

<a id="packet-tenant-audit"></a>
## Tenant-visible product audit expiry

**Decision requested.** Enforce the published rolling **90 days from event commit** in tenant list and detail reads, including after restore and when the cleanup alarm runs late. Keep **24 hours after eligibility** as a proposed operational target for removing eligible, unheld rows from the active owner. Preserve separately authorized recovery and reconciliation evidence. [Project retention decision](../../../../docs/src/adrs/tenant-visible-audit-retention.md) · [Audit requirement #100](https://github.com/aRustyDev/MaPi/issues/100)

**Cloudflare limit.** A Durable Object has one scheduled alarm and automatic retries are bounded. Require a durable cleanup cursor and a way to detect or recover stalled work before committing to the 24-hour target. Restore and backup access follow their own expiry and hold policies, including DO PITR history. [DO alarms](https://developers.cloudflare.com/durable-objects/api/alarms/) · [DO PITR](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/#pitr-point-in-time-recovery-api)

| Approver | Evidence needed |
| --- | --- |
| Product audit owner | List and detail fixtures just before and exactly at 90 days, with cleanup deliberately delayed. Verify retained ordering, tenant isolation and absence of the legacy public cleanup route. |
| Project Authority and recovery custodian | Exact eligible, deleted and held counts. Test backlog, alarm retry exhaustion and resumable cleanup. Restore a base that contains expired events and verify the original commit clock still governs list and detail reads. Record measured active-row purge lag and the custody and expiry of residual copies. |

[Audit reads #99](https://github.com/aRustyDev/MaPi/issues/99) · [Reconciliation #19](https://github.com/aRustyDev/MaPi/issues/19) · [Recovery rehearsal #188](https://github.com/aRustyDev/MaPi/issues/188)

<a id="packet-archive"></a>
## Private business archive, outbox and redrive

**Decision requested.** Begin private export at a signed per-scope cut-in. Historical backfill needs separate approval. Keep the private archive proposal of **90 days from original event commit** and the sink-only rebuild target of **24 hours** with zero lost verified objects in the covered interval. Hold reproducible source bytes, terminal confirmation and keys through the archive interval and longer approved replay, recovery or hold dependencies. Use **at least 7 days** for application-owned redrive review, measured from the first durable DLQ observation or recorded detection of the unresolved delivery if the broker copy is unavailable. Keep unresolved source records through verified terminal disposition. These windows still need approval under the private archive policy. [Archive ADR 0005](../adrs/0005-private-audit-archive-coverage.md#evidence-to-decide)

- **Queue and DLQ.** Plan up to **96 hours per queue** in Woven, subject to readback of both actual settings. The public Paid limit is **14 days**, with a four-day default, and Free is fixed at **24 hours**. Use the lower effective cap. Store the original event reference and recovery status in Authority before it can be lost from transport. Validate rediscovery after broker expiry without assuming that expiry places a message on the DLQ. [Woven account readback](../../../../docs/reports/keto/cloudflare-permissions-map.md#woven-account-verification) · [Queues limits](https://developers.cloudflare.com/queues/platform/limits/) · [Queue configuration](https://developers.cloudflare.com/queues/configuration/configure-queues/) · [DLQ behavior](https://developers.cloudflare.com/queues/configuration/dead-letter-queues/)
- **R2 expiry.** An age-based rule follows object creation, and Cloudflare describes removal after eligibility as typically within 24 hours. Bucket locks take precedence. Enforce the original commit cutoff through the approved archive access and cleanup process, with explicit holds. Test backdated and rebuilt objects using the original timestamp. Measure actual deletion lag and verify which rule applies to each live prefix. [R2 object lifecycle](https://developers.cloudflare.com/r2/buckets/object-lifecycles/#behavior) · [R2 bucket locks](https://developers.cloudflare.com/r2/buckets/bucket-locks/)

| Approver | Evidence needed |
| --- | --- |
| Product audit owner and Security data custodian | Signed scope, purpose, fields, readers, first covered ordinal and historical audit disposition. Approve the source, sink, key and expiry clocks and sink-loss objective. Show which grants can place or lift a hold and purge expired objects. |
| Project Authority and Audit Delivery | K25–K27 show matching source/confirmation digests and sink readback under duplicate delivery, lost send or confirmation, expired broker copy and authorized redrive. Rebuild the live interval, prove the original commit cutoff for a late write or rebuilt object, and verify that a lock defers physical deletion without changing expiry for ordinary archive readers. |
| Operations and Control | Read back both queue settings and transport expiry, time sink rebuild, and reconcile the original event ID after broker expiry using retained Authority data. Confirm the actual R2 lifecycle and lock settings and unresolved source records before approving any teardown. |

[Transactional audit #63](https://github.com/aRustyDev/MaPi/issues/63) · [Outbox and Queue controls #102](https://github.com/aRustyDev/MaPi/issues/102) · [Release evidence #211](https://github.com/aRustyDev/MaPi/issues/211)

<a id="packet-diagnostics"></a>
## Diagnostic data and Logpush

**Decision requested.** Apply ADR 0011's proposed **30 days for Production exports** and **7 days for nonproduction exports** to allowlisted diagnostic records in private R2, measured from event time. Cloudflare's native Workers Logs have a **7-day maximum** and native traces and Issue occurrence details have **7 days**. Issue summaries can remain listed after details expire. Approve the fields permitted in those summaries separately. The `workers_trace_events` Logpush dataset covers selected invocation data and logs. A longer archive of spans or Issue detail would need a separately qualified export and approval. [Diagnostic ADR 0011](../adrs/0011-diagnostic-data-and-coverage.md#before-approval) · [Workers Logs limits](https://developers.cloudflare.com/workers/observability/logs/workers-logs/#limits) · [Traces limits](https://developers.cloudflare.com/workers/observability/traces/#limits-and-pricing) · [Issue occurrence retention](https://developers.cloudflare.com/workers/observability/issues/investigate/#retention) · [Logpush dataset fields](https://developers.cloudflare.com/logs/logpush/logpush-job/datasets/account/workers_trace_events/)

| Approver | Evidence needed |
| --- | --- |
| Security | Redaction and effective grants for native and exported data, including fields retained in Issue summaries. Read back event-time expiry and holds for delayed or mixed-age exports. Record provider deletion lag and verify the diagnostic destination is independent of business audit and recovery evidence. |
| Observability and Worker owners | Read back native availability and actual Logpush occupancy against Woven's recorded four-job allocation. K32 compares exact-version Logs, Traces, Issues and R2 samples. Verify that missing export and missing monitor heartbeat each page and clear, and that the approved exported records remain queryable after native occurrence expiry in Production. [Woven telemetry allocation](../../../../docs/reports/keto/cloudflare-permissions-map.md#woven-account-verification) |
| Release | Approved active and rollback script inventory, per-surface retention and hold decisions, and Stage expiry or cleanup evidence in K34. |

[Observability release evidence](../../../../docs/src/keto/observability.md#gate-observability) · [Hosted evidence #208](https://github.com/aRustyDev/MaPi/issues/208) · [Release evidence #211](https://github.com/aRustyDev/MaPi/issues/211)

<a id="packet-rollback"></a>
## Rollback readers and release artifacts

**Decision requested.** For a qualified compatible pair, propose **7 days** from the final traffic shift as a **new minimum** for traffic fallback eligibility. Revoke obsolete write permissions when the owner generation is fenced and verified. Retain compatible readers, policy artifacts and keys beyond the proposed floor wherever an approved rollback, replay or recovery dependency remains. An incompatible state advance immediately ends traffic-only fallback eligibility and requires scoped hold and reconciled reversal or forward repair. [Release ADR 0010](../adrs/0010-mixed-version-release-and-rollback.md#before-approval)

**Cloudflare limit.** Native rollback selects from the 100 latest published versions and can be blocked by a DO class lifecycle change or missing bound resources. Traffic rollback leaves connected data as it is. During the proposed seven days, verify that the named prior composition, version and bindings remain selectable, including separately named commit Workers. Preserve the approved rebuild artifact and manifest. When the prior composition becomes ineligible, use the rehearsed fenced recovery path. [Workers rollback limits](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/#limits)

| Approver | Evidence needed |
| --- | --- |
| Ingress release owner and private Worker owners | Same-environment previous and candidate manifests and K36 old/new caller and reader matrix. Prove availability of the target and all bindings throughout the fallback window, or record the narrower rollback profile. After a committed write exercise compatible fallback and the fenced path for changed DO class lineage or an unavailable binding. Verify readers for receipts, policy, Queue/DLQ items, Workflow instances and history. |
| Storage and Security custodians | Inventory active holds, readable keys, namespace/migration lineage and the last live reference to each retiring capability. Demonstrate old-writer rejection and show approved recovery coverage survives loss of an eligible artifact. |
| Operations and Release | K32/K34 independent readback of routes, flags, aliases, bindings, readers and resource disposition. Release verifies the exact pair, signs the applicable envelope, and records a forward-repair plan for unsupported pairs. |

[Authority reversal #210](https://github.com/aRustyDev/MaPi/issues/210) · [Release handoff #211](https://github.com/aRustyDev/MaPi/issues/211) · [Assembled wire release #185](https://github.com/aRustyDev/MaPi/issues/185)
