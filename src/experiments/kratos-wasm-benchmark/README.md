# Kratos stock login and WhoAmI benchmark

This local experiment compares stock Kratos v26.2.0 with the pinned packed Go/Wasm PoC on PostgreSQL. It checks whether the stock operations behave the same through the Worker and measures which parts of the local Wasm path account for elapsed time. The stock control runs in a local Container. The Worker uses workerd, a local Hyperdrive binding and the pinned native verifier process. The fixture uses synthetic users, throwaway databases, and loopback listeners only.

## Reproduce

Use Node 24 or newer, Docker Compose on a local Unix socket, and the MaPi dependency versions in the pinned lockfile, including Playwright Chromium. Have the PostgreSQL and stock Kratos image digests from the pinned fixture ledger cached locally. The experiment uses ports 4433, 4434, 4455, 4456 and 18473. For a fresh Wasm build, materialize the pinned MaPi sources outside your checkout and run the PoC build against upstream Kratos `v26.2.0` at `9d7085948039ffb8960160d4979f71527b5cf4d5`. The optional Binaryen 133 optimization must be recorded as part of the run provenance.

```sh
fixture_root=$(mktemp -d)
git archive 1f65ad4b72d16a84fdf4b51db54b3fdf2472e866 \
  src/experiments/kratos-workers-poc src/workers/kratos/telemetry.mjs \
  worker/sql.js upstream/overlay experiments/hydra-phase0 | tar -x -C "$fixture_root"
bash "$fixture_root/src/experiments/kratos-workers-poc/build.sh" \
  /absolute/path/to/pinned-kratos "$fixture_root/build"
node src/experiments/kratos-wasm-benchmark/run-local.mjs "$fixture_root/build" > "$fixture_root/results.jsonl"
```

Use `--quick` for a smoke check. Set `MAPI_KRATOS_BENCHMARK_NODE_MODULES` to an existing dependency directory with the pinned Playwright, Miniflare and workerd versions if those packages are absent from the checkout. The runner builds a scratch copy of the PoC fixture and adds local-only instrumentation to a copy of the supplied Worker modules. It records hashes of the input modules and verifier and emits aggregate JSONL. Set `VERIFIER_TIMINGS=true` to enable the pinned native verifier's queue observations for a separately labeled run.

For each of three repetitions, alternate stock and Wasm order and start a fresh database fixture for each arm. At concurrency 1 and 4, run login-only, preseeded WhoAmI, and Chromium sign-in from navigation through the active session read. Each workload has 20 warmups and 100 scheduled samples. First use on the Wasm arm restarts workerd and requires observation of a new memory-image expansion on each of ten preseeded WhoAmI requests. The separate parity check exercises wrong password, immediate direct revoke, healthy neighboring session and independent PostgreSQL readback.

The fixture removes sessions between load groups and checks that its containers, networks and volumes are gone after teardown. A nonzero exit means at least one arm was incomplete or did not meet local behavioral checks. Optional raw fixture diagnostics require setting `MAPI_KRATOS_BENCHMARK_DIAGNOSTICS` to a private, empty directory. Keep those files out of source control. [Qualification plan](../../../.agents/plans/kratos/delivery/wasm-qualification.md) · [December 9 local measurements](../../../docs/reports/kratos/wasm-local-benchmark/index.md)

## Attribute Go and isolate costs

Use a symbolized local build to time Go registry creation, route registration and `ServeHTTP`. The profiling overlays apply to a disposable copy of the pinned fixture. The Worker records which Go phase owns each socket wait and combines overlapping socket waits within the request. A socket wait includes database and transport delay plus time until the Worker resumes the awaited operation.

```sh
node src/experiments/kratos-wasm-benchmark/build-profile.mjs \
  /absolute/path/to/pinned-kratos "$fixture_root/profile-build"
VERIFIER_TIMINGS=true node src/experiments/kratos-wasm-benchmark/run-local.mjs \
  "$fixture_root/profile-build" > "$fixture_root/phase-rerun.jsonl"
VERIFIER_TIMINGS=true node src/experiments/kratos-wasm-benchmark/run-local.mjs \
  "$fixture_root/profile-build" --profile > "$fixture_root/profile.jsonl"
VERIFIER_TIMINGS=true node src/experiments/kratos-wasm-benchmark/run-local.mjs \
  "$fixture_root/profile-build" --cpu > "$fixture_root/phase-cpu.jsonl"
```

The full rerun reports elapsed phase distributions. The shorter `--profile` run attaches the loopback DevTools inspector to the Engine and runs separate CPU and memory batches. Stack samples with a named Go phase marker supply attributed CPU samples. The profile reports idle, garbage collection and unattributed samples separately. The memory probe validates that V8 backing storage includes an ordinary ArrayBuffer and excludes a known Wasm allocation. The reported isolated peak adds V8-accounted memory to tracked Wasm linear memory at sampled points with unchanged tracked totals on either side of the heap query. This is a sampled accounting measure for the Engine isolate. Native runtime allocations outside those counters and higher peaks between samples remain outside its coverage.

