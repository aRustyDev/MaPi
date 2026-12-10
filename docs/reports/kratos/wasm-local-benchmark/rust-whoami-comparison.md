# Rust/Wasm WhoAmI local comparison

December 9, 2026. Compare a narrow Rust/Wasm `GET /sessions/whoami` Worker with the original and setup-cached Go/Wasm Engines on local workerd. Stock Kratos v26.2.0 issues browser cookies and serves as the behavioral oracle. Each arm starts fresh stock-migrated PostgreSQL with the pinned identity schema. [Qualification task](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-rust-whoami) · Reproduction (local source: `src/experiments/kratos-wasm-benchmark/README.md#compare-a-rustwasm-whoami-worker`)

## Compared paths

The Rust module verifies the cookie MAC, decodes the pinned stock cookie format, applies session and assurance state, and serializes the public session. The Worker uses Web Crypto to decrypt the cookie and `pg` to make one parameterized read per request through a local Hyperdrive binding. The configured network filters the session, identity, device, address and credential-type projections. The query retrieves credential types for the password policy and excludes credential contents. Each request creates and closes its own database client. An initialized Wasm module lives in the Rust Worker isolate. The Go arms execute stock registry and route setup, use request-owned Wasm instances, and hydrate session associations through the stock persister. [Cloudflare Hyperdrive driver reference](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-drivers-and-libraries/node-postgres/) · [Go setup-cache evidence](setup-cache-comparison.md)

This comparison evaluates complete endpoint paths. Language, SQL shape, module lifetime, and the amount of runtime and routing initialization all vary, so the measurements cannot attribute the difference to Rust alone. The prototype targets the pinned default identity schema, PostgreSQL and the password profile under `highest_available`. Legacy cookies, rotated keys, alternate schemas, general credential discovery, the AAL migration write, explicit policy variants, tokenizer, data-source outages, hosted transport and cold starts are outside this evidence. The fixture reuses its local database role for all arms. This checks the operation’s read behavior and supplies no role-isolation evidence.

## Stock parity

The fixture uses stock-issued encrypted browser cookies and authoritative PostgreSQL rows. It compares status, the full parsed response body, the authenticated identity header, and the session cache header. Only the loopback port embedded in the schema and step-up URLs is normalized. The renewal check compares cookie attributes, then presents the Worker-issued renewal to stock. Stock HTTP and Rust run without `Secure` in this fixture. Both Go builds enforce `Secure` locally and that difference is recorded separately.

| Behavior | Stock expectation checked in every arm |
| --- | --- |
| Valid credentials and isolation | Signed cookie, token header, bearer, and token-header precedence return 200. Overlapping reads resolve their assigned identities. Successful responses omit credentials and administrative metadata. |
| Denial and scope | Missing credentials, a tampered cookie, an unknown token, a session moved to another network, an expired session, and an inactive identity return 401. |
| Assurance | An AAL1 session for an AAL2-capable identity returns 403 with the stock step-up URL. A session with first- and second-factor AMR returns 200. These assurance cases use explicit PostgreSQL fixture state. |
| Freshness and read-only behavior | Stock accepts the Worker’s renewed cookie. Stock admin revoke returns 204, the revoked session immediately returns 401, and its neighbor still returns 200. Independent SQL readback confirms the revocation scope, and a pre/post database fingerprint confirms ordinary reads leave the tested records unchanged. |

## Measurement method

Timing rotates the original Go, cached Go, and Rust arms across three fresh groups. Each arm measures 30 successful preseeded signed-cookie reads at concurrency 1 and 4 after eight warm-ups per case. Clients prime each cookie at stock before the timers start and require the timed path to serve it without renewal. The timer ends after reading and parsing the response. The runs use the same caller service binding and loopback workerd topology. Go request-phase telemetry and benchmark response headers are disabled in the final timing and diagnostic runs.

