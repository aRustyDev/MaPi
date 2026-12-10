# ADR 0011 · Decide Keto diagnostic custody and delivery coverage

**Status** · Proposed, pending approval. **Proposed owners** · Observability owns detection and paging, Security owns diagnostic access and retention, and each Worker owner verifies its deployed scripts. Individual approvers remain open. **Scope** · Every deployed role and rollback-eligible script, from qualification through Production.

## Recommendation for approval

**Recommended decision.** Enable observability on every deployed Worker from its first deployment. Collect allowlisted outcomes, traces and sanitized Issues, with Logpush to a restricted diagnostic R2 bucket covering active and rollback scripts. Use an independently monitored expected-marker ledger and scheduler heartbeat. Reuse an existing monitor when its independence and coverage qualify.

**First gate.** First Worker deployment · safe telemetry. Local PoC fixtures can supply their own observations. K13 requires safe per-script telemetry for the hosted MVP. K18/K19 use it to attribute faults and capacity, and K32/K34 depend on full alert, privacy, retention and cleanup qualification for the production composition.

[K13](../delivery-roadmap/issue-tasks.md#task-k13) · [K18](../delivery-roadmap/issue-tasks.md#task-k18) · [K19](../delivery-roadmap/issue-tasks.md#task-k19) · [K32](../delivery-roadmap/issue-tasks.md#task-k32) · [K34](../delivery-roadmap/issue-tasks.md#task-k34)

## Decision question and context

What may diagnostic telemetry retain, and how will operators detect lost observability independently of the failed path? Observability is required on all Workers. The prior private Admin diagnostic canary used a narrower tail configuration. Business audit, accepted history and diagnostic logs have different consumers and retention. [Collection and privacy](../../../../docs/src/keto/observability.md#sig-outcome) · [Independent archive monitor](../../../../docs/src/keto/observability.md#sig-archive) · [Operational evidence](../../../../docs/reports/keto/worker-contract-review/index.md#finding-operations)

## Proposed direction and alternatives

Enable Workers Logs, Traces, Issues and Logpush with allowlisted structured outcomes. Use separately restricted diagnostic R2 and select active plus rollback script names. Keep credentials, raw URLs and payloads, graph data, identifiers and exception text outside collection. Use an independent expected-marker ledger and scheduler heartbeat to detect lost archive delivery and a failed monitor. Corroborate loss-sensitive outcomes with durable source records and independent probes. The source design proposes 30 days in Production and seven days elsewhere, subject to Security approval.

- Operate the marker and its alarms from an existing independent platform monitor if it can cover each role, separate missing delivery from missing probes and preserve scoped evidence.
- Minimize diagnostics farther with lower trace rates or fewer fields if full allowlisted safety counters and support diagnostics still pass. The decision needs measured detection and a retention budget.
- Use the existing narrow tail only for an isolated comparison. A shared sink or a monitor dependent on the same archive introduces correlated gaps in the intended release coverage.

<a id="gate-adr-0011"></a>

## Before approval

[Closure matrix · issues, evidence and owners](../delivery-roadmap/adr-closure-matrix.md#closure-0011)

- **Data and custody.** Security and Observability review the field allowlist, redaction, trace sampling, bucket access, retention, holds, paging destinations and backups. The suggested windows are 30 days in Production and seven days elsewhere. Record the approved values and custodians.
- **Staging evidence.** From the first deployment verify safe collection on each script. For K32 use the active and rollback versions in the ADR 0010 manifest. Exercise sanitized Issues and match synthetic outcomes to Logs, Traces and diagnostic R2 as applicable. Check that captured data excludes credentials and sensitive payloads. Remove one script from isolated Logpush selection and observe the missing-delivery alert. Separately miss two scheduled monitor runs and observe the independent heartbeat alert.
- **Approval.** For every alert, record the responsible Worker or Observability owner, diagnostic query, staging test, page receipt, runbook action and observed clearing. Observability, Security and the Worker owners sign off the data policy and the verified coverage for that release. The earlier diagnostic tail canary covers only its recorded markers.

[K18](../delivery-roadmap/issue-tasks.md#task-k18) · [K32](../delivery-roadmap/issue-tasks.md#task-k32) · [Qualification #208](https://github.com/aRustyDev/MaPi/issues/208) · [Handoff #211](https://github.com/aRustyDev/MaPi/issues/211) · [Audit archive ADR](0005-private-audit-archive-coverage.md) · [Release ADR](0010-mixed-version-release-and-rollback.md)
