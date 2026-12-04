# Telemetry and audit

The pinned gateway wraps HTTP with request identification, OpenTelemetry server spans and structured request logging. The service tracks verification metrics, lifecycle events and health. The OSS tracer initializer is a no-op, and the gateway metrics endpoint is edition-dependent. Last-used batching is usage metadata and has independent accuracy and durability limits. [HTTP wiring](assessment.md#e1) · [Metrics and usage](assessment.md#e7)

| Boundary | Target signal and observation |
| --- | --- |
| Ingress to Talos and permission adapter | Carry sanitized correlation through Worker bindings. A single synthetic trace shows credential parse, Talos outcome, scope enforcement, permission result and dispatch or denial. |
| Store and recovery | Count verification and lifecycle outcomes, storage latency, rotation and conflict cases, generation failures, maintenance lag and seal/restore delays. Track authorized changes in a scoped durable audit sink separate from sampled traces. |
| Resource and readiness | Use low-cardinality operation/stage/outcome, runtime CPU/memory, startup and dependency results. Alert on sustained errors or unexpected allows, unsupported degraded operation or failed restore. Readiness reflects authority and version fences. |
| Redaction | Names and IDs that could identify users, full credential headers, presented key material, signing/verifier secrets, scope payloads and cursor contents stay out of shared telemetry. Use synthetic marker values in staging and scan captured logs, traces and error payloads. |
| Observability interruption | Simulate sink failure and disable sampled tracing. Access decisions remain governed by Talos and permission state. Confirm the durable audit and lawful project retention are observable after restart. |

The staged benchmark records release ID, chosen edition, compatibility settings, location, workload, result denominators and billing drivers. Measure end to end with actual test clients and sanitized server-side counters. Approve retention and access policy before exporting audit events.

The opt-in machine route annotates its active Worker span with a bounded outcome for each admission stage reached. Set `MAPI_MACHINE_DIAGNOSTICS=1` in an isolated qualification environment to record an unavailable event containing only the failed stage. The observer receives no request data or dependency exception text, and failures in the observer leave the admission result unchanged. Verify platform-produced attributes and query-string redaction in the hosted capture separately. [Cloudflare custom spans](https://developers.cloudflare.com/workers/observability/traces/custom-spans/)

[Hosted qualification](github-issues.md#w-006) · [Workers observability](https://developers.cloudflare.com/workers/observability/)
