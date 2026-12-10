<a id="app-talos"></a>
# Talos TADR-06 local qualification

December 8, 2026. The focused ADR 0012 audit backlog suite passed **six tests**. The model exercised the revoke reserve during an export outage, exact-byte replay after broker expiry, independent confirmation, and pruning that stops at an unresolved gap. These results qualify the local model. ADR 0012 remains **proposed**. [ADR 0012](../../../../.agents/plans/talos/adrs/0012-audit-export-backlog-and-authority-capacity.md) · [TADR-06 qualification task](../../../../.agents/plans/talos/delivery/adr-resolution.md#qualify-export-outage)

<a id="local-run"></a>
## Local run

Ran from the MaPi root on Darwin arm64 with Node `v26.14.0`. The working tree base was `d30e245df8808ab5fa4b42cc21c4bd267ed46fab`. The digests identify the two fixture files present in that working tree. The fixture models activated lifecycle commits, per-project byte accounting, Queue expiry and an immutable sink in memory. It uses virtual time and disposable Ed25519 keys for audit confirmations. The command exited 0 with 6 passed, 0 failed, 0 skipped and 0 cancelled. Experiment README (local source: `src/experiments/talos-adr-contracts/README.md`)

```sh
node --test --test-reporter=tap src/experiments/talos-adr-contracts/audit-backlog.test.mjs
```

| Tested input | SHA-256 |
| --- | --- |
| Audit backlog model (local source: `src/experiments/talos-adr-contracts/audit-backlog.mjs`) | `6a08368ba151d9def84d55ae80360be5e564c1ae8bf03ce6349e09bcd141b7de` |
| Audit backlog tests (local source: `src/experiments/talos-adr-contracts/audit-backlog.test.mjs`) | `65e54434ed0b75f0e4bad290f84935a6fcbe83604c252773638c953b06effa80` |

| Case | Observed result |
| --- | --- |
| <a id="gate-event-bytes"></a> **Canonical event identity and bytes.** | **Passed.** Serialization matched the documented v1 object key, exact event bytes and SHA-256 digest. [Authority event contract](../../../src/talos/workers/authority.md#audit-event-v1) |
| <a id="gate-reserve"></a> **Joint Queue and sink outage.** | **Passed.** The projected time to reserve closed enrollment. An eligible revoke committed and the key denied. Rotation paused before consuming the reserve. After a second revoke consumed the remaining margin, the project held and refused a further revoke. The neighbor continued to verify and issue keys. |
| <a id="gate-atomic-capacity"></a> **A revoke cannot fit.** | **Passed.** The model held eligibility and recorded neither a lifecycle audit entry nor an outbox event for the refused revoke. Storage costs for the complete transaction were fixture inputs. |
| <a id="gate-expiry-replay"></a> **Broker expiry, replay and pruning.** | **Passed.** During modeled sink failure the delivery retried, then expired. Redrive used the same key and bytes and duplicate delivery left one sink object. The fixture rejected a foreign signer and environment, accepted repeated valid confirmation, and delayed pruning until retention elapsed. The prior audit and revoke denial survived pruning. |
| <a id="gate-reconciliation-gap"></a> **Restarted scan and conflict.** | **Passed.** A saved cursor preserved project scope and its original high-water mark. The conflicting object remained unchanged and its valid sibling settled. The prune watermark stopped before the unresolved conflict. |
| <a id="gate-drain"></a> **Catch up while new events arrive.** | **Passed.** Across three virtual recovery windows, the independent observer confirmed all five original events while three new events arrived. This demonstrates catch-up in the fixture. It supplies no hosted drain rate. |

## What still needs the exact W-008 candidate

| Stage | Evidence to collect |
| --- | --- |
| <a id="gate-w008a-outage"></a> **W-008-A · Storage and outage response.** | After accepted W-007, pin the proposed Production versions, project namespace, queue, DLQ, sink and observer. Measure peak lifecycle traffic, SQLite growth including indexes and retained confirmed rows, and the full revoke transaction with audit, redo and export record. Set a per-project reserve and supported outage window. On the approved isolated candidate, interrupt broker delivery and sink settlement through the proposed bound. Measure bytes above reserve, time to reserve and oldest unconfirmed age. Witness paging and operator lead time, stopped enrollment, the approved issue or rotation pause, and an independently verified revoke with an unaffected neighbor. Demonstrate hold when revoke capacity is insufficient and record the evidence required to release that hold. |
| <a id="gate-w008a-drain"></a> **W-008-A · Broker recovery and release rehearsal.** | Exercise actual retry exhaustion, DLQ, expiry and R2 conditional writes, then re-drive original bytes and IDs while lifecycle traffic continues. Measure independent confirmations against new arrivals and show the measured drain exceeds arrival. Restart the actual reconciler and prove the scoped cursor, digest-conflict quarantine and gap-aware prune watermark survive. Account for outstanding delivery and compatible readers through cutover and reversal. Require separately authorized signed sink evidence and retention clearance before pruning. [Jobs reconciliation](../../../src/talos/workers/jobs.md#service-binding-api-and-expected-callers) · [W-008-A](../../../../.agents/plans/talos/phase/0008-handoff-and-release/spec.md#w-008-a--rehearse-fenced-cutover-and-rollback) |
| <a id="gate-w008b-disposition"></a> **W-008-B · Scoped disposition.** | Authority, Jobs and independent audit operations attach the exact-candidate reserve, outage limit, alert lead time, drain and closeout results. Security and the release owner confirm enrolled scopes, access and confirmation custody, retention, the delivery objective separately from the alert threshold, and the response outside the measured limits. If independently sealed bytes become the replay source, require a retention decision and an exact-byte restore drill before removing the local copy. [W-008-B](../../../../.agents/plans/talos/phase/0008-handoff-and-release/spec.md#w-008-b--record-the-talos-release-go-or-hold) · [W-008 disposition task](../../../../.agents/plans/talos/delivery/implementation-tasks.md#gate-production) |

The fixture supplies byte costs, timing, the capacity hold and the activated commit boundary. It used no external endpoints or persistent resources. Real storage growth, Queue and sink behavior, alert delivery, drain and the supported operating limits remain unmeasured.
