# Cold and warm browser login through WhoAmI

December 9, 2026. Compare the original Go/Wasm Engine, the immutable-setup-cache Go/Wasm Engine, and the Rust/Wasm browser login build. All three use stock Kratos v26.2.0 fixtures on local PostgreSQL and the exact same native Argon2 verifier executable. The Worker artifacts and synthetic identity profile match the earlier login-only comparison. [Login artifacts and stock fixture](rust-login-comparison.md) · Reproduction (local source: `src/experiments/kratos-wasm-benchmark/README.md#compare-cold-and-warm-chromium-sign-in-through-whoami`) · [Qualification task](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-browser-journey)

<a id="gate-wasm-browser-journey-local"></a>

## What the run measures

- Each attempt starts with a fresh Chromium context. The timer starts when Chromium navigates to the browser login endpoint, follows the login redirect, waits for the form, fills and submits it, and waits for the welcome page. Chromium then navigates to `/sessions/whoami`. The timer ends with the decoded response. The harness requires an active password session for the fixture identity and verifies that each fresh attempt produces a distinct session.
- Each cold trial restarts both workerd and the native verifier. The sampler checks both process identities. The browser and PostgreSQL are already running, and the OS file cache is warm. Readiness ends when the workerd listener is ready and the verifier has answered its health check. No login has run on either fresh process at that point. Launch-to-WhoAmI starts when the harness starts the new processes, after shutting down the prior pair. First-journey latency starts at browser navigation after readiness.
- Each of three fixture groups rotates the build order. An arm runs four serial cold trials, followed by 12 warm journeys at concurrency 1 and 12 at concurrency 4. Each warm case gets four warm-up journeys at its own concurrency. Warm workerd and verifier processes carry across those cases. The reported warm RSS includes pages retained from previous requests. The stock login, cookie interoperability, rollback, and restart fixture checks gate each arm.
- CPU is the OS user plus system CPU delta for each process. The sampler converts macOS Mach absolute ticks and verifies the conversion against an 80 ms CPU burn before taking any readings. Resident set size is sampled for workerd and the verifier at a requested 5 ms interval. The combined peak is the highest sum observed in one pass over both processes. Shared pages can appear in both RSS figures. [Apple libproc interface](https://github.com/apple-oss-distributions/xnu/blob/main/libsyscall/wrappers/libproc/libproc.h) · [Apple XNU time accounting](https://github.com/apple-oss-distributions/xnu/blob/main/bsd/kern/kern_resource.c)

The resource windows start after readiness. Cold resource captures cover the first browser journey. Warm resource captures cover the measured batch. The cold records include separate cumulative CPU at the start of the window, with the verifier health check included. RSS can miss peaks between samples and during process startup. Workerd RSS covers the full local process, including the caller and verifier relay, and can differ from the earlier Engine-isolate figures. Chromium, the fixture UI server, and PostgreSQL contribute to elapsed time. Their CPU and RSS are outside the service-process totals. The measurements apply to this local workerd setup.

## Latency results

All nine arms passed fixture parity and teardown. All **36 cold trials and 216 warm journeys** completed, with zero misses, errors, or failed warm-ups. The run used macOS 27.3 arm64, workerd 1.20261118.1, Miniflare 5.20261118.0-beta and Playwright 1.65.1. All three arms used the stock-generated Argon2id parameters `m=131072,t=1,p=36`. The setup row pins both Go modules, the Rust artifact, and the shared verifier binary. Aggregate evidence (local source: `docs/reports/kratos/wasm-local-benchmark/browser-journey.jsonl`)

Each latency percentile is the median of the three corresponding per-arm percentiles. Each arm contributes four cold trials and 12 warm trials per concurrency. A warm arm’s nearest-rank p95 is the slowest of its 12 trials.

| Build | Cold readiness p50 (ms) | First journey after readiness p50 (ms) | Cold launch to WhoAmI p50 (ms) | Warm c1 p50 / p95 (ms) | Warm c4 p50 / p95 (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original Go | 131.0 | 1,367.4 | 1,501.1 | 964.0 / 1,001.1 | 3,438.9 / 3,466.7 |
| Cached Go | 137.9 | 1,055.7 | 1,200.0 | 680.0 / 815.7 | 2,245.2 / 2,299.9 |
| Rust/Wasm | 89.2 | 181.4 | 271.3 | 152.3 / 169.0 | 242.6 / 271.6 |

## CPU and peak resident memory

Cold CPU is the median across fresh trials and includes process launch through the first valid WhoAmI. Warm CPU divides each batch’s CPU delta by its completed journeys and takes the median of the three batches. Combined CPU is computed before taking medians. CPU time is summed across threads and can exceed wall time. RSS is the highest observed peak across the corresponding captures. Cold RSS starts at readiness.

| Build | Mode | workerd CPU ms/journey | Verifier CPU ms/journey | Combined CPU ms/journey | workerd peak RSS MiB | Verifier peak RSS MiB | Combined peak RSS MiB |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original Go | Cold | 2,676.2 | 193.8 | 2,894.5 | 564.6 | 165.5 | 678.4 |
| Original Go | Warm c1 | 880.5 | 94.9 | 975.6 | 585.3 | 422.0 | 1,005.8 |
| Original Go | Warm c4 | 845.1 | 95.1 | 940.2 | 832.9 | 422.0 | 1,254.9 |
| Cached Go | Cold | 2,396.6 | 204.8 | 2,608.5 | 584.5 | 165.9 | 701.1 |
| Cached Go | Warm c1 | 619.9 | 95.4 | 715.3 | 604.4 | 421.2 | 1,025.2 |
| Cached Go | Warm c4 | 550.6 | 94.4 | 645.7 | 724.4 | 421.3 | 1,145.3 |
| Rust/Wasm | Cold | 119.8 | 195.4 | 317.0 | 91.9 | 165.4 | 256.2 |
| Rust/Wasm | Warm c1 | 14.7 | 94.1 | 108.7 | 106.5 | 421.6 | 528.1 |
| Rust/Wasm | Warm c4 | 13.5 | 95.7 | 108.9 | 116.2 | 421.6 | 537.7 |

With startup CPU removed, median combined CPU for the first browser journey was 2,590.8 ms for original Go, 2,300.8 ms for cached Go, and 144.6 ms for Rust. The verifier took about 94–96 ms CPU per warm journey and peaked at about 421–422 MiB RSS across all three builds. It accounts for most of the Rust path’s measured warm CPU and RSS. The largest observed memory sampling gap was 16.9 ms. The raw records keep per-arm peaks, RSS at the start of each window, and calibration results. Process evidence (local source: `docs/reports/kratos/wasm-local-benchmark/browser-journey.jsonl`)

These measurements compare the complete implementations. Rust uses an isolate-resident Wasm module and a narrower PostgreSQL path. Both Go variants construct the stock registry per request. The measured differences include the runtime, setup lifetime, SQL driver, and number and shape of queries.

The follow-up breaks down the verifier’s warm resident memory and retests the same browser journey with an environment-only Go memory setting. [Native verifier memory and tuning](verifier-memory-comparison.md)
