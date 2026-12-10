# Local Kratos stock login and WhoAmI benchmarks

This run compared stock Kratos v26.2.0 in a local Container with the pinned packed Go/Wasm Engine in local workerd. Both used fresh synthetic PostgreSQL fixtures and stock WhoAmI. The Wasm path used the fixture's native Argon2 verifier. [Qualification tasks](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-poc) · [Local attribution task](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-mvp-attribution)

The follow-up adds Go phase timings, CPU sampling, and observed Engine-isolate memory including Wasm linear memory. The numbers on this page describe the original baseline. [Go phase and isolate profiling](go-phase-rerun.md)

The setup-cache prototype compares build-time registry defaults and migration metadata against the original per-request discovery path. [Cached setup comparison](setup-cache-comparison.md)

The Rust follow-up compares a focused WhoAmI path against both Go builds using stock-issued browser cookies, stock response parity and the same local workload. [Rust/Wasm WhoAmI comparison](rust-whoami-comparison.md)

The Rust browser login follow-up uses the same native verifier in all three builds and compares stock flow and session behavior on local PostgreSQL. [Rust/Wasm browser login comparison](rust-login-comparison.md)

The Chromium journey follow-up runs cold and warm browser login through the first valid WhoAmI. It measures workerd and the native verifier separately and together. [Cold and warm browser journey](browser-journey-comparison.md)

The native verifier follow-up profiles the warm Argon2 heap, screens Go memory settings, and compares the selected setting on the same Chromium journey. [Native verifier memory and tuning](verifier-memory-comparison.md)

**3,600 of 3,600 timed operations completed** across six local fixture arms, with 0 failures and 0 misses. All six parity checks observed wrong-password denial and an immediate 401 after Admin revoke. The neighboring session stayed active and independent PostgreSQL readback agreed.

## Run record

- **Date and source.** December 9, 2026. MaPi fixture `1f65ad4b72d16a84fdf4b51db54b3fdf2472e866`, Kratos source `9d7085948039ffb8960160d4979f71527b5cf4d5`. macOS 27.3 arm64, Node 26.14.0, Go 1.26.9, Miniflare 5.20261118.0-beta, workerd 1.20261118.1, Playwright 1.65.1 with Chromium revision 1255. Stock and PostgreSQL container digests, Node package versions and all input module hashes are in the evidence file.
- **Build.** The local PoC packer reproduced the original Wasm's initial memory byte for byte. This build used the pinned Go compiler without optional Binaryen. The input packed module hash is `1980af2fcefbdbd1f15277994a29cfc36b7f322aca2b895244854f79edd23a8e`. The input files used by workerd totaled 51,051,845 bytes before local instrumentation. This is a local file count. The test makes no upload size or platform startup observation.
- **Profile.** Local PostgreSQL and one synthetic password identity per fresh fixture. Separate browser contexts or cookie jars for competing attempts. The fixture uses the pinned stock `highest_available` default with password-only sessions. Observed stock-generated Argon2id parameters were `m=131072,t=1,p=36` in each arm. The Go/Wasm path delegates verification to the native process. Native stock verifies in-process. The comparison measures these complete local paths.
- **Command.** From the MaPi root, `node src/experiments/kratos-wasm-benchmark/run-local.mjs /absolute/path/to/local-build`. Resolve dependencies from the pinned checkout or pass `MAPI_KRATOS_BENCHMARK_NODE_MODULES` for an equivalent local install. `--quick` checks the harness and is separate from the reported run. Build and run instructions (local source: `src/experiments/kratos-wasm-benchmark/README.md`) · Redacted per-run aggregates (local source: `docs/reports/kratos/wasm-local-benchmark/results.jsonl`)
- **Workload.** Three paired repetitions with alternating order and a fresh database fixture per arm. Each case used 20 warmups and 100 scheduled requests at concurrency 1 and 4. Login starts a fresh flow, reads its UI, and submits the password. WhoAmI uses an existing session for timed reads. The Chromium timer starts at login navigation and ends at the first active WhoAmI response. The benchmark purges fixture sessions after each concurrency group and verifies local container, network and volume teardown per arm.

## Results

<a id="gate-wasm-login-whoami-local"></a>

### Warm operation timings

Milliseconds. Each cell is the median of the three per-run p50 and p95 values, in that order. Each per-run percentile uses nearest rank on 100 scheduled samples. The evidence file preserves per-run p99, accounting, and all numeric spans. Its percentiles are per-run summaries.

