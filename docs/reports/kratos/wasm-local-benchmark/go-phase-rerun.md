# Kratos Go phases and Engine isolate memory

December 9, 2026. This follow-up uses the same local Kratos v26.2.0 and PostgreSQL fixture as the earlier stock login and WhoAmI benchmark. The Engine build retained Go function names, added phase timers, and skipped optional Binaryen. The input packed module SHA-256 was `2c0995726e7ffc45bef3f8fa42e33db3aa2ce548df163f5a38412df0e2e0cf45`. All captures used the same input module and verifier hashes. The full rerun kept DevTools detached and enabled native verifier queue observations. The diagnostic batches used 20 samples at each concurrency after six warm-ups. They ran CPU and memory capture separately. [Original benchmark](index.md) · Build and reproduction commands (local source: `src/experiments/kratos-wasm-benchmark/README.md`)

<a id="gate-wasm-go-phase-rerun"></a>

## Warm local rerun

**All 3,600 timed operations completed across the three accepted pairs, with zero failures or misses.** Each pair ran 100 timed samples after 20 warm-ups per workload, runtime, and concurrency. All ten local Wasm first-use probes passed in the replacement. The original first Wasm arm coincided with macOS system sleep and recorded ten failed timed operations and two failed warm-ups. The report retains that entire pair as evidence of the interruption. A fresh pair at the same sample counts replaced it in the summaries below. Subsequent measurements used a process-scoped sleep assertion. Original phase data (local source: `docs/reports/kratos/wasm-local-benchmark/phase-rerun.jsonl`) · Replacement pair (local source: `docs/reports/kratos/wasm-local-benchmark/replacement.jsonl`)

Each cell shows the median of the three accepted per-run p50 and p95 observations in milliseconds. The login row times password submit after a fresh stock flow. WhoAmI uses preseeded sessions. Browser sign-in spans navigation through the first active WhoAmI read.

| Timed operation | Stock c1 p50 / p95 | Go/Wasm c1 p50 / p95 | Stock c4 p50 / p95 | Go/Wasm c4 p50 / p95 |
| --- | ---: | ---: | ---: | ---: |
| Password submit | 22.87 / 29.70 | 228.57 / 250.77 | 68.64 / 87.49 | 871.17 / 1,369.90 |
| Preseeded WhoAmI | 1.10 / 1.32 | 205.05 / 222.32 | 2.16 / 3.42 | 790.07 / 1,016.17 |
| Browser sign-in | 130.26 / 138.11 | 912.92 / 959.82 | 227.87 / 249.42 | 3,338.86 / 3,734.67 |

## Go phase measurements

The phase timers separate registry creation, route setup, and `ServeHTTP`. Socket waits combine overlapping dial, read, and write awaits within each request phase. They include network and database time and time until the Worker resumes. The waits are subsets of their parent phase. Per-phase percentiles do not sum to the Go run percentile.

| Span, p50 / p95 in ms | Password submit c1 | Password submit c4 | WhoAmI c1 | WhoAmI c4 |
| --- | ---: | ---: | ---: | ---: |
| Go run total | 219 / 241 | 824 / 1,181 | 196 / 213 | 604 / 840 |
| Registry creation | 138 / 159 | 326 / 690 | 136 / 158 | 378 / 715 |
| Registry SQL socket waits | 4 / 12 | 199 / 558 | 5 / 12 | 242 / 584 |
| Route setup | 0 / 1 | 0 / 1 | 0 / 1 | 0 / 1 |
| Handler elapsed | 34 / 45 | 437 / 657 | 10 / 20 | 29 / 558 |
| Handler SQL socket waits | 15 / 24 | 407 / 631 | 6 / 15 | 24 / 552 |
| Verifier RPC within handler | 9 / 11 | 14 / 206 | 0 / 0 | 0 / 0 |

Registry creation was the largest measured Go phase at concurrency 1. Under concurrency 4, socket waits grew within both registry and handler phases. Outside these phases, the Go span also includes request decoding, request construction, response serialization, registry teardown and runtime scheduling. Route setup measurements frequently fell below the clock's 1 ms observation granularity.

