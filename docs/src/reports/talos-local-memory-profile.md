# Talos local reactor memory profile

## Question and scope

Does a two-project local Talos workload show a startup floor or continued memory growth, and does a test-only bounded reactor lifetime change those observations? This is local diagnostic evidence for [#199](https://github.com/aRustyDev/MaPi/issues/199), not hosted qualification or a production recycling design.

On December 4, 2026, the experiment ran against MaPi base `3edc95f3fd2c6d2eeae032ad20b8aa9e3dadd0db` plus the local experiment in this change, on macOS arm64, Node 26.14.0, Wrangler 4.165.0 and local workerd. The Talos Wasm was the exact 64,777,633-byte hosted artifact, SHA-256 `c702d306e13d72afe9c3351203347829895af1206b60267d12b6c7010ce6df4c`, copied from an existing local build; the experiment did not rebuild it. The experiment README at `src/experiments/talos-memory-lifetime/README.md` records configuration, reproduction and limitations.

## Method and results

Two independent processes used fresh local SQLite persistence and two synthetic project objects. Both issued one key per project, performed 200 sequential verifications per project against fresh storage, then verified rotation, denial of the old key, verification of the successor, revocation and denial of the successor. The second process dropped its test-only reactor references after every 25 completed calls. No deployed service, real credential or production store was used.

| Observation | Resident reactor | Test-only drop every 25 calls |
| --- | ---: | ---: |
| First warm project, current linear memory | 45.00 MiB | 45.00 MiB |
| Two warm projects, current linear memory | 45.00 / 45.00 MiB | 45.00 / 46.50 MiB |
| After 200 verifications each, current linear memory | 49.50 / 49.50 MiB | 44.00 / 44.00 MiB |
| Process-tree RSS increase from both warm to 200 checks | 79.72 MiB | 60.39 MiB |
| Verification and lifecycle elapsed time | 4,298 ms | 4,693 ms |

The observed per-reactor startup floor was about 45 MiB. The resident reactors' linear buffers each grew 4.5 MiB by the last verification sample; the recycling fixture's currently referenced buffers were smaller at that point. Process-tree RSS continued to grow in both trials. The recycling trial's cold RSS was approximately 185 MiB lower than the resident trial's, so their absolute RSS values are not directly comparable. RSS sums local process-tree resident sizes and may double-count shared pages. The elapsed interval includes verification, periodic sampling, rotation and revocation; it is not a steady-state throughput benchmark.

## Remaining gaps

The current linear buffer size is neither the live Go heap nor a measure of reclaimed memory. Dropping a JavaScript reference does not prove the previous reactor has been collected, and this small sequential experiment does not test concurrent calls, timer behavior, restart cost or isolate memory limits. The resident and test-only variants completed the synthetic lifecycle checks, but that does not establish safety of production recycling or a reduction in hosted memory. A useful next step is bounded Go heap/GC instrumentation or repeated controlled local profiles with isolate-level memory attribution, followed by a separately reviewed concurrency and lifecycle design before any hosted experiment.
