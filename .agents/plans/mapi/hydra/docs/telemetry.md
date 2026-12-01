# Hydra telemetry and operational evidence

Upstream Hydra attaches configured OpenTelemetry middleware to the HTTP server, records token exchange and revocation events, and adds storage spans around SQL persistence. Its event attributes can refer to grants or consent requests. MaPi's Worker ingress and engine write application status and stage diagnostics. Use approved descriptors and ephemeral fixtures when mapping those points. [Server tracing](assessment.md#e-01) · [Upstream handler and SQL spans](assessment.md#e-03) · [Existing redaction evidence](assessment.md#e-09)

| Signal | Target point and sink | Test |
| --- | --- | --- |
| Trace | Correlate ingress, private engine, session lookup, SQL transaction, DO release and cleanup with a scoped opaque operation reference. Sample traces separately from audit. | A tagged synthetic refresh reaches all expected stages in order. Verify collection lag, query limits and join completeness. Missing spans alone cannot determine whether a handler or commit occurred. |
| Metrics | Cold/warm latency, active CPU, wall time, upload size, Wasm and total isolate memory, Postgres query counts, pool contention, cleanup age, unknown outcomes and outage rates. Keep labels bounded by stage and result class. | Display separate measurements for logical bridge cycles, origin SQL executions and observed wire trips. Recheck #135 thresholds on the selected candidate and record unresolved #161 and #162 failure families. |
| Logs | Redacted stage/result, approved build identity, scope and terminal decision. Reject raw credential, token, challenge, cookie, secret, request URL and referrer leakage. | Run synthetic markers through normal, rejected and interrupted flows. Check persisted logs and every approved export as well as live tails. Keep unsafe auto-invocation logging disabled. |
| Audit | Durable release authority, intent, custody and settlement evidence held outside rollback scope. | Reconcile after interruption with tracing disabled and verify the operator can account for the original references without recovering secret material. |

Approve sinks, access, retention, notification routing and expected behavior under sink unavailability before pilot. Existing issue #164 owns operational qualification. [Ops issue](existing-work.md#issue-164) · [Workers observability](https://developers.cloudflare.com/workers/observability/)