| Operation | Stock c1 p50 / p95 | Wasm c1 p50 / p95 | Stock c4 p50 / p95 | Wasm c4 p50 / p95 |
| --- | ---: | ---: | ---: | ---: |
| Login init | 3.36 / 3.92 | 206.84 / 227.56 | 5.59 / 8.54 | 775.22 / 964.75 |
| Flow read | 0.86 / 1.13 | 198.61 / 216.69 | 1.99 / 6.14 | 755.17 / 821.12 |
| Password submit | 21.12 / 27.36 | 229.69 / 255.86 | 57.36 / 74.16 | 866.41 / 1,240.31 |
| Preseeded WhoAmI | 1 / 1.16 | 205.72 / 225.54 | 1.97 / 4.13 | 795.37 / 1,107.35 |
| Chromium sign-in through active WhoAmI | 129.24 / 135.74 | 923.21 / 976.11 | 211.12 / 227.53 | 3,331.65 / 3,391.78 |

### Wasm path attribution

Milliseconds per request, summarized as the median of per-run p50 and p95, unless specified. The Go run span is elapsed time and includes SQL waits and verifier calls that occurred inside it.

| Request span | Password submit c1 | Password submit c4 | WhoAmI c1 | WhoAmI c4 |
| --- | ---: | ---: | ---: | ---: |
| Instance setup | 7 / 8 | 10 / 11 | 8 / 8 | 9 / 11 |
| Copy packed memory image | 3 / 4 | 3 / 4 | 3 / 4 | 3 / 4 |
| Go run | 220 / 246 | 828 / 1,182 | 196 / 216 | 601 / 809 |
| PostgreSQL dial | 1 / 8 | 1 / 184 | 1 / 8 | 3 / 360 |
| Traced SQL queries (sum per request) | 21 / 31 | 429 / 634 | 9 / 19 | 33 / 420 |
| Native verifier RPC | 9 / 10 | 15 / 206 | 0 / 0 | 0 / 0 |

Each observed instance copied 35,169,408 bytes (33.54 MiB). At concurrency 4, the median per-run p95 for WhoAmI linear memory at return was 65 MiB per instance. The p95 of active instances when WhoAmI instantiated was 4. These samples do not give peak whole-isolate memory. WhoAmI made zero verifier calls. The warm setup span was small relative to the Go run span. Separate registry construction, route dispatch and handler time inside Go before attributing that gap to a single function.

<a id="gate-wasm-local-first-use"></a>

### First-use WhoAmI

10/10 preseeded requests succeeded after recreating local workerd. All observed a first memory-image expansion. Local p50 was 556.35 ms and p95 was 823.16 ms, with image waits of 60 and 69 ms respectively. With ten observations, p95 is the maximum.

The main run reported verifier RPC time, which includes transport, queueing and native work. A separate `VERIFIER_TIMINGS=true` run with `--quick` exited 0 and captured native queue time for all four timed Wasm submissions. Both samples at concurrency 1 recorded 0.001 ms. At concurrency 4 the two samples were 0.001 and 7.489 ms, with a reported peak of one pending comparison. This validates the instrumentation. The sample is too small to characterize queueing under the full workload.

<a id="gate-wasm-local-postgres-faults"></a>

### Supplemental PostgreSQL behavior check

The pinned PoC control ran separately against the same input Wasm and native verifier artifacts and exited 0. It verified missing-CSRF and expired-flow denial, forced device-write rollback without a partial session or device, pre-commit cancellation, one clean retry, and committed-session continuity after Worker restart. It also checked logout, direct revoke, and denial of new password login when the verifier was stopped while an existing session could still be read. These checks used the original fixture and are outside the timing samples. [Pinned control and reproduction command](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/experiments/kratos-workers-poc/README.md#reproduce-locally)

## Measurement gaps

- **Compute attribution.** The Go run span includes per-request Go registry startup, handlers, host calls, SQL and wait. The socket and SQL spans may overlap with each other and with that parent. Active CPU, separate registry/handler spans, SQL pool acquisition versus commit, and native Argon2 active time and RSS still need instrumentation.
- **Memory and instrumentation.** Wasm linear-memory snapshots and image-copy size establish the sampled component costs. Whole-isolate peak, retained concurrency over time, full host-bridge copy counts, credential residency, and instrumentation overhead remain unknown. A zero from the Worker clock can represent a sub-resolution or unobserved interval. First-use samples establish a fresh local Worker and image expansion.
- **Parity scope.** The fixture exercises the PoC browser path and stock primary read. The proposed split Browser & Session Worker, final release fence, and optional Reader need separate coverage. Cases still open include rotated or expired sessions, stronger assurance, foreign-lane decisions, lost-commit reply, and an isolated database outage.
- **Workload scope.** This run covered PostgreSQL. SQLite/DO timing, a mixed workload with operator traffic, a second project lane, native first-use and the instrumented serving profile remain open. The local comparisons rank follow-up measurements for Go/Wasm and leave exact-candidate capacity and recovery gates open. [Stage 0010](../../../../.agents/plans/kratos/phase/0010-capacity-readiness/SPEC.md) · [Stage 0011](../../../../.agents/plans/kratos/phase/0011-sustained-capacity/SPEC.md)
