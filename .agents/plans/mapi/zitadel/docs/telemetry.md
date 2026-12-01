# Frontend telemetry

MaPi's Worker diagnostics classify overload at ingress and avoid wrapping persistent state changes with diagnostic side effects. Existing browser fixtures observe login, session and responses. Keep prior hosted environment and artifact scope in the evidence ledger. [MaPi ingress and proofs](assessment.md#e-08) · [Historical hosted evidence](assessment.md#e-09)

| Signal | Target capture | Acceptance evidence |
| --- | --- | --- |
| Browser and asset | Version ID, route class, navigation time, asset/hash outcome, JS errors, stale build recovery | Old tab and new release use compatible artifacts. Errors are classified and never masked by SPA fallback. |
| Authority handoff and decision | Correlate safe Worker request ID across origin resolution, bound service request and permitted browser result. Record return, no-session, denied, expired, unavailable and stale classifications. | A synthetic login and a denied management operation each have one trace with matching authority context. |
| Durations and resource use | p50/p95 by low-cardinality operation and release, request/retry totals, CPU/size/startup where attributable to frontend | Staging report has frontend timing and dependency timing for both projects. Artifact and run config are recorded. |
| Audit | Read referenced backend outcomes with a scoped operator credential | Independent readback identifies one accepted mutation or definitive refusal. Operational telemetry cannot stand in for audit. |

Redact all cookies, tokens, secrets, raw challenges, passwords, email addresses and HTTP bodies from telemetry. Use opaque correlation identifiers with constrained lifetimes and approved sinks. Keep CSP and public runtime responses secret-free. [Release qualification](github-issues.md#w-011) · [Workers observability](https://developers.cloudflare.com/workers/observability/)
