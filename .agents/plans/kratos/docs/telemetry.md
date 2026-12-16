# Telemetry and evidence

The pinned source instruments public and admin HTTP with OpenTelemetry, emits spans for session checks, uses a courier dispatch span and has logger and analytics wiring. The port uses an explicit export policy. The original daemon analytics path is outside the compatibility profile. [Source tracing](assessment.md#e-10) · [Session code](assessment.md#e-05) · [Courier code](assessment.md#e-07)

| Signal | Worker boundary and proof |
| --- | --- |
| Traces | Carry a validated request/trace ID across MaPi ingress, Kratos Worker, Wasm/business handler, Postgres transaction and fence. Use opaque trace and operation references when the courier resumes. A fixture follows one browser request and one retry across the full boundary. |
| Metrics | Measure login and WhoAmI latency, credential CPU/heap, rejected credential attempts, runtime restarts, DB latency/error/pool wait, closed and stale fence observations, and courier age and retry class. Aggregate by operation, outcome, build, and environment. Verify dependency-unavailable and stale-fence signals in synthetic staging. |
| Logs and audit | Use structured error class, correlation ID, version, migration state and fence result. Audit scope resolutions, approved identity status changes, migrations and recoveries in protected durable data. Verify audit even when request traces are sampled. |
| Health | Public liveness conveys minimal status. Private readiness confirms the compatible schema, authoritative database and fence wiring. Rehearse database unavailability and observe readiness denial without credential or identity leakage. |

Exclude raw cookies, codes, tokens, password PII, recipient email and SQL parameter values from traces and logs. Keep retention and sampling in the component handoff with an approved owner. [Workers observability](https://developers.cloudflare.com/workers/observability/) · [Hosted evidence issue](github-issues.md#w-009)

<!-- OBS-v1 -->
## Worker observability acceptance

Carry opaque correlation across the listed boundaries. Inspect automatic capture, exports and retry links with synthetic markers. Treat diagnostic copies as restricted, with sampled records separate from durable audit. See [Kratos OBS-v1](../observability.md#task-observe).
