# Split Admin evaluator benchmark run record

**Blank record · Planned.** Use one record for a paired comparison. Fill the D3 section for the exact deployment of each arm. Use scoped aliases and redacted artifact references. [Protocol and verdicts](split-admin-benchmark.md) · [Stage assessment](index.md)

Use the [K07/K18/K19 task plan](../../../../.agents/plans/keto/delivery/split-admin-evidence-plan.md) to identify who supplies each result. Record blocked or interrupted windows as well as completed runs.

## Candidate and fixtures

Follow the [K19 staging runbook](k19-staging-runbook.md). Fill the checkpoint ledger as the slot progresses. Use a separate row for each arm admission, each of the six measured windows, each D3 attempt and each slot closeout. Preserve superseded and partial rows on retry.

| Arm / pair / step / run ID | UTC interval, manifest and reset reference | Fixture and collector evidence | Go, hold, abort or completion / decision owner | Last reconciled operation, partial report and next action |
| --- | --- | --- | --- | --- |
| ___ | ___ | ___ | ___ | ___ |

| Field | A · Fresh | B · Prepared |
| --- | --- | --- |
| Run ID, UTC interval, source and upstream commits, toolchain and compatibility date | ___ | ___ |
| Owner/evaluator builds, Wasm SHA, mutation and list policy digests, effective binding and wire version | ___ | ___ |
| Slot, service versions, region, allocation, SQLite schema/migrations and verified seed/history | ___ | ___ |
| Evaluator mode, slot and recycle settings, actual reader by route, observed isolate IDs (aliases) | ___ | ___ |
| Driver version, working directory, redacted invocations, seed and arrival sequence, timeout and concurrency limits | ___ | ___ |
| CPU, SQL, memory, tracing and clock sources, sample rates and precision | ___ | ___ |
| Integrated functional verdict, bounded fixture result, same-assembly manifest at load start | ___ | ___ |
| Local F1–F4 corpus, targeted churn and 10-minute diagnostic, redacted collector samples, Sol's hold-lift record and time | ___ | ___ |

Differences between deployments, verifier and effect on comparability · ___

## K18 collector coverage

Fill one row per [collector](k18-collector-spec.md), arm and window. For exact sources, reconcile expected and observed counts. For sampled sources include the statistic, units, rate, scope and observed sample count. Record the query parameters and a restricted reference that reproduces the result.

| Collector / K07 cases / arm | UTC window, region and served versions | Source, query and parameters | Expected / observed coverage, statistic and units | #208 evidence | #291 evidence | Verdict, limitation and owner |
| --- | --- | --- | --- | --- | --- | --- |
| ___ | ___ | ___ | ___ | ___ | ___ | ___ |

## Correctness and observation

Use one row per [K07 case](k07-fixture-spec.md), variant and arm. Retain the local result alongside the corresponding hosted evidence or the reason the hosted check is pending. Use the case groups below to summarize coverage.

| Case / variant / arm / seed | Local result and restricted evidence | Expected / observed Owner response and state deltas | K18 reader, binding / engine counts and trace reference | K19 exact assembly and hosted evidence or local-only scope |
| --- | --- | --- | --- | --- |
| ___ | ___ | ___ | ___ | ___ |