The pinned registry creates its persister and embedded migration box during initialization. Migration checks, embedded-file parsing and Go runtime scanning appeared among the busiest leaves in the raw stack capture. [Pinned registry initialization](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/driver/registry_default.go#L586) · [Pinned persister construction](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/persistence/sql/persister.go#L87)

<a id="gate-wasm-handler-cpu"></a>

## Handler CPU samples

V8 sampled the local Engine at a requested 1 ms interval. There were 20 measured journeys per case. Login includes init, flow read, and submit. Named Go markers give direct attribution when visible in a sample stack. The CPU-only pass assigned additional active samples when the inspector clock bound was within 10 ms and the entire bounded sample fell in one Go phase. Different phases running across concurrent requests leave a sample unassigned. Browser navigation supplies stack attribution only. Counts describe sample coverage and do not establish exact CPU milliseconds per request. [DevTools Profiler](https://chromedevtools.github.io/devtools-protocol/tot/Profiler/)

| Workload | Registry | Handler | GC | Unassigned non-idle | Idle | Attribution |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Login c1 | 838 | 66 | 171 | 8,412 | 5 | Stack only. Clock bound was 14.46 ms. |
| Login c4 | 4,111 | 503 | 459 | 4,646 | 5 | Stack and phase correlation. |
| WhoAmI c1 | 1,976 | 27 | 52 | 1,028 | 2 | Stack and phase correlation. |
| WhoAmI c4 | 294 | 10 | 122 | 2,874 | 3 | Stack only. Clock bound was 11.80 ms. |
| Browser c1 | 1,088 | 69 | 195 | 11,256 | 5 | Stack only. |
| Browser c4 | 1,090 | 65 | 583 | 11,238 | 5 | Stack only. |

No route-setup sample could be attributed in these batches. The CPU evidence preserves direct stack counts, additional temporal counts, clock bounds, and the most frequent unassigned leaves. Native verifier and PostgreSQL execution take place outside the Engine isolate. CPU-only evidence (local source: `docs/reports/kratos/wasm-local-benchmark/phase-cpu.jsonl`)

<a id="gate-wasm-isolate-memory"></a>

## Peak observed Engine isolate memory

The loopback inspector confirmed distinct V8 isolate IDs for the caller and Engine. A 16 MiB Wasm calibration allocation changed V8 backing storage by 0 bytes. A 4 MiB ArrayBuffer increased backing storage by exactly 4 MiB. Each accepted sample adds V8 used heap, embedder heap, and backing storage to tracked Wasm linear memory. The before and after probes had to agree on tracked bytes and instance count. Weak references include retained Wasm memories until collection without permanently keeping them alive. [DevTools heap accounting](https://chromedevtools.github.io/devtools-protocol/tot/Runtime/#method-getHeapUsage)

| Workload | Concurrency | Peak observed (MiB) | Wasm linear at that sample (MiB) | Stable / attempted samples | Largest gap (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Login | 1 | 169.42 | 122.50 | 82 / 82 | 228 |
| Login | 4 | 431.49 | 377.00 | 22 / 35 | 768 |
| WhoAmI | 1 | 109.64 | 65.00 | 22 / 22 | 230 |
| WhoAmI | 4 | 363.38 | 310.50 | 8 / 10 | 763 |
| Browser sign-in | 1 | 173.51 | 126.75 | 185 / 192 | 233 |
| Browser sign-in | 4 | 434.38 | 379.75 | 65 / 74 | 816 |

The nominal polling interval was 25 ms. The Worker and inspector serialized probes behind active requests, so the largest observed gaps were 763–816 ms at concurrency 4. Native runtime and compiler allocations outside these counters, and any higher peaks between samples, remain unmeasured. These are sampled Engine-isolate totals for local workerd. The profile does not establish how a hosted build would report or enforce its memory budget. Isolate sampling evidence (local source: `docs/reports/kratos/wasm-local-benchmark/profile.jsonl`)

The follow-up leaves CPU outside the attributed samples, continuous memory high-water marks, SQLite/DO behavior, and workload overlap with operator traffic open. Stage 0010 and 0011 remain separate qualification gates. [Wasm qualification plan](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#gate-wasm-mvp-capacity)
