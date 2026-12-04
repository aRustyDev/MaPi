# Keto indexed check: local timing diagnostic

## Scope and provenance

This diagnostic investigates [#291](https://github.com/aRustyDev/MaPi/issues/291), not the hosted acceptance gate. The observed hosted candidate was Worker version `05cf058d-8933-4a8b-85a9-2338f7bfc2c9`; #291 records 734 sampled check invocations, p95 wall time 2,345 ms, during a synthetic 15-check/s schedule on four 25,000-tuple projects. The proposed #208 same-region target is 125 ms p95. That hosted sample is not a same-region product measurement and cannot attribute its wall time to any one stage.

The local experiments used checkout `871394f` on macOS arm64, Node v26.14.0 and Wrangler 4.165.0. The indexed evaluator and host files are identical to `1d33a6b`, the merged indexed candidate. The existing `reactor.wasm` built from commit `23af8f3` with Go 1.26.9 had SHA-256 `14cfa949c7223dbbe6e58f5189655df07e2384e7670613f79729b5f4d0d4df2b`; the upstream Keto pin is `e4393662cd2e744deeb79de77669e07b6ccf51f3`, and the OPL policy SHA-256 is `005bd49c74b5f01c7602ea555406507295176a13950c7a15e16efdd3b51eff26`. The local workerd command used `wrangler.jsonc`, its SQLite Durable Object binding and migration `v1`. It did not reach staging.

## Results

The Node/V8 diagnostic loaded the Wasm module once and measured 20 samples after two warmups. Each sample constructed a fresh Go reactor, ran a separate parser call, then ran a nested allow check which parses the policy again and performs indexed reads from an in-memory 25,000-tuple SQLite graph. The separate parser call warms the same reactor before its check, so the check is not an exact replay of a fresh production invocation. Samples showed substantial host variation. Units are milliseconds except the read count:

| Measurement | Median | 95th percentile | Maximum |
| --- | ---: | ---: | ---: |
| Reactor instantiation and initialization | 242.42 | 566.45 | 664.95 |
| Separate OPL parse | 0.67 | 4.64 | 8.86 |
| Check including parse and evaluation | 131.79 | 330.63 | 507.18 |
| SQLite statement preparation and materialization, summed per check | 0.48 | 15.73 | 119.34 |
| Entire synchronous read host callbacks, summed per check | 0.77 | 22.99 | 201.17 |

A second 20-sample run on the same host produced reactor-init p50 162.45 ms, check p50 78.70 ms and SQL p50 0.51 ms; this variation reinforces that these are exploratory local measurements. Each check issued eight read callbacks. Module compilation took 296.81 ms once in this Node process. SQL time is included in host callback time, which is included in check time; independent percentiles cannot be added or subtracted to attribute a request. Neither Node/V8 nor its SQLite implementation reproduces workerd scheduling or Cloudflare CPU accounting.

A separate local workerd test used a three-tuple nested graph, one warmup, ten sequential checks and eight simultaneous checks to the same object. Sequential end-to-end loopback latency was p50 586.48 ms and p95/max 981.72 ms. The eight concurrent requests each completed near 4,168 ms, with a batch duration of 4,170.78 ms. This is consistent with serialization and queueing at the object, but also includes client, Worker dispatch and local host scheduling. The two tests use different graphs, runtimes and instrumentation and must not be combined to derive stage or hosted queue times. The small samples do not establish stable percentiles or achievable hosted throughput.

## Reproduction and remaining work

After `npm ci` and `just -f src/experiments/keto-sqlite-do/.justfile reactor`, run:

```sh
node src/experiments/keto-sqlite-do/profile-local.mjs
node src/experiments/keto-sqlite-do/profile-http-local.mjs
```

The first command uses local Node SQLite and synthetic data; the second starts local Wrangler on loopback with temporary storage, then removes that storage. Measurements are diagnostic and include timer overhead. No production configuration or runtime change is proposed from these samples alone.

Fresh reactor creation is a credible candidate for further measurement; do not cache reactors or policy state without proving synchronous authority reads, isolation and first-check revocation semantics. Capture CPU profiles of the active exact Worker version and hot Durable Object with the [Cloudflare profiling guide](https://developers.cloudflare.com/workers/observability/profiling-in-production/), with separately authorized bounded traffic. Heap profiles measure allocation samples, not retained memory. Record the exact instance, version, region, achieved rates, error counts, and memory headroom, and distinguish object queueing from execution and remote-binding overhead. Hosted CPU, retained memory, SQL time, service-only latency and the #208 acceptance workload remain unmeasured here.
