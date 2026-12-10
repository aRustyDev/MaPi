# Rust/Wasm stock browser login comparison

December 9, 2026. This is a local PostgreSQL comparison of the original Go/Wasm Engine, its immutable-setup-cache variant, and the Rust/Wasm browser-login prototype. Each fixture starts from the pinned stock Kratos v26.2.0 migrations and synthetic password identities. Stock Kratos supplies the response oracle and creates the Argon2id credentials. [Qualification task](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-rust-login) · Reproduction (local source: `src/experiments/kratos-wasm-benchmark/README.md#compare-a-rustwasm-browser-login-worker`)

The follow-up extends the timing window through the first active WhoAmI and includes both workerd and native verifier process resources. [Cold and warm Chromium journey](browser-journey-comparison.md)

## Paths under test

Rust creates a 30-second browser flow, projects the login form, verifies the signed browser nonce and flow-bound CSRF proof, validates the password input, and encodes the successful response. The Worker host owns HTTP, PostgreSQL, and the native verifier binding. All three arms use the same pinned verifier executable and compare the stored Argon2id hash through its `/compare` endpoint. Every fixture uses stock-generated parameters `m=131072,t=1,p=36`. The Rust path performs a same-cost dummy comparison when it has no eligible password credential. The Worker closes the request-scoped database client before returning the response.

On a successful native comparison, Rust rechecks the credential and identity under PostgreSQL row locks. The flow update, session insert, and device insert execute in one transaction. The response and compatible signed and encrypted session cookie are prepared before commit and become visible only after commit. A pre-commit fault aborts the transaction. The earlier Rust WhoAmI reader handles the first session read. Stock later reads the same session directly from the PostgreSQL fixture using the Rust-issued cookie. [Rust WhoAmI comparison](rust-whoami-comparison.md)

The prototype exercises initial password login with the default identity schema and AAL1 browser flow. Its CSRF cookie and flow-proof encoding is local to the Rust implementation. An in-flight flow switching between implementations falls outside this fixture. Native login, refresh and MFA login, external redirects and Hydra handoff, password migration, key rotation, real client disconnect timing, hosted capacity, and cold-start behavior remain open. The deterministic cancellation case runs after the session insert and before the device insert. A dispatch that loses its response after commit remains outside that test.

## Stock fixture checks

Each arm checks initialization and flow shape, successful JSON and form submits, and Chromium navigation through the first active session. It checks the stock status and typed failures for wrong password, unknown identity, a missing or mismatched CSRF proof, a flow read from another cookie jar, and an expired flow. The expiry submit returns a replacement flow ID. The test compares cookie attributes while recording the local `Secure` setting separately. Stock’s HTTP fixture and Rust omit `Secure` locally. Both Go fixtures enforce it.

Independent PostgreSQL readback checks the session and device scope. Two overlapping account logins resolve separate identities and sessions. A stock admin revoke immediately denies the selected session while its neighbor stays active. Device-write failure and injected pre-commit cancellation leave both database counts unchanged and issue no session cookie. A fresh login succeeds after those faults, and its session survives a workerd restart. A credential fingerprint confirms these checks leave the stored credentials unchanged.

## Measurement method

Each timing arm runs 20 fresh password login attempts at concurrency 1 and 4 after six warm-ups. The three fixture groups rotate the order of the builds. Every attempt initializes a browser flow, reads its form, and submits its password with JSON. The timers read the response bodies. The benchmark records each phase and the complete sequence separately. Submit latency includes the native verifier round trip and database commit. The timing window covers the three HTTP requests. The uninstrumented timing runs disable Go request-phase telemetry.