Use `--cpu` when only CPU diagnosis is needed. The login and WhoAmI runs can correlate additional active samples with recorded Go phase windows when the inspector clock can be aligned and the sample interval fits inside a single phase. Samples with conflicting phases stay unassigned. Invoke the runner through `caffeinate -is node ...` on macOS to avoid sleep during long timing windows. Use `--single-pair` to repeat an interrupted pair at full sample size and keep its original outcomes in the evidence.

## Compare the immutable setup prototype

`--cache-setup` runs stock migration discovery and validation at build time and emits the ordered artifact inventory. It also emits typed registry defaults for the exact embedded schema digest. The build compares both generated inputs with the original constructors. The runtime builds a fresh configuration map, registry, migration box, and request-bound runners. PostgreSQL with the built-in migration set uses the generated inventory. Other dialects and custom migrations use the existing path. Database checks and request-time configuration and identity-schema validation still run.

```sh
node src/experiments/kratos-wasm-benchmark/build-profile.mjs \
  /absolute/path/to/pinned-kratos "$fixture_root/baseline"
node src/experiments/kratos-wasm-benchmark/build-profile.mjs \
  /absolute/path/to/pinned-kratos "$fixture_root/candidate" --cache-setup
VERIFIER_TIMINGS=true caffeinate -is node src/experiments/kratos-wasm-benchmark/run-local.mjs \
  "$fixture_root/candidate" "--compare-setup=$fixture_root/baseline" > "$fixture_root/setup-latency.jsonl"
VERIFIER_TIMINGS=true caffeinate -is node src/experiments/kratos-wasm-benchmark/run-local.mjs \
  "$fixture_root/candidate" "--compare-setup=$fixture_root/baseline" --profile > "$fixture_root/setup-profile.jsonl"
```

The comparison uses fresh fixtures, the same native verifier binary, and the same Worker host glue for both arms. The timing run alternates the arm order across three pairs and times 20 login and 20 preseeded WhoAmI samples per arm and concurrency after six warm-ups. The profiling run uses one pair with separate 20-sample CPU and memory batches. Before each arm, two synthetic identities exercise crossed credentials, concurrent login, scoped session reads and revocation. On systems without `caffeinate`, invoke Node directly with the same arguments.

## Compare a Rust/Wasm WhoAmI Worker

The local prototype tests whether a small Rust/Wasm reader can preserve the pinned stock PostgreSQL WhoAmI contract for password identities under `highest_available`. Stock issues the signed browser cookies in every arm. The Rust module authenticates and decodes the cookie, applies session and assurance policy, and serializes the response. The Worker host uses Web Crypto for AES-CTR and `pg` for a parameterized, network-scoped PostgreSQL read through the fixture Hyperdrive binding. The benchmark includes that host work and uses one request-scoped connection. The experiment has no deployment configuration.

Build both Go variants above. Add Rust with the `wasm32-unknown-unknown` target, `wasm-bindgen-cli` 0.2.129, and cached Cargo dependencies from `rust-whoami/Cargo.lock`. The local dependencies also need `pg` and `esbuild` from the pinned MaPi lockfile. When Cargo and the Rust compiler come from different installations, set `RUSTC` to the compiler with the Wasm target installed.

```sh
node src/experiments/kratos-wasm-benchmark/rust-whoami/build.mjs "$fixture_root/rust"
node src/experiments/kratos-wasm-benchmark/run-local.mjs \
  "$fixture_root/candidate" "--compare-setup=$fixture_root/baseline" \
  "--rust-whoami=$fixture_root/rust" --quick
node src/experiments/kratos-wasm-benchmark/run-local.mjs \
  "$fixture_root/candidate" "--compare-setup=$fixture_root/baseline" \
  "--rust-whoami=$fixture_root/rust" > "$fixture_root/rust-whoami-latency.jsonl"
node src/experiments/kratos-wasm-benchmark/run-local.mjs \
  "$fixture_root/candidate" "--compare-setup=$fixture_root/baseline" \
  "--rust-whoami=$fixture_root/rust" --profile > "$fixture_root/rust-whoami-profile.jsonl"
```

Each arm runs the same stock-oracle checks before timing. The three-way timing run rotates arm order across three fresh fixture groups and measures signed-cookie WhoAmI at concurrency 1 and 4. The profiling run uses fresh fixtures and captures V8 CPU and sampled Engine memory in separate batches. Go request-phase telemetry is disabled in both runs. The JSONL contains only aggregate measurements and fixture assertions. [Qualification task](../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-rust-whoami) · [Local comparison report](../../../docs/reports/kratos/wasm-local-benchmark/rust-whoami-comparison.md)

