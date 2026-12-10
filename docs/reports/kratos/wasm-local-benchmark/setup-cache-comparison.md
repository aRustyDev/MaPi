# Kratos immutable setup cache prototype

December 9, 2026. This experiment compares two local Go/Wasm builds of the pinned Kratos v26.2.0 fixture. The baseline discovers and validates the embedded migrations and derives registry configuration defaults inside each fresh Wasm instance. The candidate embeds the ordered, validated migration metadata and the typed defaults at build time. The earlier profiling run identified registry creation as the largest measured phase at concurrency 1. [Go phase findings](go-phase-rerun.md#go-phase-measurements) · Reproduction commands (local source: `src/experiments/kratos-wasm-benchmark/README.md#compare-the-immutable-setup-prototype`)

## Cache and request isolation

- **Artifact contents.** The native generator used stock Kratos to discover, sort, and validate 1,724 up entries and 1,715 down entries. The build compared the generated result to that inventory, rebound the original Go migration runners, and compared registry defaults and their types against stock. Repeated reads of the defaults produce a fresh map. The compiler still validates the active configuration and identity schema.
- **Request state.** Each incoming operation gets a fresh Go/Wasm instance, registry, migration box, logger and SQL connection. SQL runners attach to the current box. Connection health, network lookup, live identity/session state, and schema migration status stay request-bound. The generated migration inventory is used only for the built-in PostgreSQL set. Custom migrations and other dialects follow stock discovery. Generated defaults require the exact embedded schema digest.
- **Runtime checks.** Both builds use the same native verifier binary and equivalent Worker host modules. Before timing, both denied crossed passwords for two synthetic accounts, issued independent sessions under overlapping logins, then denied only the revoked account’s session. PostgreSQL readback agreed.
- **Browser and transaction control.** In a separate run, the pinned PoC’s `control.mjs` passed against the cached build on local workerd and PostgreSQL. Canceling after session insertion and before device insertion left neither write committed. A clean retry created a session that remained valid after restarting workerd. The run also passed the stock Argon2, bad-password, CSRF, flow expiry, logout, and immediate admin revocation checks with storage readback. PoC fixture and reproduction (local source: `src/experiments/kratos-wasm-benchmark/README.md#reproduce`)

<a id="gate-wasm-setup-cache-local"></a>

## Comparison

The timing run alternates arm order across three fresh PostgreSQL fixture pairs. Each arm measures 20 stock browser-flow password submissions and 20 preseeded WhoAmI reads at concurrency 1 and 4 after six warm-ups. Login starts a fresh flow and reads its UI before every timed submission. This comparison times HTTP through the same local caller in both arms. The diagnostic pair uses separate runs for the CPU profiler and the Engine-isolate memory sampler. The CPU comparison uses the same V8 sample interval across arms. Memory combines V8 used heap, embedder heap and backing storage with tracked Wasm linear memory at stable samples. See the earlier memory calibration for the accounting limits. [Memory method](go-phase-rerun.md#gate-wasm-isolate-memory)

The paired artifacts used Go 1.26.9 and the same pinned MaPi and Kratos source. They retained profile symbols and used the packed loader without Binaryen. The candidate's input modules totaled 53,825,402 bytes, up from 53,704,703. The evidence records the Wasm and shared verifier digests. Diagnostic captures (local source: `docs/reports/kratos/wasm-local-benchmark/setup-profile.jsonl`)

### Warm latency

All six arms in the retry passed their parity and isolation checks and completed **480 of 480 timed operations** with zero warm-up failures or timed misses. Each cell is the median of the three corresponding per-arm percentiles. The login table entries describe password submission. At 20 samples per arm, p95 is sensitive to individual responses. Three completed pairs (local source: `docs/reports/kratos/wasm-local-benchmark/setup-latency.jsonl`)

| Workload | p50 (ms), baseline → cache | p95 (ms), baseline → cache | Registry elapsed p50 (ms), baseline → cache |
| --- | ---: | ---: | ---: |
| Login, concurrency 1 | 240.8 → 162.0 (−32.7%) | 267.2 → 186.9 | 141 → 63 |
| Login, concurrency 4 | 909.9 → 602.5 (−33.8%) | 1,283.4 → 875.4 | 347 → 195 |
| WhoAmI, concurrency 1 | 211.8 → 136.5 (−35.6%) | 231.1 → 147.0 | 141 → 62 |
| WhoAmI, concurrency 4 | 803.8 → 510.7 (−36.5%) | 997.2 → 641.6 | 373 → 212 |

The initial timing attempt had one complete pair. A second baseline arm timed out before timing, and the third baseline arm recorded a failed timed request and two warm-up failures. The table uses only the complete retry. The cache comparison did not time cold starts or full browser navigation. Initial attempt (local source: `docs/reports/kratos/wasm-local-benchmark/setup-first-attempt.jsonl`)

### CPU and observed memory

All CPU and memory batches completed their 20 scheduled operations. The V8 profiler requested one sample per millisecond. Non-idle sample counts include GC and unassigned work. Login CPU counts include flow init, flow read, and submit. The registry column counts samples under its named Go stack marker. This uses the same attribution rule across builds and excludes time correlation, whose clock bounds vary by case.

| Workload | Non-idle CPU samples, baseline → cache | Registry samples, baseline → cache | Peak observed Engine memory (MiB), baseline → cache |
| --- | ---: | ---: | ---: |
| Login, concurrency 1 | 7,880 → 5,044 (−36.0%) | 696 → 571 | 174.21 → 171.42 |
| Login, concurrency 4 | 7,981 → 5,039 (−36.9%) | 688 → 556 | 370.53 → 479.45 |
| WhoAmI, concurrency 1 | 2,587 → 1,654 (−36.1%) | 229 → 178 | 171.39 → 171.34 |
| WhoAmI, concurrency 4 | 2,723 → 1,686 (−38.1%) | 220 → 190 | 363.62 → 356.07 |

The cache reduced sampled CPU across all four cases. Observed memory was mixed, with a 108.92 MiB increase in the busiest login window. That window accepted 17 of 35 memory samples for the candidate and 21 of 38 for the baseline. The largest sample gaps were 1,390 ms and 784 ms, respectively. The observed increase warrants a repeat memory capture before promoting the cache. The data do not resolve the contribution of collection timing or unobserved peaks between samples. Per-case CPU and memory evidence (local source: `docs/reports/kratos/wasm-local-benchmark/setup-profile.jsonl`)

The CPU capture ran one pair and measures both cache changes together. It does not separate the savings from migration discovery and registry defaults. The memory sum covers the instrumented Engine isolate. Native runtime allocations outside those counters, the separate verifier process, and peaks between samples are outside its coverage. The experiment exercised only the initialized PostgreSQL fixture. It did not execute database schema upgrade or rollback with the cached Wasm artifact.

## Rust feasibility

Cloudflare Workers supports Rust compiled to Wasm through `workers-rs`. Kratos’s registry, login, and session logic are Go implementations. A Rust Worker can call the retained Go Engine through a service binding. A Rust implementation of those same operations would need its own behavior and state handling. [Cloudflare Rust support](https://developers.cloudflare.com/workers/languages/rust/)

A bounded local Rust comparison could start with WhoAmI. Use the same signed-cookie policy, authoritative fresh session read, assurance checks, revoke and expiry cases, and stock response oracle. If that path qualifies, a login comparison would also need parity for fresh flow creation, CSRF, the native Argon2 contract, transactional session and device writes, and cancellation. Keep the stock fixtures and identical workloads so the comparison measures equivalent behavior.
