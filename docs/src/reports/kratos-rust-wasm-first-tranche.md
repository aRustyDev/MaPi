# Kratos Rust/Wasm first-tranche qualification

December 11, 2026. MaPi main at `389308184490dc14a579d79fbd9827bb43b298da`, branch `codex/first-tranche-kratos`. The prior local benchmark source was transferred read-only into this worktree and its login fixture extended to qualify browser cookie interoperability in both directions. No deployment or migration is needed to run the experiment. Reproduction steps are in `src/experiments/kratos-wasm-benchmark/README.md`. [Qualification plan](https://github.com/aRustyDev/MaPi/blob/389308184490dc14a579d79fbd9827bb43b298da/.agents/plans/kratos/delivery/wasm-qualification.md)

## Evidence scope

The three arms use the stock Kratos v26.2.0 fixture at MaPi source `1f65ad4b72d16a84fdf4b51db54b3fdf2472e866`, upstream Kratos `9d7085948039ffb8960160d4979f71527b5cf4d5`, digest-pinned PostgreSQL and stock containers, and the same native Argon2 verifier. The loopback harness pins Node 26.14.0, Playwright 1.65.1, Miniflare 5.20261118.0-beta and workerd 1.20261118.1. It runs a stock oracle, checks PostgreSQL directly, and disposes of its temporary containers, networks, volumes and processes.

The Rust/Wasm login Worker used Rust 1.99.0, wasm-bindgen-cli 0.2.129, pg 8.16.3 and esbuild 0.28.2. The rebuild reproduced the historical Wasm bytes and SQL digest. The generated JS bundle differs in path strings embedded by esbuild. The rebuilt bundle matches the prior JS after normalizing those path strings. Exact newly tested digests are in the evidence. The original and setup-cached Go builds are retained comparisons.

## Local result

The quick run passed on all three arms. Stock accepted a Worker-issued cookie and each Worker accepted a stock-issued cookie with the same session ID. The existing checks covered browser and JSON login, scope and denial, stock revocation with an active neighboring session, transaction rollback, an injected pre-commit abort, restart and independent session and device readback. The quick browser workload completed 3 cold and 12 warm journeys with zero failures or misses.

All nine arms passed stock parity and fixture teardown. Three rotated repetitions completed **36 cold and 216 warm Chromium journeys**, with zero misses, request failures or failed warm-ups. Each arm used four cold samples and 12 warm samples per concurrency. [Redacted aggregate evidence](kratos-rust-wasm-first-tranche.jsonl)

| Local whole-path metric | Original Go | Setup-cached Go | Rust |
| --- | ---: | ---: | ---: |
| First journey after readiness, median per-arm p50 | 982.32 ms | 770.39 ms | 138.06 ms |
| Warm journey at concurrency 4, median per-arm p95 | 2,494.42 ms | 1,750.25 ms | 206.80 ms |
| Warm workerd + verifier CPU at concurrency 4, median per journey | 674.74 ms | 487.87 ms | 95.77 ms |
| Warm workerd + verifier sampled peak combined RSS at concurrency 4 | 1,142.8 MiB | 1,138.2 MiB | 538.5 MiB |
| Uncompressed local module input bytes | 53,704,703 | 53,825,402 | 536,477 |

The first-use interval starts after workerd and the verifier become ready. The compared implementations include different setup lifetimes, SQL paths and host glue. The process sampler omits Chromium and PostgreSQL from its CPU and RSS totals. The evidence records sample counts, launch-inclusive first-use distributions, p50/p95/p99, process memory samples and module digests. The local measurements cover this exact profile. Hosted limits, upload bytes and thresholds stay under the deployment and capacity gates.

## Release gates

Advance the local Rust prototype. A hosted release decision still needs explicit key-custody and rotation evidence, alternate schema and in-flight flow handling, exact deployed routes and bindings, the selected Hydra grant composition, and the authorized 0010/0011 capacity and 0012 outage and recovery evidence. Verify serving revisions, independent rollback and teardown before promotion. No hosted Go exception is implied by the historical control. [Bounded capacity #227](https://github.com/aRustyDev/MaPi/issues/227) · [Runtime and release qualification](https://github.com/aRustyDev/MaPi/blob/389308184490dc14a579d79fbd9827bb43b298da/.agents/plans/kratos/delivery/wasm-qualification.md#private-mvp-capacity--00100012)
