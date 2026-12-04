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

## Local boot and gateway size investigation

On December 4, 2026, an isolated checkout at MaPi `ecbbc4833244d019920977a999e9390651bab7f5` investigated whether the upstream admin boot path accounts for the size or startup floor. It used Talos OSS `7fd7c2131500c3ce09006672e2aef66f9a96d9c3`, Go 1.26.9 (`wasip1/wasm`, `c-shared`, `-trimpath`, `-ldflags=-s -w`), Node 26.14.0, Wrangler 4.165.0 and local workerd on macOS arm64. The copied generated build tree contained the pinned source and the current overlay and build-script patches. The same tree and toolchain built both comparisons. No hosted service was contacted.

Replacing the full `boot.HTTPHandlerFromDependencies` wiring with the same factory-created admin and public services, upstream admin adapter, upstream `GatewayServer`, CORS and security middleware yielded a 64,157,822-byte Wasm before formatting, versus a 64,777,633-byte baseline, a reduction of 619,811 bytes (0.59 MiB). The candidate's SHA-256 was `ba2a3e54ccce5b9b72d622f711d767776ef2e0c0a773e4e39af586ec8b8c2b0d`; the locally rebuilt baseline was `b480c49598df40ac77c79095f08c85a677c5412047c7e857cc5640c261d958d6`. These hashes differ from the hosted artifact and do not identify deployed code. Formatting the candidate produced 64,157,106 bytes and SHA-256 `7fecbd60c7f3933116adab39386ccde3f75faf6605f023ffb2b26e97fca274f8`.

The local synthetic `verify.mjs` lifecycle suite passed both before and after formatting. It exercised the generated SDK, issue, verify, rotate, revoke, post-acknowledgment denial, cross-project isolation, injected rollback, restart and delayed maintenance. The configured fixture was `src/experiments/talos-poc/wrangler.jsonc` without a named environment and used temporary isolated persistence. Expected fault-injection errors appeared in local logs. This is not a complete authorization, hosted load or concurrency qualification.

The existing two-project memory fixture ran once for each pre-format candidate and baseline with 200 sequential checks per project. Resident baseline warm linear buffers were 45 and 46.5 MiB, growing to 49.5 and 52 MiB; candidate buffers were 44.75 and 44.75 MiB, growing to 49.5 and 49.5 MiB. The baseline and candidate cold process-tree RSS differed by about 193 MiB, so their absolute RSS values are not comparable. Linear memory is not live heap; one short trial cannot establish an effective memory reduction or predict hosted isolate behavior. Recycling in this fixture remains diagnostic only.

A separate exploratory adapter forwarded only issue, get, list, rotate, revoke and verify to the same upstream services and embedded the generated unimplemented server for other operations. With all generated gateway registrations retained it built to 64,165,389 bytes. Filtering the twelve other generated server registrations reduced it to 64,046,553 bytes; neither variant was lifecycle-validated or retained. The filtered artifact remains over 61 MiB before JavaScript. The stripped baseline comprised approximately 35,042,215 code-section bytes and 29,588,041 data-section bytes. An unstripped selective-adapter build added 2,471,526 bytes of name metadata; its largest individual code bodies included CEL standard-library initialization (133,139 bytes), language display initialization (73,282), and JSON schema validation (65,930). Unused upstream admin method names remained in that build. These observations identify no single small removal that reaches the proposed 55 MiB bundle target. No runtime change is recommended from this experiment alone; #199 remains open.

## Binaryen size experiment

The same local build tree produced the 64,777,633-byte baseline above with Go 1.26.9. A separate native Binaryen `wasm-opt version 133 (version_133)` run used:

```sh
wasm-opt -Oz --enable-bulk-memory --enable-nontrapping-float-to-int baseline.wasm -o optimized.wasm
```

The resulting Wasm was 56,629,608 bytes (54.01 MiB), SHA-256 `ec92ac9ec4cb337c1baea1829fd20bba77df4183a6fb91ac3943fdfb3aef2088`: 8,148,025 bytes (12.58%) smaller than the baseline. With this artifact, `node src/experiments/talos-poc/verify.mjs` passed the native and Worker generated SDK and synthetic lifecycle suite, including immediate post-acknowledgment denial, isolation, injected rollback, restart and delayed maintenance. Expected fault-injection errors appeared in local workerd logs. `wrangler deploy --config src/workers/talos/wrangler.jsonc --env staging --dry-run` reported 55,359.26 KiB (54.06 MiB) uncompressed and 12,223.87 KiB gzip. This was a local dry run; no deployment or hosted validation occurred.

