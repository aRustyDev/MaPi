# Kratos operational signals and alert verification

This is a proposed production observability contract. Existing private staging and local fixtures provide limited redacted timing evidence. The Worker specs define per-role health and readiness and individual alert actions. [Signal baseline](../../../.agents/plans/kratos/docs/telemetry.md) · [Worker inventory](../../diagrams/kratos-cloudflare/flow-analysis/index.md#worker-specifications)

## Event and trace contract

Architecture decisions · [Release evidence](../../../.agents/plans/kratos/adrs/0010-release-evidence-and-observability.md)

Every Worker enables Logs, Traces, Issues and Logpush. A structured outcome event contains timestamp, service, operation class, environment, release, bounded outcome and reason, duration, and an opaque request or operation reference where necessary. Scope identifiers used for diagnosis are restricted in event storage and are not metric labels. Use bounded labels for service, operation, environment and outcome. No passwords, hashes, codes, cookies, bearer tokens, full URLs, SQL parameters, email addresses, message bodies or raw exception text enter logs or trace attributes. Inspect platform-captured error, automatic request, source-map and Issues fields with synthetic sentinel values before deployment.

Propagate validated trace context across service bindings. For Queue and Workflow attempts, carry an opaque non-secret operation reference and use trace links for retry or batch attempts. Events identify durable job creation, wakeup publication, broker delivery, claim, provider outcome, journaled settlement and acknowledgment separately. For Engine, distinguish Wasm initialization, invocation, trap, host call, database latency, verifier outcome and journal append. Traces at 10% production sampling support diagnosis. Complete bounded outcome records or authoritative counters support error-rate and completion calculations. Missing logs, dropped or sampled events never count as success.

## Signals and initial alert queries

The following are proposed measurements. The environment release record assigns the on-call route and verifies thresholds and destinations. The Worker spec alert tables name the action and Stage fault injection for each role.

| Worker | Signal and evidence | Example query and alert condition |
| --- | --- | --- |
| Edge | Request outcome count and latency histogram by approved route class and release. | Count downstream timeout and 5xx divided by eligible calls over 5 minutes. Alert above 1% with at least 100 calls, or after three synthetic failures. |
| Browser & Session | Flow outcome, live-check latency, fence denial and pending-close age. | Alert immediately on a proved stale-fence release or after three consecutive scoped synthetic live-check failures. Distinguish inactive from unavailable. |
| Engine | SQL/host/wasm failures and oldest committed outbox record lacking independent receipt. | Alert if pending journal age exceeds 2 minutes or primary unavailable for 1 minute. Check owner receipt, sequence and journal high-water mark. |
| Verifier | Compare/generate latency, native queue, capacity denial and Container availability. | Alert on unavailable for 1 minute or capacity rejection above 1% over 5 minutes with at least 100 requests. Inspect image digest and capacity. |
| Courier | Oldest eligible job, sweep heartbeat, claim outcome, retry and DLQ count, provider ambiguity and settlement latency. | Alert if oldest eligible job exceeds 5 minutes for 10 minutes, any DLQ arrival or unresolved provider acceptance. Compare SQL state, lease and broker delivery. |
| Control | Journal gap, key availability, hold age, oldest Workflow progress, pending-close age, sweep completion and checkpoint coverage. | Alert on any gap/key loss or a Workflow without progress for 5 minutes. Alert when pending close age exceeds the approved reconciliation interval without progress, even if a Workflow never started. Compare the B07 sweep, B20 start and owner receipts. |
| Reader | Proof outcome, latency, explicit fallback and policy mismatch. | Alert on any profile mismatch or three consecutive synthetic failures. Denial and unavailable remain distinct from unsupported fallback. |

Each alert has a defined evaluation window, pending interval, scoped deduplication, notification route and clear condition. The role's alert table sets the initial threshold and test. Clear only after the dependency recovers, affected work progresses and the synthetic user outcome succeeds. For low traffic use the synthetic test path. Treat absent heartbeat or telemetry as a separate observability alert, never as a zero-error window. Stage verifies notification delivery, query, owner action and clear condition.

## Archive and audit

Use account-level Workers Trace Events Logpush with an allowlisted set of commit-named scripts and reviewed fields. Deliver to a private per-environment R2 bucket, with credentials held by the archive operator. Each Worker has no direct archive binding. Proposed diagnostic retention is 30 days production and 7 days nonproduction, pending security and cost review. Test delivery with synthetic traffic, verify script/version and timestamps, and alert after 15 minutes without expected records. Exclude raw Event and Exceptions and inspect structured Logs and automatic captures for sentinel leakage. [Workers Logpush](https://developers.cloudflare.com/workers/observability/logs/logpush/)

Keep a separate complete, access-controlled and integrity-protected audit record for operator authorization, identity mutation, security closure, journal append, hold, restore, reopen and cleanup decisions. Name actor or actor reference, action, scope, generation, time, decision and receipt reference. Audit retention and custody must cover the approved incident and recovery horizon and are explicit release decisions. Logs, traces, R2 archive and Workflow execution history do not substitute for journal replay evidence.

### Privileged-action audit qualification

In the development rehearsal, the generated read-only auditor follows a scoped operation ID across the authorizing service’s decision receipt and the executing service’s outcome receipt. Use distinct generated identities for the requester and approver. Independently compare receipts with fixture inputs and the resulting owner state, including denials and approved actions whose effect is still unconfirmed. [Development audit ADR](../adrs/kratos/0010-release-evidence-and-observability.md#decision-outcome)

The 0018 dossier includes an inventory that maps each privileged action to its authoritative record, writer, independent reader, integrity check, and approved custody and retention. Use the owning records and their stable references. For operator actions and authority changes, include the signed decision and the corresponding owner readback. For the selected audit design, independently match accepted and denied fixture actions to the required records even with diagnostic sampling or archive delivery interrupted. Exercise writer isolation, a missing or invalid record, and independent recovery and verification within the declared retention window. Record the result for every action class. Control, observability and release owners must approve the actual store, enforcement, reader and custodian. [ADR 0010](../../../.agents/plans/kratos/adrs/0010-release-evidence-and-observability.md)

## Staging evidence

For each release, verify one login and live check, rejected credential, denied scope, unavailable dependency, recovery and alert clear. For asynchronous work, verify job commit → publish → delivery → durable settlement → acknowledgment, with duplicate delivery and a provider timeout. For recovery, verify journal gap and key failure hold only the affected scope and that a checkpoint remains queryable. Verify every Worker has its expected version and sink in the release manifest. Redact samples before retaining them and record missing platform events or incomplete trace coverage.
