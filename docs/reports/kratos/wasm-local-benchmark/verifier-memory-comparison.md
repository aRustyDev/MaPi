# Native Argon2 verifier memory and Chromium A/B

December 9, 2026. Investigate the roughly 422 MiB warm verifier RSS in the local browser journey. The memory screen and browser A/B run the same pinned native Go 1.26.9 verifier executable. They change Go memory settings through the verifier child’s environment. All tests use the stock `argon2id` v19 parameters `m=131072,t=1,p=36`. [Earlier browser journey](browser-journey-comparison.md) · Reproduction (local source: `src/experiments/kratos-wasm-benchmark/README.md#profile-and-tune-the-native-verifier`) · [Qualification task](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-verifier-memory)

<a id="gate-wasm-verifier-memory-local"></a>

## Why warm RSS reaches 422 MiB

The verifier has a one-slot semaphore around Argon2 operations. A diagnostic build from the same pinned source attributed **98.24% of cumulative allocated bytes** to `argon2.initBlocks`. Across 24 comparisons it accounted for about **3.00 GiB of allocations**, or about 128 MiB per comparison. The two settings attributed the same number of bytes to that allocation site. The diagnostic build adds loopback counters and pprof hooks. The screen and browser A/B use the original executable. Default heap evidence (local source: `docs/reports/kratos/wasm-local-benchmark/verifier-memory-default.jsonl`) · Tuned heap evidence (local source: `docs/reports/kratos/wasm-local-benchmark/verifier-memory-limit192.jsonl`) · [Go heap profile semantics](https://pkg.go.dev/runtime/pprof) · [Pinned Argon2 implementation](https://github.com/golang/crypto/blob/v0.46.0/argon2/argon2.go)

By the third default comparison, RSS reached 423.2 MiB. Go reported 133.5 MiB in heap objects and 257.3 MiB on free, unreleased heap spans. Those classes account for about three Argon2 workspaces' worth of heap pages at the time of observation, even though the native semaphore admits one verification at a time. After 24 comparisons and one idle second, RSS was 423.5 MiB and Darwin physical footprint was 407.3 MiB. A forced GC brought heap objects down to 5.7 MiB while RSS stayed at 423.5 MiB. A diagnostic `FreeOSMemory` call then released most free heap pages and reduced physical footprint to 23.9 MiB. Resident accounting still showed 423.5 MiB. Go on Darwin advises the kernel that released heap pages are reusable, so they can remain resident until the OS reclaims them. [Go memory counter definitions](https://pkg.go.dev/runtime/metrics) · [Go Darwin page reclamation](https://go.dev/src/runtime/mem_darwin.go)

| Diagnostic snapshot | Default RSS / footprint (MiB) | `GOMEMLIMIT=192MiB` RSS / footprint (MiB) |
| --- | ---: | ---: |
| Verifier ready | 38.4 / 24.6 | 37.9 / 24.5 |
| After 1 comparison | 167.0 / 153.0 | 165.5 / 151.9 |
| After 3 comparisons | 423.2 / 407.2 | 293.8 / 152.3 |
| After 24 comparisons | 423.5 / 407.3 | 294.0 / 154.4 |
| After forced GC | 423.5 / 403.3 | 294.0 / 153.9 |
| After forced release | 423.5 / 23.9 | 294.0 / 27.9 |

The 192 MiB setting caused more frequent collection and release. The two diagnostic runs completed 12 default versus 47 tuned GC cycles between readiness and the 24th comparison. The tuned process still reached approximately 294 MiB RSS. Go applies `GOMEMLIMIT` to runtime-managed memory after subtracting released heap pages and permits temporary overshoot. [Go GC memory limit](https://go.dev/doc/gc-guide#Memory_limit)

## Screen on the exact verifier binary

Two runs per setting each start a new verifier, run its first two comparisons and six warm-ups, then run 24 timed comparisons at each concurrency. All settings accepted the pinned vector and denied a wrong password. Peaks are the maximum across the two repetitions at that concurrency. CPU is the median of per-batch CPU per comparison. HTTP p95 is shown as a range across repetitions. Screen evidence (local source: `docs/reports/kratos/wasm-local-benchmark/verifier-memory-screen.jsonl`)

| Setting | Concurrency | Peak RSS (MiB) | Peak physical footprint (MiB) | CPU ms/compare | HTTP p95 range (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Default | 1 | 422.4 | 409.1 | 120.1 | 17.3–27.3 |
| Default | 4 | 422.4 | 409.1 | 139.0 | 62.6–90.1 |
| `GOGC=25` | 1 | 543.7 | 407.3 | 126.2 | 18.6–30.9 |
| `GOGC=25` | 4 | 543.8 | 277.2 | 139.8 | 68.0–75.5 |
| `GOMEMLIMIT=192MiB` | 1 | 293.4 | 279.5 | 122.1 | 23.6–26.4 |
| `GOMEMLIMIT=192MiB` | 4 | 293.5 | 279.6 | 143.6 | 76.5–88.7 |
| `GOMEMLIMIT=160MiB` | 1 | 293.8 | 280.4 | 117.6 | 22.2–30.3 |
| `GOMEMLIMIT=160MiB` | 4 | 293.9 | 280.4 | 138.5 | 73.1–80.8 |

Both memory limits lowered peak warm RSS by about 129 MiB in the screen. `GOGC=25` alone produced variable RSS and had the highest observed peak. The browser A/B takes forward 192 MiB because its RSS reduction matched the tighter setting and it leaves more headroom for runtime-managed memory.

## Local Chromium A/B

Each of two fixture groups pairs default and `GOMEMLIMIT=192MiB` for original Go, cached Go, and Rust/Wasm. The within-build order reverses in the second group. Each arm repeats stock browser parity and runs four cold trials, then 12 timed journeys at concurrency 1 and 4 after four warm-up journeys per case. The timer goes through form submission, the welcome redirect, and the first authenticated WhoAmI response. Both services restart before each cold trial. CPU and memory use host process counters sampled with the same method as the preceding report, now with Darwin physical footprint in addition to RSS. [Browser journey boundaries](browser-journey-comparison.md#what-the-run-measures)

All **12 arms, 48 cold trials and 288 warm journeys** passed. Every arm passed stock Chromium login, cookie interoperability, denial, rollback, revocation and restart checks. The recorded PHC parameters matched and the fixture password credentials stayed unchanged in every arm. Timeouts, misses and failed warm-ups were zero. Browser A/B evidence (local source: `docs/reports/kratos/wasm-local-benchmark/verifier-browser-ab.jsonl`)

Each cell reports **default → 192 MiB**. Latency is the median of two per-arm p50s. Cold latency starts at process launch. Cold verifier peak RSS was **165.1–165.7 MiB** across both profiles when each trial began with a fresh verifier.

| Build | Cold launch-to-WhoAmI p50 (ms) | Warm c1 p50 (ms) | Warm c4 p50 (ms) |
| --- | ---: | ---: | ---: |
| Original Go | 1,506.4 → 1,495.5 | 941.6 → 959.7 | 3,453.8 → 3,430.0 |
| Cached Go | 1,179.0 → 1,177.8 | 659.6 → 674.0 | 2,216.1 → 2,232.5 |
| Rust/Wasm | 256.7 → 257.1 | 148.2 → 153.4 | 243.5 → 204.6 |

Warm peaks are the maxima observed in either repetition. CPU is the median of per-arm CPU per completed journey. Combined RSS sums workerd and verifier RSS at the same sampled point.

| Build | Concurrency | Verifier peak RSS (MiB) | Verifier peak footprint (MiB) | Verifier CPU ms/journey | Combined peak RSS (MiB) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original Go | 1 | 421.0 → 293.9 | 407.2 → 278.8 | 93.7 → 109.6 | 1,004.2 → 881.5 |
| Original Go | 4 | 421.1 → 293.9 | 407.1 → 278.8 | 94.2 → 111.1 | 1,148.1 → 1,019.3 |
| Cached Go | 1 | 421.9 → 293.7 | 408.3 → 280.0 | 93.2 → 110.3 | 1,016.3 → 892.2 |
| Cached Go | 4 | 421.9 → 293.8 | 408.3 → 280.0 | 93.4 → 111.5 | 1,137.9 → 1,013.4 |
| Rust/Wasm | 1 | 420.7 → 293.3 | 407.6 → 280.1 | 93.6 → 109.1 | 526.5 → 399.2 |
| Rust/Wasm | 4 | 420.7 → 293.4 | 407.6 → 280.1 | 97.9 → 113.6 | 536.8 → 409.0 |

The setting lowered verifier peak warm RSS by **127–128 MiB**, about **30%**, and added **roughly 16–18 ms of verifier CPU per warm journey**. Warm concurrency-1 p50 rose 1.9–3.5% across builds. At concurrency 4, the Rust median fell in both pairs and its median per-arm p95 rose from 271.6 to 288.1 ms. The two groups establish the local memory result and show the latency trade-off at this sample size. Forced collection and release were confined to the diagnostic process. The browser arms ran with the original verifier executable and the selected child environment only.