The optimizer came from an existing local `binaryen-version_133` macOS arm64 distribution. Its archive SHA-256 was `ad66da82ac13f163e424b1643f16c6dfcccc98b5966296b43e52d3cab04f84a8`. The executable dynamically loads `libbinaryen.dylib`; pin the entire verified release archive, including the library, for offline reproduction. The archive hash matches the [official Binaryen 133 release asset](https://github.com/WebAssembly/binaryen/releases/expanded_assets/version_133). The opt-in build accepts only this archive on macOS arm64, verifies its hash before extraction, checks the version and validates the optimized module and its imports and exports. Hosted qualification, ongoing optimizer maintenance and broader compatibility remain open.

In one local two-project resident trial, optimized warm linear buffers were 45 and 46 MiB, reaching 49.5 and 52.5 MiB after 200 sequential verifications per project. The same-tree unoptimized baseline measured 45 and 46.5 MiB warm and 49.5 and 52 MiB at 200 checks. This does not show a reduction in the per-object linear memory floor; the trials' cold RSS baselines differed, so RSS does not establish a hosted memory improvement. The local bundle passes the proposed 55 MiB size target, but the memory, hosted capacity, audit and authorization gates remain open.

The integrated opt-in build was then run from the pinned Talos checkout with `TALOS_BINARYEN_ARCHIVE` selecting that verified archive. It produced the same 56,629,608-byte size, with SHA-256 `faa7c4dd84c5f407b5d7305c89226420882b51de44d447081b01f27c22376e63`; the changed digest reflects a separately rebuilt input. The full local SDK and lifecycle suite passed again and the local staging-config dry run reported 55,359.26 KiB uncompressed. A wrong archive failed the build and left no Wasm output. A default build without the opt-in produced the original 64,777,633-byte size. Wasm interface checks compare names and kinds, not function signatures, and do not replace behavioral or hosted testing.

A subsequent integrity revision moved the opt-in raw and optimized files into a private same-filesystem directory, atomically publishing only the validated optimized output. A bad archive left the prior published Wasm byte-for-byte unchanged. The optimizer and bundled library came from the verified archive and ran with `DYLD_*` and `LD_*` environment overrides removed; a positive build passed with bogus loader override variables supplied to its parent. That run recorded raw SHA-256 `fdc006e7b9c594277fc9807ee299b645673b510ab2a3197e1657ce2bd6be6896` and optimized SHA-256 `04d38996fa3cf0285ae3515bca40a5e05dff3e06976518a693e58acfe919de61`, with the same 64,777,633 and 56,629,608 byte sizes. The SDK and lifecycle suite passed for this optimized output. Repeating optimization of the identical earlier raw artifact (`b480c49598df40ac77c79095f08c85a677c5412047c7e857cc5640c261d958d6`) produced byte-identical output (`ec92ac9ec4cb337c1baea1829fd20bba77df4183a6fb91ac3943fdfb3aef2088`). This is one same-input check; separately built Go artifacts had different hashes, so it is not a claim of reproducible builds across invocations.

## Instrumented Go heap snapshots

On December 4, 2026, after the hosted schedule ended, a local synthetic two-project run measured Go heap counters in the Binaryen-optimized reactor. The isolated checkout was based on MaPi `dab267b866d24a42c3ed308dbdb7408ae9406ffa` plus the local diagnostic in `src/experiments/talos-heap-profile/`. It used pinned Talos OSS `7fd7c2131500c3ce09006672e2aef66f9a96d9c3`, Go 1.26.9, Binaryen 133, Node 26.14.0, Wrangler 4.165.0 and macOS arm64 local workerd. The sole diagnostic Go addition was an exported `runtime.ReadMemStats` snapshot; the production overlay and GC settings were unchanged. The diagnostic raw Wasm SHA-256 was `3d70733d4656b4e5d4d6a3dec36d8430df6b6db9509ece32d19daaecee960dcf`, and its optimized 56,631,459-byte artifact SHA-256 was `f7b148b5be7e5208f4b2aba8bd627a4f4d088e4ae05a8d9c8ab7f1c13a26f4c6`. This instrumented artifact is not deployable evidence and is not the hosted artifact.

The fixture initialized two isolated SQLite-backed objects, issued one synthetic key per project, then performed 200 sequential verifications for each, followed by rotation, predecessor denial, successor verification, revocation and denial. All assertions passed using `src/experiments/talos-heap-profile/wrangler.jsonc`, no named environment and temporary local persistence. The elapsed 2,854 ms includes verification, snapshots, rotation and revocation; it is not a throughput benchmark.

| Snapshot | Linear memory, projects A / B | Go HeapAlloc, A / B | Go HeapSys, A / B | Go NumGC, A / B |
| --- | --- | --- | --- | --- |
| Initialized, before issue | 42.50 / 42.50 MiB | 7.36 / 7.60 MiB | 8.72 / 8.75 MiB | 2 / 2 |
| After issue | 45.00 / 46.50 MiB | 9.59 / 11.53 MiB | 11.25 / 12.75 MiB | 3 / 2 |
| After 200 verifications each | 50.00 / 51.50 MiB | 13.62 / 14.90 MiB | 15.38 / 16.88 MiB | 4 / 3 |

`HeapAlloc` includes allocated objects not yet collected and is not a post-collection live-heap measurement. `HeapSys` is Go heap address space, not the entire Wasm buffer. The difference between linear memory and `HeapSys` is not attributed by these counters and must not be interpreted as a specific reclaimable component. The memory sampling and the diagnostic export may perturb allocation and scheduling. This single sequential run suggests both a substantial startup buffer outside the reported heap reservation and growing reported heap, but does not establish hosted isolate attribution, whether lowering `GOGC` helps, or any safe runtime mitigation. Process-tree RSS remains a local approximation that may double-count shared pages. The experiment README at `src/experiments/talos-heap-profile/README.md` gives reproduction and limitations; the diagnostic artifact must never be deployed.

The local diagnostic was subsequently isolated from the normal artifact path: its builder reconstructs the source in a private tree under `.mapi/talos-heap-profile/`, and the local-only Wrangler fixture aliases the runtime to that private tree. With the previously built diagnostic Wasm copied there, the two-project fixture passed again, including its lifecycle checks. The normal staging-config dry run separately packaged the uninstrumented Wasm with SHA-256 `b480c49598df40ac77c79095f08c85a677c5412047c7e857cc5640c261d958d6`, rather than the diagnostic artifact. An unexpected field added to the ignored profile manifest did not appear in the runner's output. That fixture retest reused the prior verified diagnostic artifact. No deployment occurred.

The private-tree builder was subsequently executed on December 4, 2026, at diagnostic revision `49e8f3e` using the pinned Talos checkout and verified Binaryen archive. It produced a 56,631,459-byte optimized diagnostic artifact with SHA-256 `40248e3f60a6aa394e3215e62f7859e5e5dfdad30392c52da03f605999614844` (raw SHA-256 `b7a4346ddcb5075693acc0c65e3281460680d8422b454ae1db8f7a2556d40187`). The local profile passed the two-project issue, verification, rotation and revoke assertions. Linear memory measured 42.5 / 42.5 MiB after initialization and 50 / 52 MiB after 200 checks per project. The normal `.mapi/talos-poc/talos.wasm` SHA-256 remained `b480c49598df40ac77c79095f08c85a677c5412047c7e857cc5640c261d958d6` before and after the build and profile. This confirms the local build path and observed separation, not byte-identical Go builds or hosted performance.

## Local GC tuning and initial memory attribution

On December 4, 2026, an isolated checkout at MaPi `eadc91d5e84228530a3ae9dffaea482e5bf0e5d8` compared the existing two-project heap fixture with a diagnostic reactor setting `runtime/debug.SetGCPercent(50)` from the Wasm main package's `init`. The comparison used pinned Talos OSS `7fd7c2131500c3ce09006672e2aef66f9a96d9c3`, Go 1.26.9, Binaryen 133 `-Oz`, Node 26.14.0, Wrangler 4.165.0, and macOS arm64 local workerd. Both projects retained separate reactors and SQLite Durable Objects throughout each run. The default reactor was the earlier private-tree diagnostic artifact (`40248e3f60a6aa394e3215e62f7859e5e5dfdad30392c52da03f605999614844`); the GC 50 diagnostic artifact was 56,633,268 bytes, SHA-256 `e32a4026e01b35211e1e8f8c0a2e50b662ac6deef6ee1881e8999d5bd915f54b` (raw `63d2ef3319b1a861542288ee75a79c33f88fab33b0d53654c053690441542022`). These are separately built, instrumented local artifacts, not the hosted artifact.

| Observation | Default, two runs | GC 50, two runs |
| --- | --- | --- |
| Initialized linear memory, A / B | 42.5 / 42.5 MiB in both | 42 / 41.5 and 42 / 42 MiB |
| After 200 verifications each | 50 / 52 and 50 / 51.5 MiB | 48 / 47.5 MiB in both |
| HeapAlloc after 200 checks, A / B | 13.47 / 14.95 and 13.65 / 15.13 MiB | 10.79 / 10.57 and 10.87 / 11.12 MiB |
| NumGC after 200 checks, A / B | 4 / 3 and 4 / 4 | 7 / 7 and 6 / 7 |
| Verification and lifecycle interval | 2,261 and 3,649 ms | 14,340 and 3,684 ms |

Each profile passed issue, 200 sequential verifications per project, rotation, predecessor denial, successor verification, revocation and denial. The GC 50 artifact also passed the separate local native and Worker SDK and lifecycle suite, including cross-project isolation, injected rollback, workerd restart and delayed maintenance. Expected fault-injection errors appeared in local logs. The interval includes requests and snapshots, is highly variable, and is neither CPU time nor a latency benchmark. These short tests suggest a modest linear-memory reduction, not a demonstrated hosted capacity improvement or acceptable CPU tradeoff; they do not justify changing the runtime setting.

For a broader default-GC snapshot, a second diagnostic export added `StackSys`, `MSpanSys`, `MCacheSys`, `BuckHashSys`, `GCSys`, `OtherSys`, and `Sys` to the existing `runtime.ReadMemStats` values. Its optimized Wasm was 56,631,546 bytes, SHA-256 `01148870b3d2fa2fda378a4452f1644b78a34f681b2ed9273d61eeb52084f891` (raw `071f5013c2cbb5fb9c3e7774eea391f8d951ef69ccbdb186387bd178d8983aa2`). The two-project fixture passed again. At two-project initialization, each buffer was 44,564,480 bytes (42.5 MiB); each Go `Sys` was 12,713,984 bytes, including `HeapSys` of 9,142,272 / 9,175,040 bytes and `GCSys` of 2,704,960 / 2,689,600 bytes. At 200 checks the buffers were 52,428,800 / 52,953,088 bytes and `Sys` was 20,578,304 / 21,102,592 bytes. `Sys` is Go runtime accounting, not the whole Wasm buffer, and its categories must not be added to the module's data section as though they were disjoint physical allocations.

The same extended diagnostic's optimized Wasm memory section declares 496 initial 64 KiB pages, or 32,505,856 bytes (31 MiB), before Go initialization grows the buffer. Parsing its data section found 100,000 active data segments with 28,781,309 payload bytes and a highest exclusive initialized address of 31,188,234 bytes (about 29.74 MiB); the earliest offset was 647,683. The 29,589,390-byte data *section* also includes encoding overhead. The high-water address is an extent, not a count of distinct occupied bytes; offsets may have gaps or overlap. It is not the total module size or the initialized runtime buffer. The unoptimized build had the same initial 496 pages and a slightly different data high-water address, 31,188,264. An unstripped build added a 2,546,149-byte custom section, but a usable data-address symbol attribution was not obtained; the presence of that metadata does not identify which libraries occupy the initialized data. The existing CEL, schema, and generated descriptor observations are candidates for investigation, not evidence that any particular component accounts for the floor.

To reproduce the comparison in an isolated checkout, use the pinned source and ordinary build from the local-only heap fixture's `src/experiments/talos-heap-profile/README.md`, retaining a private generated source tree and adding a Wasip1-only main-package file calling `debug.SetGCPercent(50)` in `init`. Rebuild with Go 1.26.9, `GOOS=wasip1`, `GOARCH=wasm`, `CGO_ENABLED=0`, `-trimpath`, `-ldflags=-s -w`, and `-buildmode=c-shared`; optimize with the verified Binaryen 133 archive and the flags documented above. Update the private fixture manifest with the new raw and optimized SHA-256 values, and run the fixture in separate processes for each setting. For the broader snapshot, extend the private diagnostic export and its fixture decoder with the seven named counters, without the GC-setting file. To reproduce section values, decode the Wasm memory section's minimum pages and each active data segment's constant offset and payload length; calculate the maximum offset plus length. The diagnostic export, rebuilds and fixture are local-only and must not be deployed. Sampling, garbage not yet collected, separately built artifact hashes, page allocation, runtime accounting, concurrency and hosted isolate behavior remain limitations.

## Exploratory direct machine verification

At MaPi `eadc91d5e84228530a3ae9dffaea482e5bf0e5d8`, an isolated
local-only prototype bypassed the HTTP recorder and gateway for private machine
verification. The existing Talos admin adapter delegates to pinned upstream
`service.Public.VerifyAPIKey`; the prototype invokes that same service after the
existing issued-credential routing check. It keeps the current project-named
Durable Object, fresh SQLite reads and final generation fence. The managed HTTP
and lifecycle routes remained on their existing gateway. The prototype created
a second public verifier during reactor initialization and is not a deployable
change.

On macOS arm64, Go 1.26.9 and Wrangler 4.165.0, two separate local workerd
processes ran the existing synthetic heap fixture with the same unoptimized
base and heap instrumentation. Only the prototype included the direct path. Each verified two freshly issued keys
200 times per project, then checked rotation, predecessor denial, successor
verification, revocation and denial. Including snapshots and lifecycle, the
baseline elapsed 1,923 ms and the direct prototype 1,469 ms in one run each.
At 200 checks, baseline linear buffers were 50 and 52.5 MiB; prototype buffers
were 49.5 and 50 MiB. These samples are sensitive to GC and scheduling; they
are not per-request latency distributions, allocation counts, or hosted memory
measurements. Baseline Wasm SHA-256 was
`98bc852fdfb6f4de638034c5a108ba18cd99d8af885909365a498f56e1423146`;
prototype SHA-256 was
`031be65db962917b1b37f5e1a9dc745f66f6433af22273c0021a4cdbb78bb087`.
Both include the diagnostic heap export and neither is the optimized hosted
artifact.

The prototype also passed `node src/experiments/talos-poc/verify.mjs` with
local native servers and `src/experiments/talos-poc/wrangler.jsonc`, no named
environment and temporary isolated persistence. That suite covered generated
SDKs, expiry, revoke, project isolation, rollback injections and restart;
expected injected-failure logs appeared. No hosted calls or credentials were
used.

The gateway supplies request and gRPC context that the exploratory direct call
did not reconstruct. The existing machine request has no forwarded IP fields;
the prototype's absent IP resolves to nil and upstream CIDR restrictions fail
closed, but equivalence across all context-dependent behavior, response
mappings and malformed input has not been established. The prototype also
constructs a second verifier, so startup memory and side effects require study.
Before proposing a runtime change, use a shared service instance, preserve the
gateway's effective context, compare direct and gateway decisions over a full
differential matrix, measure per-call allocation and repeat controlled timings,
and rerun the held-generation and owner-fence tests. This observation leaves
[#199](https://github.com/aRustyDev/MaPi/issues/199) open.

## Direct verification differential

At MaPi `83d195e12bf67d53dcd19db2b9b956883bee7620` plus the local
experiment, the pinned boot API permitted a single upstream `Public` and `Admin`
instance to be wired through `NewAdminOnlyAdapter` and `PreBuiltAdmin`; both the
gateway and direct call used that same adapter. The experiment rebuilt only a
temporary local reactor and recreated the effective empty-request client IP,
cache, gRPC transport and gateway path annotation context for the direct call.
No upstream verifier or hash code was changed. The full procedure and limits
are in the [local fixture](https://github.com/aRustyDev/MaPi/tree/main/src/experiments/talos-direct-differential).

On macOS arm64, Go 1.26.9, Node 26.14.0 and Wrangler 4.165.0, the fixture
passed the sequential synthetic matrix in local workerd using temporary SQLite
storage. It compared valid, malformed, uninitialized and foreign project,
expiry, rotation, revocation, wrong-IP restriction and injected verifier read
failure outcomes. Both implementations returned unavailable for independent
injected read failures; a mismatched project/owner denied in both. It compared
SQLite change counters around the wrong-IP denial. The fixture used no hosted
services. Its prior short timing comparison measured a separate prototype and
cannot be attributed to this shared-context version.

This is a bounded equivalence test, not proof of complete gateway context,
all malformed inputs, concurrent behavior, end-to-end permission and owner
fencing, or hosted performance. More exhaustive differential and held-revoke
checks are required before considering a runtime change; #199 remains open.

A follow-up at `9f000a612008be30e81aad09ac18bc5904f03e7e` plus the
fixture correction repeated the local matrix. The initialized-project test now
checks that project A's key allows in A both before and after its denial in B,
then verifies B's own key. Both injected read-failure controls returned 204;
each corresponding unavailable result was followed by an allow using the same
key. The runner checked nine relevant generated upstream source preimages
against pinned Talos commit `7fd7c2131500c3ce09006672e2aef66f9a96d9c3`
and the generated Wasm entry against the tracked overlay before the run. Those
checks do not authenticate the entire generated tree or prebuilt native tools.
The corrected local loopback matrix passed; the same limitations above apply.

The shared-service experiment was sampled separately on macOS arm64 with Go
1.26.9, Node 26.14.0 and Wrangler 4.165.0 at experiment revision `0963b78`.
Two sequential local trials each interleaved 250 requests per path per project
with the same warm keys and request shape, after 20 warmups per path and project.
Both paths used the same unoptimized Wasm with the diagnostic heap export,
SHA-256 `cf36fb41cf8d098506b39e44f2c961bb74c1187e241016dd134543ff9b096d44`.
The measurements include localhost HTTP and Durable Object RPC.

| Trial and project | Gateway p50 / p95 | Direct p50 / p95 |
| --- | ---: | ---: |
| 1 A | 2.919 / 4.028 ms | 2.734 / 4.133 ms |
| 1 B | 2.896 / 4.178 ms | 2.713 / 3.920 ms |
| 2 A | 2.609 / 3.910 ms | 2.488 / 4.028 ms |
| 2 B | 2.655 / 4.143 ms | 2.466 / 3.819 ms |

The two trials took 2,951 ms and 2,773 ms. The direct call saved 0.12–0.19 ms at
the median, with mixed p95 results. This comparison provides no allocation
counts or hosted evidence. The earlier 1,923-to-1,469 ms comparison included
lifecycle and diagnostic work with a distinct prototype, so it cannot establish
the shared-service path's request latency. The direct path remains experimental.

## Local longer-running Go memory-budget comparison

On December 4, 2026, an isolated checkout of MaPi `f04b9b76fe18df53cc12c70828801c01dc653f47` compared per-reactor Go memory settings using pinned Talos OSS `7fd7c2131500c3ce09006672e2aef66f9a96d9c3`, Go 1.26.9, Binaryen 133 `-Oz`, Node 26.14.0, Wrangler 4.165.0 and macOS arm64 local workerd. The existing diagnostic heap fixture was extended locally to perform 1,000 sequential verifications for each of two synthetic projects, sampling each after 200, 500 and 1,000 checks, then checking rotation, predecessor denial, successor verification, revocation and denial. Each trial used a separate workerd process with temporary SQLite persistence and one resident reactor and SQLite Durable Object per project. Both artifacts and measurements were local diagnostics.

| Setting | Linear memory A / B after 1,000 checks, MiB | Go GC counts A / B | Verification p50 / p95 / p99, ms | Process-tree CPU, seconds |
| --- | --- | --- | --- | --- |
| Default, run 1 | 62.06 / 65.5 | 6 / 6 | 2.77 / 4.25 / 6.32 | Not sampled |
| Default, run 2 | 63 / 62.56 | 6 / 6 | 2.66 / 3.93 / 5.81 | 6.68 |
| 16 MiB soft Go limit, run 1 | 52.5 / 52.5 | 56 / 53 | 3.72 / 5.51 / 9.06 | Not sampled |
| 16 MiB soft Go limit, run 2 | 52.5 / 52.5 | 53 / 50 | 5.81 / 13.69 / 44.94 | 13.65 |
| 24 MiB soft Go limit, run 1 | 54.5 / 54.5 | 15 / 14 | 3.35 / 5.05 / 7.78 | 8.19 |
| 24 MiB soft Go limit, run 2 | 54.5 / 55 | 15 / 19 | 2.96 / 4.99 / 8.35 | 7.18 |
| GC percent 50, one run | 56.5 / 56.5 | 12 / 12 | 3.04 / 4.43 / 7.34 | 7.63 |

Each timing distribution pools the 2,000 sequential local loopback verification calls, measured around the client call with `performance.now()` and sorted with the zero-based index `floor(n * percentile)`. The distribution measures sequential loopback traffic. CPU is the difference in summed `ps` process-tree CPU times before the verification loop and after lifecycle checks. It includes both Wrangler and workerd. The verification-and-lifecycle elapsed intervals were 6,178 / 5,901 ms default, 8,159 / 15,143 ms at 16 MiB, 7,352 / 6,732 ms at 24 MiB, and 6,823 ms for GC 50. Runs were sequential and the CPU sample was added after the first two. Ordering and local scheduling can affect comparisons. All fixture assertions passed. The 24 MiB diagnostic also passed the separate synthetic native and Worker SDK, lifecycle, isolation, injected rollback, workerd restart and delayed maintenance suite. Expected injected-failure errors appeared in local logs.

The default reused the earlier instrumented optimized artifact SHA-256 `40248e3f60a6aa394e3215e62f7859e5e5dfdad30392c52da03f605999614844` (raw `b7a4346ddcb5075693acc0c65e3281460680d8422b454ae1db8f7a2556d40187`). The 16 MiB diagnostic was 56,632,207 bytes, optimized SHA-256 `474d9a5b2202c4a3e55539a944cbae1b39e9c8bc228a97b1c2765e4e72f437f0` (raw `d9d55c449b3f0743be0dcf98c7d0f3282aaafb75b4a95fea33e948d9b5fadcfc`). The same-size 24 MiB diagnostic was `03d9b2521ffc047d8cf001e3528d3cfbb12e84181fde04c9a41fcb303d2c3c41` (raw `df8f1df57b7cd1b5fd65f53443dc6bb1a9b69d04c380cc1b5c084a8132f100b7`). The GC 50 artifact was the one identified in the preceding section. The hashes identify the separately compiled artifacts.

To reproduce in an isolated checkout, follow `src/experiments/talos-poc/README.md` and `src/experiments/talos-heap-profile/README.md` to obtain the pinned generated source and the verified Binaryen archive. Copy the generated source and its sibling `logrus` replacement to a private scratch tree. Copy `src/experiments/talos-heap-profile/profile_wasip1.go` into its `cmd/talos-wasm` directory. For each soft-limit variant add a Wasip1-only main-package file containing `import "runtime/debug"` and `func init() { debug.SetMemoryLimit(24 << 20) }`, substituting 16 for the other variant. Omit it for default and use `debug.SetGCPercent(50)` for GC 50. From the scratch source, build and optimize using the pinned archive's executable:

```sh
GOWORK=off GOTOOLCHAIN=go1.26.9 GOOS=wasip1 GOARCH=wasm CGO_ENABLED=0 \
  go build -trimpath -ldflags='-s -w' -buildmode=c-shared -o /tmp/talos-profile-raw.wasm ./cmd/talos-wasm
/path/to/verified/binaryen-version_133/bin/wasm-opt -Oz \
  --enable-bulk-memory --enable-nontrapping-float-to-int \
  /tmp/talos-profile-raw.wasm -o /tmp/talos-profile.wasm
```

Place each diagnostic artifact only in the heap fixture's private tree, update its manifest with the raw and optimized SHA-256 and optimized byte count, and run `node src/experiments/talos-heap-profile/run.mjs` after locally extending its loop to 1,000 per project, adding samples and timing as described above. Use separate local workerd processes and persistence for each run. The full lifecycle suite uses `node src/experiments/talos-poc/verify.mjs` with the diagnostic artifact only in a separate isolated fixture tree. Use the diagnostic files only in disposable local fixtures.

The Go limit sets a soft target for memory accounted for by the Go runtime. The initialized Wasm buffer stayed near 42 MiB. The 24 MiB setting reduced observed growth in this small workload while increasing collection and measured CPU and tail times. The 16 MiB setting showed a substantially larger CPU and tail penalty. Isolate-wide memory, long-run performance, concurrent behavior and hosted capacity remain unverified. The limits and GC setting remain diagnostic only.

## Local memory during concurrent verification

On December 4, 2026, an isolated checkout of MaPi `6ee7640c51eeda1bf3da6cee063dabd3518d965a` used the default-GC local heap fixture with pinned Talos OSS `7fd7c2131500c3ce09006672e2aef66f9a96d9c3`, Go 1.26.9, Binaryen 133, Node 26.14.0, Wrangler 4.165.0 and macOS arm64 workerd. The instrumented optimized Wasm SHA-256 was `40248e3f60a6aa394e3215e62f7859e5e5dfdad30392c52da03f605999614844` (raw `b7a4346ddcb5075693acc0c65e3281460680d8422b454ae1db8f7a2556d40187`). The artifact was built for local diagnostics. Each process used fresh temporary SQLite persistence, two synthetic projects and one resident reactor per project. After warming and issuing a key per object, it sent 1,008 verifications per project in batches of either 32 total requests (16 per project) or two total requests (one per project). The existing rotation, predecessor denial, successor verification, revocation and denial assertions passed afterward.

| Local run | Observed reactor starts A / B | Warm linear A / B | Linear after 1,008 each | Warm to final summed process-tree RSS change |
| --- | --- | --- | --- | --- |
| 32 concurrent verifications | 1 / 1 | 45 / 46 MiB | 63 / 65 MiB | +301.5 MiB |
| 2 concurrent verifications | 1 / 1 | 45 / 46 MiB | 63 / 65 MiB | +293.7 MiB |
| 32 concurrent no-op calls | 1 / 1 | 45 / 45 MiB | 45 / 45 MiB | +239.9 MiB |

The no-op control used the same local HTTP, Durable Object routing, synthetic credential-shaped input and batch shape but returned a fixed allow from the test subclass without calling verification. Its later lifecycle checks still used the real operations. A separate repetition of the no-op control sampled individual process RSS: the two local workerd processes rose from 72.28 and 482.63 MiB when warm to 173.11 and 598.42 MiB after the calls, and Wrangler's Node process rose from 435.14 to 461.84 MiB. Process RSS includes shared pages. The total counts those pages for each process that maps them. The samples cannot attribute memory to an individual process component or Worker isolate.

The tracked runtime initializes synchronously behind a per-object `this.reactor` guard and clears its references on failed initialization. The fixture counted a boot or exercise whenever it found no reactor. Each object recorded one such attempt in these runs. Hosted eviction, failed starts, isolate co-residency and memory retention after restart remain unmeasured. The process tree grew during the no-op control with flat linear buffers. Hosted memory attribution and any later local V8 reclamation remain unmeasured. The experiment measures per-project linear buffers and local processes over a short window.

To reproduce, build the local-only heap fixture as described in `src/experiments/talos-heap-profile/README.md` in an isolated checkout. In a private copy of its fixture Worker, count boot and exercise calls that find no reactor and expose only that count in `snapshot`. Add a local `noop` exercise returning `{decision: 'allow'}` without invoking Talos. In a private copy of `run.mjs`, replace the 200-check serial loop with 63 batches of 32 promises or 1,008 batches of two promises, evenly alternating projects. Sample both objects and process-tree RSS after warming and after 208, 512 and 1,008 calls per project. Retain the existing lifecycle assertions. Repeat with the no-op operation, and optionally sample `ps` PID, parent PID, RSS and executable name for the Wrangler process tree at each point. Run `node src/experiments/talos-heap-profile/run.mjs` for each separate local process with disposable persistence. Use these variants only in disposable local fixtures.

## Go function-table attribution and scratch comparison

On December 4, 2026, a local experiment at MaPi `aeecdbf04aedb4e2383216326a75bc270dbd9d08` copied Go 1.26.9 and a generated Talos tree into scratch. The source came from the pinned OSS commit `7fd7c2131500c3ce09006672e2aef66f9a96d9c3` and the MaPi Wasip1 transformations. The experiment checked the overlay files against MaPi and compared the changed upstream files with the pinned archive. It did not independently regenerate every transformed file. Both raw builds used the same copied source, with no heap diagnostic export or Binaryen pass.

The linker recorded retained top-level data symbols after assigning their final linear addresses. Its diagnostic output left the baseline Wasm byte-for-byte unchanged. Across 100,000 active data segments with 28,779,817 unique bytes, symbol intervals accounted for 28,721,833 of those bytes with no overlapping nonempty symbol intervals. `runtime.findfunctab` alone occupied 12,952,325 nominal bytes, including 11,981,441 active bytes. The next largest individual named tables were `runtime.functab` at 3,484,936 bytes, `runtime.funcnametab` at 2,736,696 bytes and `runtime.pctab` at 2,011,376 bytes. These are linked address ranges. Heap use and hosted isolate memory are measured separately.

The Wasm program-counter encoding gives each function a 64 KiB slot. The stock function lookup indexes those addresses with 4 KiB buckets. In the scratch candidate, the Wasm linker generates 64 KiB buckets and the matching Wasm runtime reads them using the same geometry. The program-counter encoding, lookup data format, and native bucket size are unchanged. The raw modules validated, had identical imports and exports, and each defined 40,477 Wasm functions. An independent offline oracle compared both tables against binary search in the linked function table. It verified metadata offsets, both ends of each function slot and the sentinel, with 80,956 valid and boundary probes. This binary contained no holes between function slots. [Go linker source](https://github.com/golang/go/blob/go1.26.9/src/cmd/link/internal/ld/pcln.go) · [Go runtime source](https://github.com/golang/go/blob/go1.26.9/src/runtime/symtab.go)

| Measurement | Stock Go 1.26.9 | Scratch Wasm buckets |
| --- | ---: | ---: |
| Raw Wasm bytes | 64,777,497 | 52,598,125 |
| `runtime.findfunctab` bytes | 12,952,325 | 809,525 |
| Declared initial pages | 496 (31 MiB) | 311 (19.44 MiB) |
| Linear memory after initialization, projects A / B | 42.5 / 42.5 MiB | 31 / 31 MiB |
| Linear memory after 1,000 verifications per project, A / B | 63 / 62.5 MiB | 51.5 / 52.5 MiB |
| Local sequential verification p95 / p99 | 4.01 / 5.37 ms | 3.77 / 5.16 ms |

Baseline SHA-256 was `5187bd57ebb276e0974fcb68d25a4d48eaff988533dec140e78660560414fd47`. Candidate SHA-256 was `2af4c1b3fcbd2deba1d3ae3cb9f1a710fb380c8462f438a413625b8b2313723b`. The sequential comparison ran once per artifact on macOS arm64 with Node 26.14.0, Wrangler 4.165.0 and workerd 1.20261118.1. Each run used a fresh local store and measured the same two-project issue, verify, rotate and revoke path. The scratch bucket artifact also passed `node src/experiments/talos-poc/verify.mjs` with the pinned native servers and generated Go SDK, including immediate post-revoke denial, expiry, restart, project isolation, delayed maintenance and injected rollback. The first suite attempt stopped before startup because the local native oracle config was missing. The rerun used the pinned oracle config and completed.

An integrated loopback comparison ran the candidate first and the stock artifact second. Both used the same MaPi and prepared Keto Wasm, seeded 7,000 and 3,000 keys, and completed all 4,500 reads at 100/s over 45 seconds. Each arm passed the startup outage matrix. After the schedule started, both projects observed a live success while a separate probe was held, then denied the probe both freshly and on release after its revoke acknowledgment. The MaPi owner and registry snapshots matched in both arms. The two owners counted 3,150 and 1,350 successful handler starts, and their stores and the registry saw zero SQLite or audit changes from those reads or denied probes. Talos recorded the deliberate probe revocations in its own store. The integrated candidate measured 121.90 / 246.82 ms p95 / p99, compared with 57.30 / 100.70 ms for the stock artifact. Summed local workerd RSS grew at 22.05 and 21.08 MiB/s, respectively. The candidate's smaller linear buffer carried through the sequential test. This single integrated pair still had similar process RSS growth and a higher measured tail for the candidate.

For a local reproduction, generate the pinned Talos source with the ordinary build, then copy its generated source and the sibling `logrus` replacement into a separate scratch directory. Use a copy of the Go 1.26.9 toolchain with a scratch build cache. From the generated source directory, use this baseline build command with the scratch `go` on `PATH`.

```sh
GOTOOLCHAIN=local GOWORK=off GOOS=wasip1 GOARCH=wasm CGO_ENABLED=0 \
  go build -trimpath -ldflags='-s -w' -buildmode=c-shared -o /tmp/talos-bucket-normal.wasm ./cmd/talos-wasm
```

To reproduce the map, log name, kind, size and final address for each top-level symbol in the linker's `ctxt.datap` after the `address` pass in `cmd/link/internal/ld/data.go`. Select that linker through `go build -toolexec` and require identical output with and without logging. To reproduce the candidate, derive the local bucket and subbucket sizes in `findfunctab` in `cmd/link/internal/ld/pcln.go` from a bucket size 16 times larger only when `ctxt.IsWasm()`. In `findfunc` in `runtime/symtab.go`, use the same multiplier for the bucket index and subbucket offset only when `GOARCH == "wasm"`. Recompile both halves with the matched scratch toolchain before rebuilding the reactor with the same command and a separate output. Compare Wasm imports, exports and memory sections, then compare the initialized symbol intervals with the active data ranges.

For the local runtime comparison, pin the disposable lifetime fixture's expected hash to the artifact under test, run only the resident arm, add `initialize()` before the issue step to sample both project buffers, and run 1,000 sequential verifications per project with fresh persistence. Place each artifact under `.mapi/talos-poc/` only in that isolated fixture. The changed toolchain and runtime are experimental. A supported release build, tests with skipped function slots, and hosted capacity and isolation measurements remain open. [Lifetime fixture](https://github.com/aRustyDev/MaPi/tree/main/src/experiments/talos-memory-lifetime) · [Toolchain footprint follow-up #525](https://github.com/aRustyDev/MaPi/issues/525) · [Hosted load #199](https://github.com/aRustyDev/MaPi/issues/199)

For the integrated comparison, use the pinned MaPi and Keto inputs for the capacity fixture. Substitute each tested Talos artifact in its own isolated run and use a fresh output path. [Integrated fixture](https://github.com/aRustyDev/MaPi/tree/main/src/experiments/talos-machine-composition#local-two-project-capacity)

```sh
node src/experiments/talos-machine-composition/capacity-local.mjs 45 /tmp/talos-bucket-capacity.json \
  --held-load --reactors --observe-during-load --idle-sample
```