One fresh diagnostic group profiles the same workload in separate CPU and memory windows. CPU counts non-idle V8 samples at a requested 1 ms interval across all three login requests for each attempt. It excludes the native verifier process and PostgreSQL server. Observed peak isolate memory combines the V8 used heap, embedder heap and backing storage with tracked Wasm linear memory, counting only stable samples. Higher peaks between samples and native allocations outside those counters remain unknown. [Profiler method and calibration](go-phase-rerun.md#gate-wasm-isolate-memory)

The runs use macOS 27.3 arm64, Node 26.14.0, Miniflare 5.20261118.0-beta, workerd 1.20261118.1, and Playwright 1.65.1. The Go artifacts are the two existing Go 1.26.9 builds. The Rust artifact uses rustc 1.99.0, wasm-bindgen 0.2.129 and pg 8.16.3. Uncompressed local module bytes were 53,704,703 for original Go, 53,825,402 for cached Go, and 538,276 for Rust. All three start the exact same Go native verifier binary from the original build. [Go build details](setup-cache-comparison.md#comparison)

## Warm latency

All nine arms passed stock fixture parity and teardown. The timing run completed **360 of 360 login attempts** without a warm-up failure, timed error, or miss. Percentiles are medians of the three corresponding per-arm percentiles. Each per-arm p95 is based on 20 attempts. The complete-login percentile is computed from individual three-request sequences. Latency evidence (local source: `docs/reports/kratos/wasm-local-benchmark/rust-login-latency.jsonl`)

| Build | Concurrency | Init p50 (ms) | Flow read p50 (ms) | Submit p50 / p95 (ms) | Complete login p50 / p95 (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original Go | 1 | 196.8 | 196.9 | 228.9 / 250.5 | 632.6 / 665.6 |
| Original Go | 4 | 772.0 | 776.9 | 830.8 / 1,222.7 | 2,378.6 / 2,719.2 |
| Cached Go | 1 | 126.2 | 122.4 | 154.1 / 166.6 | 402.9 / 429.1 |
| Cached Go | 4 | 487.2 | 473.9 | 554.0 / 844.4 | 1,501.8 / 1,749.8 |
| Rust | 1 | 6.6 | 4.7 | 21.8 / 23.7 | 33.5 / 36.3 |
| Rust | 4 | 10.8 | 7.9 | 34.0 / 46.0 | 53.5 / 63.7 |

This is a comparison of complete login paths. Rust uses an isolate-resident Wasm module and a focused browser flow with explicit PostgreSQL queries. Go constructs the stock handler registry per request. The timings reflect these differences together with the runtime, SQL driver, and query shape.

## CPU and observed isolate memory

All three diagnostic arms passed parity and teardown. The CPU capture completed **120 of 120 attempts**, and the separate memory capture completed **120 of 120 attempts**. Calibration for each Engine distinguished the caller isolate and separately accounted for the test Wasm allocation and ordinary ArrayBuffer. Diagnostic evidence (local source: `docs/reports/kratos/wasm-local-benchmark/rust-login-profile.jsonl`)

| Build | Concurrency | Non-idle CPU samples per 20 logins | Observed peak isolate MiB | Wasm linear MiB at peak | Stable / attempted snapshots | Largest sample gap (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original Go | 1 | 9,500 | 173.21 | 126.75 | 82 / 82 | 226 |
| Original Go | 4 | 9,570 | 435.55 | 381.25 | 21 / 36 | 779 |
| Cached Go | 1 | 6,523 | 169.44 | 122.50 | 84 / 90 | 327 |
| Cached Go | 4 | 6,210 | 421.97 | 366.50 | 12 / 32 | 509 |
| Rust | 1 | 109 | 12.80 | 1.12 | 28 / 28 | 33 |
| Rust | 4 | 67 | 20.85 | 1.12 | 13 / 13 | 34 |

Rust was faster, had fewer non-idle Engine CPU samples and had lower observed isolate memory in both concurrency cases. The diagnostic table reports one capture per build and concurrency. Go’s longer sampling gaps and changing Wasm allocations limit estimates of its maximum memory. Rust completed its batches quickly, which limited the number of snapshots. The shared verifier still incurs its separate native CPU and memory costs in every arm. These results qualify the tested local browser password path.