Enter the expected and observed status, body/decision commitment, rows and effect/audit deltas, case verdict and restricted evidence reference for each arm. Preserve timing and caller context for each race. [Correctness gate](split-admin-benchmark.md#gate-admin-correctness)

| Case | A observation / evidence | B observation / evidence |
| --- | --- | --- |
| Tenant and policy interleaving, overlapping IDs, viewer-only actor | ___ | ___ |
| Callback after exit or on another active invocation, concurrent requests | ___ | ___ |
| Immediate denial after acknowledged revoke, held create, fresh regrant | ___ | ___ |
| Keyed 201 / both empty 202s / 204, exact retries and audit counts | ___ | ___ |
| Roster, authorized empty, foreign/invalid cursor, grant-and-revert restart | ___ | ___ |
| Caps, stale binding, wrong policy, deadline and healthy neighbor | ___ | ___ |
| Trap, failed read inside negation and recovery after fault | ___ | ___ |
| Per-slot recycle boundary, changed facts, eviction and invalid replacement | ___ | ___ |

## Paired run measurements

Repeat the following table for **each** arm/window. Record the five-minute warmup separately. Save raw distributions and schedule counters with run ID, operation class and mode. Record attempted and completed counts even on interrupted runs.

| Run / arm / reader / class | Offered / started / completed / skipped / failed / retries | Confirmed evaluator calls / bypasses | Client scheduled and dispatched p50/p95/p99 (ms) | Binding p50/p95/p99 (ms) |
| --- | --- | --- | --- | --- |
| ___ / list | ___ | ___ | ___ | ___ |
| ___ / create | ___ | ___ | ___ | ___ |
| ___ / delete | ___ | ___ | ___ | ___ |
| ___ / neighboring control | ___ | ___ | ___ | ___ |

| Attribution per window | Value and evidence |
| --- | --- |
| Fixture/reset proof, served versions, sample size, counts at warmup and measurement boundaries, timeouts and queue/backlog | ___ |
| Projection rows and bytes, SQL activity, host callbacks, serialized/copied bytes, digest observations | ___ |
| Cold starts, preparations and calls per slot, recycles, traps and recovery, startup and bundle size | ___ |
| Attributed CPU profile, both slots' linear memory before/after recycle, peak isolate memory/headroom and measurement coverage | ___ |

Use one row per valid pair. Preserve and explain invalid or aborted attempts. Calculate each class's client regression from scheduled arrival through terminal response across both arms. [Benefit calculation](split-admin-benchmark.md#gate-admin-benefit)

| Pair / order | Run IDs | Admin binding p95 A / B (ms) | Improvement % | Client p95 regression % list / create / delete / control | Validity and evidence |
| --- | --- | --- | --- | --- | --- |
| 1 · A/B | ___ | ___ | ___ | ___ | ___ |
| 2 · B/A | ___ | ___ | ___ | ___ | ___ |
| 3 · A/B | ___ | ___ | ___ | ___ | ___ |

| Benefit gate | Result |
| --- | --- |
| Pairs at or above 20% | ___ of 3 |
| Median client regressions in class order, each ≤10% | ___ |
| Benefit verdict and evidence | ___ |

For the indexed hot check, link a query or profile for each cost below. Record units, population, statistic, clock and coverage. If a stage cannot be isolated, name the missing observation. [Latency investigation #291](https://github.com/aRustyDev/MaPi/issues/291)

| Indexed stage | A / B values and served versions | Evidence and attribution limits |
| --- | --- | --- |
| Runner scheduling and hot Owner wait | ___ | ___ |
| Wasm initialization, OPL parsing or preparation, traversal | ___ | ___ |
| SQLite reads, rows and elapsed time | ___ | ___ |

## Exact-candidate D3 and disposition

| Result | A · Fresh | B · Prepared |
| --- | --- | --- |
| Start/end UTC, same-region manifest, completed 30 minutes, fixture and bounded evidence | ___ | ___ |
| Hot check / list / serialized write / cold check offered and achieved rates, skipped, failed, retried and in-flight counts | ___ | ___ |
| Per-class p50/p95/p99, fresh revoke denial, bounded 503, protected effects and healthy neighbor | ___ | ___ |
| Point p95 ≤125 ms / write p95 ≤400 ms / isolate headroom ≥25%, actual values and evidence | ___ | ___ |
| CPU, memory, SQL, telemetry attribution and coverage, missed budgets and owner's disposition | ___ | ___ |
| Restart evidence, connection or binding use, collector overhead and redaction evidence | ___ | ___ |

| Decision | Outcome and reviewer |
| --- | --- |
| Correctness A / B, paired benefit, D3 A / B | ___ |
| Overall verdict and tested scope, outstanding gaps, failed or inconclusive attempts and follow-up owner | ___ |
| Retain fresh / recommend prepared for the tested private scope / hold pending evidence | ___ |
| Redacted report reference for #208 and #291, reproduction artifacts, release owner and date | ___ |
| #291 indexed latency disposition, unresolved cost, next measurement and owner | ___ |
| Slot restoration, tail detachment, 40-check smoke, credential/data disposition and verifier | ___ |