Diagnostics use fresh fixtures and separate 60-read CPU and memory windows per case. CPU is the count of non-idle V8 samples at a requested 1 ms interval, including garbage collection and unattributed work. The sample count is a proxy for local Engine CPU, with less precision for short batches. It excludes server-side PostgreSQL work and any native work on threads beyond the V8 profiler. Observed peak memory sums V8 used heap, embedder heap and backing storage with tracked Wasm linear bytes at stable inspection samples. The calibration separately accounts for a 16 MiB Wasm allocation and a 4 MiB ordinary buffer. Higher peaks between observations and native allocations outside the exposed counters remain unknown. [Go phase memory calibration method](go-phase-rerun.md#gate-wasm-isolate-memory)

The initial instrumented timing pass completed 540 reads. The Go phase counters reported a median of eight SQL queries per request in each Go arm at both concurrencies. The Rust code issues one SQL statement after opening its per-request client. Instrumented timing pass (local source: `docs/reports/kratos/wasm-local-benchmark/rust-whoami-instrumented-latency.jsonl`)

The first diagnostic pass exposed a CPU classifier error when the Rust host sampled a frame named `toString`. The corrected classifier checks that its buckets account for every sample. Only the corrected pass supplies CPU results. Memory was captured independently and both passes supply observed peak evidence. First diagnostic pass (local source: `docs/reports/kratos/wasm-local-benchmark/rust-whoami-first-profile.jsonl`)

All runs used macOS arm64, Node 26.14.0, Miniflare 5.20261118.0-beta, workerd 1.20261118.1, and Playwright 1.65.1. The Go artifacts used Go 1.26.9 and the same pins as the cache comparison. The Rust bundle used rustc 1.99.0, wasm-bindgen 0.2.129, and pg 8.16.3. Local input modules took 53,704,703 bytes for original Go, 53,825,402 for cached Go, and 418,051 for Rust. These are uncompressed local module bytes. [Go build details](setup-cache-comparison.md#comparison)

## Warm latency

All nine arms passed stock parity and fixture cleanup. The final timing run completed **540 of 540 timed reads** with zero failures or misses. Each percentile shows the median of the three per-arm results. Each per-arm p95 comes from 30 reads. Uninstrumented latency evidence (local source: `docs/reports/kratos/wasm-local-benchmark/rust-whoami-latency.jsonl`)

| Build | Concurrency 1 p50 / p95 (ms) | Concurrency 4 p50 / p95 (ms) |
| --- | ---: | ---: |
| Original Go | 208.2 / 232.5 | 803.7 / 1,200.1 |
| Cached Go | 135.3 / 152.5 | 501.2 / 731.3 |
| Rust | 7.0 / 7.9 | 10.5 / 14.8 |

## CPU and observed isolate memory

The corrected diagnostic pass completed **360 of 360 reads in CPU capture and 360 of 360 reads in memory capture**. Memory includes the Worker host and Wasm counts from the Engine isolate. The largest gap is the elapsed time between consecutive attempted snapshots in the memory capture. Corrected diagnostic evidence (local source: `docs/reports/kratos/wasm-local-benchmark/rust-whoami-profile.jsonl`)

| Build | Concurrency | Non-idle CPU samples per 60 reads | Observed peak isolate MiB | Wasm linear MiB at peak | Stable / attempted snapshots | Largest gap (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original Go | 1 | 10,008 | 173.19 | 126.75 | 60 / 63 | 289 |
| Original Go | 4 | 9,705 | 497.14 | 441.75 | 23 / 31 | 804 |
| Cached Go | 1 | 6,320 | 229.11 | 180.50 | 62 / 63 | 160 |
| Cached Go | 4 | 6,379 | 357.77 | 304.50 | 16 / 26 | 566 |
| Rust | 1 | 71 | 10.76 | 1.12 | 18 / 18 | 29 |
| Rust | 4 | 54 | 14.01 | 1.12 | 7 / 7 | 31 |

The memory observations varied between captures. At concurrency 4, observed peaks were 370.31–497.14 MiB for original Go, 357.77 MiB for cached Go in both captures, and 14.01–14.68 MiB for Rust. Cached Go at concurrency 1 ranged from 171.92 to 229.11 MiB. Go's longer inspection gaps and changing allocation totals limit inference about the true peak. Rust used one resident Wasm instance and had only seven snapshots in each concurrency-4 window because those batches completed quickly. First diagnostic pass (local source: `docs/reports/kratos/wasm-local-benchmark/rust-whoami-first-profile.jsonl`)

The local Rust path passed the pinned behavioral fixture and substantially reduced measured latency, sampled Engine CPU and observed isolate memory. This establishes feasibility for the tested path. Hosted performance and broader WhoAmI compatibility remain open.
