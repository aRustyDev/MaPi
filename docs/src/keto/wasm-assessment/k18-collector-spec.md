# K18 collector SPEC for private Keto staging

**Status · Planned.** Evaluation owns K18. The runner supplies the arrivals, Project Authority supplies the protected read and commit observations, and Sol decides whether the exact deployment may enter K19. A is fresh and B is prepared. K19 needs a complete product workload for [#208][capacity] and an attributable breakdown of indexed hot-check latency for [#291][latency]. Only confirmed split Admin binding calls enter the reactor comparison. [K18 tasks I1–I4][tasks] · [K07 case SPEC][fixtures] · [K19 run record][record]

| K18 task | Collectors | Exit evidence |
| --- | --- | --- |
| I1 · Reconcile arrivals and invocations | 01 candidate, 02 driver, 03 binding | One pinned assembly, one outcome per offered arrival, all attempts accounted for, and a separately counted population of confirmed Admin calls. |
| I2 · Attribute wait and computation | 03 binding, 04 admission, 05 reactor, 06 SQL, 07 runtime CPU, 09 Owner | Join one synthetic operation from admission through its actual reader to its authoritative outcome. Show which stages can be timed and which remain unresolved. |
| I3 · Prove resource coverage and redaction | 01 candidate, 06 SQL, 07 CPU, 08 memory, 10 telemetry | Actual per-version samples and denominators, approved field coverage, comparable collector settings and a measured overhead reference. |
| I4 · Rehearse the regression and healthy control | 01–10 together | A targeted churn record and a separate continuous ten-minute, four-project diagnostic reconcile on the final candidate or have an explicit rerun after drift. [Staging gate](#gate-k18-staging) |

## Measurement and query conventions

The queries below are **read-only SQLite queries on proposed redacted evidence extracts**. Each extract contains exactly one run, arm, candidate and window. Save its UTC offer interval, environment, region, served versions, mode, case/variant or workload, sampling rate, clock precision, extractor revision, query and bound parameters with each result. Keep warmup, measured pair, profiling, bounded failure, control and D3 windows distinguishable. A request belongs to the window in which it was offered, even if it finishes during drain. [Existing metric sources][sources] · [Diagnostic data contract][privacy]

The restricted join key is a run-scoped synthetic arrival alias, attempt ordinal and binding-call ordinal. A scheduled arrival can have zero or more attempts. An attempt can have zero or more binding calls. CPU profiles and memory buckets may have only a deployment and window in common with the workload. Preserve that granularity. Keep aliases out of metric labels. Record exact counters for scheduling, binding and safety; record observed sample counts and collection losses for sampled runtime signals. Missing or duplicate evidence must be visible before accepting an aggregate.

Several queries use the same `measurement` view. Each row carries `metric, value, unit, version, reader, lane, stage, source, quality`. Use `quality` to distinguish direct timing, sampled profiles, inferred quantities and unavailable measurements. Keep the grouping dimensions attached when publishing. For percentiles, expose the selected non-null scalar observations as `series(population, ms)` and use QP. Include the eligible count, observed count and omissions for every population. Empty input has no percentile.

~~~sql
-- QP. Nearest-rank latency in milliseconds. Bind :pct to 50, 95 or 99.
WITH ranked AS (
  SELECT population, ms,
         ROW_NUMBER() OVER (PARTITION BY population ORDER BY ms) AS r,
         COUNT(*) OVER (PARTITION BY population) AS n
  FROM series WHERE ms IS NOT NULL
)
SELECT population, n, ms FROM ranked
WHERE r = CAST((:pct * n + 99) / 100 AS INTEGER);
~~~

<a id="sig-k18-01"></a>
### 01 · Candidate and collector manifest

**Staging operator · I1/I3.** Use the K13 private manifest, fixture/reset readback and effective running allocations. Compare source and upstream commits, Owner/wrapper/evaluator/indexed graph and control versions, tail attachment, bindings, policy/Wasm digests, schema/migrations, clock, region, seed/history, slot limits, driver, collector settings and bundle bytes. Record ordinary restoration targets. [01 reset][k01], [06 replacement][k06] and [14 restart][k14] verify that a change of seed, artifact or generation is detectable.

**Q01.** Build `inventory` from the union of expected **and** observed component/field keys. Keep occurrence counts and canonical values in each row. A qualifying assembly has zero differences. Compare A and B manifests separately and identify the allowed lifetime-mode and corresponding deployment identity differences.

~~~sql
SELECT component, field, expected_n, observed_n, expected, observed
FROM inventory
WHERE COALESCE(expected_n,0) <> 1 OR COALESCE(observed_n,0) <> 1
   OR expected IS NULL OR observed IS NOT expected;
~~~

**K19 evidence.** For #208 attach the inventory and immediate pre-load readback for each arm. For #291 attach the exact indexed, Owner and evaluator versions plus collector configuration used for every profile. Recreating a control or changing a binding triggers the existing same-assembly requalification. [Same-candidate ADR][adr]

<a id="sig-k18-02"></a>
### 02 · Runner arrivals, attempts and client latency

**Runner · I1.** Write one `arrival` row for each scheduled offer and one `attempt` row per dispatch. Use one monotonic client clock for scheduled, first dispatch, deadline, acknowledgment and terminal times. Record bounded skip reasons, timeout, retry, peak outstanding, backlog and drain. Separate create, delete, list, hot indexed check, cold check and designated probes. Calibrate against [10 deadline][k10], [13 keyed retry][k13], [14 unknown first reply][k14] and [17 first fresh request][k17]. Also rehearse one deliberate scheduler skip. After drain every offered arrival must be achieved, failed or skipped, and every started arrival must map to at least one attempt.

~~~sql
-- Q02. Collapse attempts before joining to avoid multiplying product outcomes.
WITH tries AS (SELECT arrival_id, COUNT(*) AS n FROM attempt GROUP BY arrival_id)
SELECT lane, COUNT(*) AS offered, SUM(COALESCE(n,0)>0) AS started,
       SUM(outcome='achieved') AS achieved, SUM(outcome='failed') AS failed,
       SUM(outcome='skipped') AS skipped, SUM(MAX(COALESCE(n,0)-1,0)) AS retries,
       SUM(COALESCE(outcome,'open') NOT IN ('achieved','failed','skipped')) AS unresolved,
       1.0*SUM(outcome='achieved')/NULLIF(:offer_seconds,0) AS achieved_per_s
FROM arrival LEFT JOIN tries USING (arrival_id) GROUP BY lane;
~~~

**K19 evidence.** For #208 provide Q02, skip reasons, timeout/error counts, and QP per lane for scheduled-to-terminal and dispatch-to-terminal times. Keep completed-attempt and successful-acknowledgment distributions labeled. Score write acknowledgment at the native reply, before post-revoke verification. Include a dispatched timeout at its deadline and count a skipped arrival as a throughput miss. For #291 provide the hot/cold rates, write rate and `first_dispatch_ms − scheduled_ms` distribution to identify delay introduced by the driver.

<a id="sig-k18-03"></a>
### 03 · Owner binding calls and actual readers

**Project Authority and Evaluation · I1/I2.** On the Owner record binding send and reply on the same clock. At the private evaluator record entry, engine entry and bounded outcome. Join by call ordinal. In `call_path` reconcile Owner sends with evaluator entries and terminals, retaining unmatched rows from either side. Emit an explicit path observation for native bypass and indexed reads. Record rejected-before-engine, failed, timed-out and indeterminate outcomes. Check [02 scope][k02], [03 native bypass][k03], [07 capture refusal][k07], [09 bound identity][k09], [10 deadline][k10] and [11 fault][k11]. The native CSRF rejection and an over-cap Owner capture both have zero sends; an engine denial has a confirmed entry.

~~~sql
-- Q03. Show unmatched observations and bypasses alongside confirmed calls.
SELECT lane, reader, path, outcome, COUNT(*) AS observations,
       SUM(sent) AS sends, SUM(entered) AS evaluator_entries,
       SUM(engine_entered) AS engine_entries, COUNT(roundtrip_ms) AS timed
FROM call_path GROUP BY lane, reader, path, outcome;
~~~

For the primary binding series select `roundtrip_ms` for measured list/create/delete traffic with `reader='split_admin'`, one send, one matched evaluator entry and a correlated reply. Include every qualifying invocation once. Check every omitted or unmatched call against the expected path before computing QP. For the client series select one scheduled-to-terminal duration per dispatched arrival in each measured class. Save counts at both boundaries so a path change cannot masquerade as an improvement.

**K19 evidence.** For #208 reconcile attempts and per-lane statuses with Q02. For the paired comparison supply QP over the fixed combined list/create/delete mix of confirmed split Admin invocations with measured Owner round trips. Preserve per-class counts and rejects. Missing pairs of markers, unexpected errors or drift in the offered mix can invalidate a pair. For #291 show indexed checks and their actual reader alongside the independent Admin binding distribution. An indexed request supplies evidence about product interference.

<a id="sig-k18-04"></a>
### 04 · Hot-object admission and queueing

**Project Authority and runner · I2.** Distinguish runner scheduling delay, caller dispatch-to-reply, observable queue admission and time inside the Owner handler. Capture enqueue/admit markers only where both boundaries share a trustworthy clock. Record in-flight depth and hot/cold class. A caller round trip includes transport; a handler duration omits any platform wait before entry. Label any inseparable remainder with its boundaries and uncertainty. Never subtract timestamps from distinct clocks or percentiles from different populations. [04 overlap][k04], [10 late response][k10] and [18 held commit][k18] calibrate ordering and controlled waits; the indexed hot/cold hosted probes establish deployment coverage.

~~~sql
-- Q04. Return each latency population separately for QP and expose gaps.
SELECT reader, lane, stage, quality, COUNT(*) AS observations,
       COUNT(value) AS timed, AVG(value) AS mean_ms
FROM measurement WHERE metric='elapsed' AND unit='ms'
  AND stage IN ('driver_queue','caller_roundtrip','owner_queue','owner_handler')
GROUP BY reader, lane, stage, quality;
~~~

**K19 evidence.** #208 receives outstanding/backlog peaks and relation to throughput misses. #291 receives hot/cold Q04 and QP, offered load and a named follow-up if platform queue time remains unobservable. Keep injected holds outside scored latency windows.

<a id="sig-k18-05"></a>
### 05 · Wasm lifetime, OPL and tuple callbacks

**Evaluation · I2.** Keep per-invocation engine counts on the observed reader. Record instantiate, cold start, parse/prepare, check/traversal, callback acceptance/rejection, recycle, trap and recovery. In restricted `engine_event` retain policy class, isolate alias, slot generation, call ordinal, event and outcome. Save counts even for failed initialization. For synchronous stages use a separate source-mapped CPU profile or a local diagnostic clock with stated resolution. Record elapsed time only when observable. [04 late callback][k04], [05 ordinals 255–258][k05], [06 replacement][k06], [11 trap/read failure][k11] and [12 negation][k12] exercise distinct events. [Cloudflare profiling guidance](https://developers.cloudflare.com/workers/observability/dev-tools/cpu-usage/)

~~~sql
-- Q05. For an individual boundary witness retain the ordered source events as well.
SELECT reader, policy_class, isolate_alias, slot_generation, event, outcome,
       COUNT(*) AS occurrences, MIN(call_ordinal) AS first_call,
       MAX(call_ordinal) AS last_call
FROM engine_event
GROUP BY reader, policy_class, isolate_alias, slot_generation, event, outcome;
~~~

~~~sql
-- Q05b. Compare indexed and Admin stage samples within one profile source.
SELECT version, reader, lane, stage, source, quality, unit,
       COUNT(value) AS samples, SUM(value) AS total_observed
FROM measurement
WHERE metric IN ('exclusive_cpu_samples','stage_elapsed')
  AND stage IN ('instantiate','opl_parse','prepare','traverse','tuple_callback')
GROUP BY version, reader, lane, stage, source, quality, unit;
~~~

**K19 evidence.** #208 receives cold and recycle counts including both warm slots, recovery and their occurrence during the measured windows. #291 receives separate indexed initialization, OPL parsing and traversal profiles with sample counts and source version, plus split Admin preparation/callback costs. Mark inseparable frames explicitly. Conformance-only policy samples stay in K07.

<a id="sig-k18-06"></a>
### 06 · SQLite work, projection and binding bytes

**Project Authority · I2/I3.** For indexed graph and Admin Owner statements, capture bounded operation tags, count and final rows read/written after cursor processing. Record projected live/history counts, selected rows, UTF-8 projection bytes, serialized envelope and observed copied bytes separately. Capture elapsed read/projection and digest/copy costs when measurable. Count actual service-binding calls or database connections according to the manifest; record the SQLite DO transport and mark an external connection pool inapplicable on that path. Calibrate with [07 row limit and churn][k07], [08 byte limit][k08], [13 settlement][k13] and [16 rollback][k16]. A rolled-back transaction can perform SQL work. Owner readback determines its durable effect. [SQLite cursor counters](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/)

~~~sql
-- Q06. One row per completed or failed statement, with unavailable counters NULL.
SELECT version, reader, lane, operation, COUNT(*) AS statements,
       COUNT(rows_read) AS read_samples, SUM(rows_read) AS rows_read,
       COUNT(rows_written) AS write_samples, SUM(rows_written) AS rows_written,
       COUNT(elapsed_ms) AS timed, SUM(elapsed_ms) AS measured_sql_ms
FROM sql_work GROUP BY version, reader, lane, operation;
~~~

~~~sql
-- Q06b. Keep size at each boundary, including the largest attempted projection.
SELECT version, reader, lane, metric, COUNT(value) AS samples,
       MAX(value) AS largest_bytes, SUM(value) AS total_bytes
FROM measurement WHERE unit='bytes'
  AND metric IN ('projection_bytes','envelope_bytes','copied_bytes')
GROUP BY version, reader, lane, metric;
~~~

**K19 evidence.** #208 receives statement/row totals and per-achieved-operation work, bytes, binding use and the bounded-refusal record with zero protected effects. #291 receives indexed hot/cold query work and timing separately from Admin projection/serialization. Publish safe operation tags and counts without SQL text or row contents.

<a id="sig-k18-07"></a>
### 07 · Version-attributed runtime CPU and profiles

**Evaluation with the staging operator · I2/I3.** From allowlisted invocation records obtain actual script/version, CPU ms, wall ms, outcome, sample rate/count and operation/reader attribution. Retain error and cancellation samples. Deduplicate by runtime invocation within the restricted extract. Compare CPU and wall time per operation and version, then use a separate diagnostic profile to attribute exclusive CPU samples to stage. Preserve the observation window and any sampling weights or selection bias. [01 pinned reference][k01], [05 recycle][k05] and [11 trap][k11] label calibration windows; K07 local timings establish no hosted CPU budget. [Workers Trace Events](https://developers.cloudflare.com/logs/logpush/logpush-job/datasets/account/workers_trace_events/)

~~~sql
-- Q07. Observed invocation costs; attach sampling coverage and QP distributions.
SELECT version, reader, lane, outcome, COUNT(*) AS records,
       COUNT(cpu_ms) AS cpu_n, AVG(cpu_ms) AS mean_cpu_ms,
       COUNT(wall_ms) AS wall_n, AVG(wall_ms) AS mean_wall_ms
FROM runtime_sample GROUP BY version, reader, lane, outcome;
~~~

**K19 evidence.** #208 receives sampled CPU/wall distributions by served version and operation with coverage and bundle sizes from 01. #291 receives the indexed hot-check profile, corresponding cold control, symbol/build provenance and measured stage shares. A Worker wall-time sample and client p95 have different start/end boundaries. Missing required versioned CPU coverage holds launch.

<a id="sig-k18-08"></a>
### 08 · Isolate memory and Wasm linear memory

**Staging operator and Evaluation · I3.** Obtain hosted isolate memory usage in bytes, source statistic, interval, sample count, applicable byte limit and deployment scope. Use the highest usable declared percentile consistently between arms (for example `memoryUsageBytesP999` where available). Attribute a bucket to a version only when the source identifies it or an exclusive verified allocation proves it. Preserve that basis. Separately capture Wasm linear-memory high water before/after recycle with both slots populated. [05 recycle][k05] and [06 eviction][k06] establish the slot observations. [Cloudflare memory measurements](https://developers.cloudflare.com/changelog/post/2026-06-30-memory-usage-metrics/)

~~~sql
-- Q08. One record per deployment bucket and statistic. Inspect every required bucket.
SELECT version, bucket, statistic, sample_n, used_bytes, limit_bytes,
       100.0*(limit_bytes-used_bytes)/NULLIF(limit_bytes,0) AS headroom_pct
FROM isolate_memory ORDER BY version, bucket, statistic;
~~~

**K19 evidence.** #208 receives the lowest observed headroom across applicable versions/buckets at the declared statistic, full coverage and comparison with ≥25%. A percentile is a sampled statistic; report an actual maximum only when the source provides one. #291 receives the indexed graph memory on the same deployment and contemporaneous evaluator/slot series. Absent attribution, samples or denominator blocks launch. Linear memory alone cannot establish headroom.

<a id="sig-k18-09"></a>
### 09 · Protected outcomes, freshness and cold control

**Project Authority · I1/I4.** Join the driver and Owner observations to an authorized, independent readback of grant/revision, terminal receipt and source audit. Build one `witness` row for each **expected** assertion, with case, step, probe class, expected/observed scalar or restricted commitment, and a source reference. For races preserve sequence on the observing runner and Owner revision; first fresh denial must precede retry/oracle work. Count list rows and compare a scoped membership commitment. Keep resolved and unresolved 202 branches inside the authorized fixture. Compare [09 bound identity][k09], [13 keyed success][k13], [14 lost reply][k14], [15 privacy no-op][k15], [16 rollback][k16], [17 first denial][k17], [18 grant-and-revert][k18], [19 roster][k19] and [20 cursor restart][k20] to their native oracles.

~~~sql
-- Q09. Drive the view from expected assertions, so a missing readback is visible.
SELECT case_id, step, probe_class, assertion, expected, observed, observed_n
FROM witness
WHERE COALESCE(observed_n,0) <> 1 OR observed IS NULL OR observed IS NOT expected;
~~~

**K19 evidence.** #208 receives an empty discrepancy list **and** expected/observed counts by case and probe class, scoped 503 with zero protected effects, restart/replay results and healthy cold control before/during/after. #291 receives the ordered acknowledgment → first fresh denial witness and unchanged held-write counts on the same candidate. Missing evidence leaves the case unverified; an unexpected allow, disclosure, mutation or failed cold control stops load.

<a id="sig-k18-10"></a>
### 10 · Collector delivery, redaction and overhead

**Evaluation and staging operator · I3/I4.** Enumerate every required collector/source/version/window in `coverage` before launch. Record delivered counts, sampling settings, expected count for exact sources, sanitized fields, observation gaps and reviewer. Check a safe synthetic marker at each configured diagnostic destination, including restricted Logpush/R2 where enrolled. Inspect redaction at the destination and preserve only the verdict and aggregate counts. In separate matched diagnostic windows, compare ordinary collection with the instrumented configuration on the same seed/mix. Record deltas in client p95, CPU per operation, bundle bytes, diagnostic bytes and drops. Restore identical collection for scored A/B windows. [03 bypass][k03], [09 rejected proof][k09], [14 restart][k14] and [15 privacy][k15] supply positive and negative controls. [Diagnostic access and retention][privacy]

~~~sql
-- Q10. Unknown delivery, redaction and exact-count mismatches require disposition.
SELECT collector, version, destination, expected_n, observed_n, redaction
FROM coverage
WHERE observed_n IS NULL OR (expected_n IS NULL AND observed_n=0)
   OR redaction IS NOT 'pass'
   OR (expected_n IS NOT NULL AND expected_n <> observed_n);
~~~

For overhead, join matched reference and instrumented diagnostic summaries on version, region, seed, lane and offered schedule. For each scalar publish both values, the units and the difference. For a positive baseline also report `100 × (instrumented − reference) / reference`. Record effective sampling, dropped records and any configuration difference that prevents assigning the delta to collection. No overhead budget has been approved in the benchmark protocol.

**K19 evidence.** #208 receives collector settings, matched overhead results and redaction readback. #291 receives sampling/precision limits, profile overhead and coverage gaps for each attributed stage. Store redacted reports and aggregate queries in the repository. Keep ephemeral aliases and sensitive joins in approved restricted evidence storage under the applicable custody and retention policy. Do not export credentials, receipt keys, identifiers, graphs, raw URLs/bodies or exception text.

<a id="gate-k18-staging"></a>
## Admission to K19 and issue handoff

Use the [K19 staging runbook](k19-staging-runbook.md) to schedule these observations and record the go/no-go decision for each exact assembly.

1. **Rehearse I4.** Under K17's staging lock, use separate starting histories for targeted churn and the ten-minute continuous four-project diagnostic. In **each** run witness revoke 99 and a later revoke returning 204, exactly one create/revoke audit for each grant, and first fresh denial. Compare every scored hot list to its expected 200 and membership. Track the expected concealed probe separately. Retain Q01–Q10 outputs, actual sample counts, and cold-control readbacks. Missing collector rows, unexplained statuses, unknown isolate limit or lost version attribution keep the hold in place. [Hold-lift procedure][hold]
2. **Qualify each assembly.** Attach K07 A/B results, K13 manifest, K14–K17 handoffs, K18 diagnostics, the exact assembly's passing integrated matrix and separate bounded proof. Verify ordinary recovery, rerun affected checks after drift, and record Sol's hold lift before qualifying load. Mark unmet prerequisites **blocked**, violated invariants **failed**, and insufficient comparative measurement **inconclusive**. Attach partial results on abort and follow the staging restoration procedure. [K19 admission][launch]
3. **Score the Admin comparison.** Keep warmup separate. Collect three valid five-minute measured pairs in A/B, B/A, A/B order. Each measured arm offers 600 lists, 150 creates, 150 deletes and 300 neighboring controls. Use Q03/QP on the fixed confirmed Admin mix and Q02/QP on each scheduled client class. Prepared must improve binding p95 by ≥20% in at least two pairs, with ≤10% median paired client p95 regression in **each** class. Preserve invalid attempts and repeat in the same order. Prepared selection also requires both correctness passes and a qualifying prepared D3. [Benefit rules][benefit]
4. **Deliver #208.** Populate the [run record][record] for a separate continuous 30-minute, same-region D3 window on each eligible arm. Use two tenants, four projects, 25,000 active tuples per indexed graph, 15 hot checks/s, two lists/s, one serialized mutation/s and one independent cold check/s, capped at 16 outstanding. Report achieved/offered rates, skips, retries, per-operation p50/p95/p99, confirmed first denial and safe overload, SQL, connection/binding use, CPU, memory, bundle size, overhead and redaction. Compare check p95 ≤125 ms, acknowledged-write p95 ≤400 ms and isolate headroom ≥25% to actuals. Sol records each miss, incomplete window and capacity disposition. [#208][capacity]
5. **Deliver #291.** For that same candidate, attach Q02/Q04–Q08 hot and cold query outputs with version, population and sample counts. Give the measured or explicitly unresolved contributions for hot-object wait, Wasm initialization, OPL parse/prepare and SQLite reads, alongside achieved check/write rates, CPU, headroom, #208 budgets and Q09 freshness. Report paired Admin benefit separately. The earlier 734-event, 10% tail sample with 2,345 ms invocation-wall p95 is historical context. Identify the next diagnostic and owner for any unresolved attribution, and record its disposition before capacity sign-off. [#291][latency]

[tasks]: ../../../../.agents/plans/keto/delivery/split-admin-evidence-plan.md#task-k18-collectors
[launch]: ../../../../.agents/plans/keto/delivery/split-admin-evidence-plan.md#gate-k19-launch
[adr]: ../../../../.agents/plans/keto/adrs/0014-same-candidate-capacity-gate.md
[privacy]: ../observability.md#sig-outcome
[sources]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-d1-c73b75d.md#metric-sources
[hold]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/.agents/plans/keto/keto-d3-hold-lift.md
[record]: run-record.md
[benefit]: split-admin-benchmark.md#gate-admin-benefit
[fixtures]: k07-fixture-spec.md
[capacity]: https://github.com/aRustyDev/MaPi/issues/208
[latency]: https://github.com/aRustyDev/MaPi/issues/291
[k01]: k07-fixture-spec.md#gate-k07-01
[k02]: k07-fixture-spec.md#gate-k07-02
[k03]: k07-fixture-spec.md#gate-k07-03
[k04]: k07-fixture-spec.md#gate-k07-04
[k05]: k07-fixture-spec.md#gate-k07-05
[k06]: k07-fixture-spec.md#gate-k07-06
[k07]: k07-fixture-spec.md#gate-k07-07
[k08]: k07-fixture-spec.md#gate-k07-08
[k09]: k07-fixture-spec.md#gate-k07-09
[k10]: k07-fixture-spec.md#gate-k07-10
[k11]: k07-fixture-spec.md#gate-k07-11
[k12]: k07-fixture-spec.md#gate-k07-12
[k13]: k07-fixture-spec.md#gate-k07-13
[k14]: k07-fixture-spec.md#gate-k07-14
[k15]: k07-fixture-spec.md#gate-k07-15
[k16]: k07-fixture-spec.md#gate-k07-16
[k17]: k07-fixture-spec.md#gate-k07-17
[k18]: k07-fixture-spec.md#gate-k07-18
[k19]: k07-fixture-spec.md#gate-k07-19
[k20]: k07-fixture-spec.md#gate-k07-20