## Compare a Rust/Wasm browser login Worker

Build the Rust crate with `--login` to add browser flow initialization, flow read, and password submission to the WhoAmI Worker. All three arms use the same native verifier binary and stock-issued Argon2 hash parameters. The local Rust candidate stores its flows and sessions in the stock-migrated PostgreSQL fixture. Its flow CSRF proof is bound to a signed browser nonce and the flow ID. The session cookie uses the stock codec shared with the Rust WhoAmI prototype.

```sh
node src/experiments/kratos-wasm-benchmark/rust-whoami/build.mjs "$fixture_root/rust-login" --login
node src/experiments/kratos-wasm-benchmark/run-local.mjs \
  "$fixture_root/candidate" "--compare-setup=$fixture_root/baseline" \
  "--rust-login=$fixture_root/rust-login" --quick
node src/experiments/kratos-wasm-benchmark/run-local.mjs \
  "$fixture_root/candidate" "--compare-setup=$fixture_root/baseline" \
  "--rust-login=$fixture_root/rust-login" > "$fixture_root/rust-login-latency.jsonl"
node src/experiments/kratos-wasm-benchmark/run-local.mjs \
  "$fixture_root/candidate" "--compare-setup=$fixture_root/baseline" \
  "--rust-login=$fixture_root/rust-login" --profile > "$fixture_root/rust-login-profile.jsonl"
```

The runner checks stock wire behavior, session and device writes, and fault recovery before every arm. Both directions of cookie interoperability must pass. Stock reads Worker-issued sessions and the Worker must read stock-issued sessions with the same session ID. Each timed case uses a fresh cookie jar per attempt. The profiler includes all three login requests in the CPU and isolate memory windows. Native password verification happens in the separate, pinned process in every arm. [Qualification task](../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-rust-login) · [Local comparison report](../../../docs/reports/kratos/wasm-local-benchmark/rust-login-comparison.md)

## Compare cold and warm Chromium sign-in through WhoAmI

Use the same three builds and stock fixtures as the Rust login comparison. Add `--browser-journey` to time Chromium navigation, form submission, the welcome redirect, and the first successful browser WhoAmI read. This mode uses Python 3 to sample the local workerd and native verifier processes. It uses OS CPU counters and resident set size for both processes. The existing `--profile` option is for separate V8 isolate diagnostics.

```sh
node src/experiments/kratos-wasm-benchmark/run-local.mjs \
  "$fixture_root/candidate" "--compare-setup=$fixture_root/baseline" \
  "--rust-login=$fixture_root/rust-login" --browser-journey > "$fixture_root/browser-journey.jsonl"
```

The standard run rotates the three arms over three disposable fixture groups. Each arm runs four serial cold trials with both processes restarted before every trial, then runs 12 warm journeys at concurrency 1 and 4 after four warm-ups per case. `--quick` reduces this to one cold trial and two warm journeys per case in one group. Chromium and the database remain running during the process restarts. The cold run records time to readiness and launch-to-WhoAmI in addition to the browser request window. [Browser journey report](../../../docs/reports/kratos/wasm-local-benchmark/browser-journey-comparison.md)

## Profile and tune the native verifier

Use the original Go build above and the Go 1.26.9 toolchain. The screen launches the pinned native verifier directly on loopback with fresh processes for the settings in `verifier-memory-profiles.json`. The diagnostic command adds Go memory counters and a heap profile to a disposable build from the pinned source. Its synthetic vector matches the recorded stock PHC parameters. The benchmark and diagnostics write redacted aggregate JSONL.

```sh
verifier="$fixture_root/baseline/kratos-verifier"
source=/absolute/path/to/pinned-kratos
pinned_go=/absolute/path/to/go1.26.9/bin/go
python3 src/experiments/kratos-wasm-benchmark/verifier-memory.py "$verifier" "$source" \
  --go "$pinned_go" > "$fixture_root/verifier-memory-screen.jsonl"
python3 src/experiments/kratos-wasm-benchmark/verifier-memory.py "$verifier" "$source" \
  --go "$pinned_go" --diagnose default --diagnose limit192 > "$fixture_root/verifier-memory-heap.jsonl"
node src/experiments/kratos-wasm-benchmark/run-local.mjs \
  "$fixture_root/candidate" "--compare-setup=$fixture_root/baseline" \
  "--rust-login=$fixture_root/rust-login" --browser-journey --verifier-ab=limit192 \
  > "$fixture_root/verifier-browser-ab.jsonl"
```

The browser A/B runs two fixture groups by default. It reverses profile order within each build in the second group. Both settings use the same pinned verifier executable and repeat the stock parity gate. Only the verifier child receives the selected Go settings. The browser, SQL fixture, Worker artifacts, and hash parameters are held fixed. [Native verifier memory report](../../../docs/reports/kratos/wasm-local-benchmark/verifier-memory-comparison.md)
