# Keto telemetry

Keto instruments the Go daemon's HTTP routes with OpenTelemetry, emits SQL and evaluator spans, and registers request logging, metrics and health endpoints. Its tracing/debug paths may include query values or subjects. Record the source levels and sink behavior in the oracle. Use redaction in the candidate's Worker and SQL bridge. [Pinned instrumentation](assessment.md#e-07)

| Boundary | Target signals | Acceptance |
| --- | --- | --- |
| MaPi ingress and authorization binding | Propagate a validated request/trace ID through trusted scope resolution, private call and policy outcome. Log a low-cardinality outcome and error class. | One synthetic call correlates all stages. Credential, tuple, subject ID and query text cannot appear in captured logs or trace attributes. |
| Wasm/SQL bridge and Hosted Postgres | Measure host/SQL latency, transaction outcome, abort/cancel, retry, pool saturation, candidate queries and workload depth. Correlate with policy digest and build. | Overloaded or failed graph shows distinct bounded failure without affecting the second project's authorization decisions. |
| Grant mutation and reconciliation | Correlate admitted/committed operations via an opaque ID and record stage latency, unknown result, terminal audit and retry effects. | Repeated delivery yields one terminal mutation and one durable product success audit. Audit completeness survives independent trace sampling. |
| Authority and drift | Readiness reflects version, loss of scoped routing, unreconciled outcomes and migration state. Counter for stale attempts and shadow disagreement, with deny-after-revoke alarms. | A missing fence or provider fault makes the affected graph unavailable. Reopen only on a verified generation and recovery record. |

Keep credentials, SQL bind parameters, relationship IDs and tenant-specific labels out of shared telemetry. Keep audit access and retention under the product authority. [Hosted evidence](github-issues.md#w-007) · [Workers observability](https://developers.cloudflare.com/workers/observability/)

<!-- OBS-v1 -->
## Worker observability acceptance

Carry opaque correlation across the listed boundaries. Inspect automatic capture, exports and retry links with synthetic markers. Treat diagnostic copies as restricted, with sampled records separate from durable audit. See [Keto OBS-v1](../observability.md#task-observe).
