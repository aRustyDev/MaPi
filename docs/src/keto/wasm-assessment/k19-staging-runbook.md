# K19 staging runbook for the split Admin benchmark

**Private MVP staging · Planned.** Use this runbook to make two decisions on the enrolled release. First, does preparing the Admin evaluator improve the confirmed binding round trip while preserving product behavior? Second, does each eligible deployment meet the D3 capacity criteria? Sol owns the hold lift, abort and capacity verdict. Evaluation owns the arm comparison and collectors. Project Authority leads the functional gate and verifies protected outcomes. Use one [run record][record] for the comparison, with a separate manifest, hold lift and D3 verdict for A and B. [Benchmark protocol][protocol] · [Same-candidate ADR][adr]

<a id="gate-k19-open"></a>
## 1. Open the record and reserve the slot

Consult the [December 9 harness readiness audit](../../../reports/keto/k19-staging-readiness/index.md) before reserving a window. The fresh assembly still needs authorized-list and collector qualification. The prepared assembly also needs a selectable two-policy Admin path. Use the [ordered #208/#291 tasks](../../../../.agents/plans/keto/delivery/split-admin-evidence-plan.md#gate-k19-readiness-work) to close those gaps.

1. The staging operator assigns a run ID and a redacted partial-report path under `docs/reports/keto/` before the first case. Enter the operator, Sol, runner operator, Evaluation and Authority verifiers, identity/data custodians and independent cleanup verifier. Record the next step and partial evidence after every gate, including deferrals.
2. Verify the reviewed candidate checkout, K07 case results for **both** modes, K13 private assembly, K14 grants/receipts, K15 roster, K16 source audits, K17 hold/cleanup rehearsal and K18 collector handoff. Inventory the actual commands, working directories, effective config/environment, driver version, private destinations, timeouts and controlled-stop procedure. Verify the runner can select A or B, reset histories, preserve a partial ledger and drain outstanding requests. In the pinned integrated fixture, the normal-client driver is `scripts/admin-c3-hosted.mjs`. The D1 handoff identifies the reviewed scheduler and four adapters. Verify that the selected runner targets the private hosted services. Record the selected build's verified invocation for each stage. A missing prepared build, hosted adapter or reset mechanism blocks the affected run. [Task dependencies][tasks] · [Integrated Admin operator procedure][integrated] · [Mixed-runner handoff][runner]
3. Acquire the exclusive private staging lock. Capture the ordinary versions, allocations, bindings, namespaces, relay and tail configuration that the operator must restore. Register the original and retry fixture scopes separately. Reserve independent histories for functional qualification, targeted churn, four-project diagnostics, pairs and D3. Keep owner credentials and raw fixture state in restricted storage. Record only aliases and references in the report. Allow 60 minutes for the six warmup/measurement windows and another 60 minutes for two full D3 runs, plus setup, diagnostics, drain and restoration. [Staging cleanup and custody][cleanup]

## 2. Pin both arms and verify the local handoff

Create a manifest for each arm with the Owner, evaluator wrapper, pinned evaluator, indexed graph, ordinary audit control, temporary integrated control and retained tail. Record served versions and allocations, bindings, source/Wasm SHA, both policy digests, wire version, migrations/schema, dataset epoch/generation, region, driver, seed/history, schedule and collector settings. Read them back with [K18 01 / Q01][c01]. Keep the reactor binary, Owner, policy bytes, placement, instrumentation and workload equal. Document the mode and any corresponding evaluator deployment identity difference.

| Arm | Required behavior on the pinned assembly | Observation before scoring |
| --- | --- | --- |
| A · Fresh | Each supported engine invocation instantiates the reactor and calls `keto_check` using the current snapshot and policy. A native bypass contributes zero engine entries. | Compare the K07 allow, deny and bypass controls with K18 03/05 engine and instantiation counts. Record the initial allocation and first cold observation. |
| B · Prepared | The same binary prepares the enrolled list and mutation policies in at most two slots per isolate. Each call uses its own reader. Each slot replaces its reactor on the next use after 256 completed evaluations. | Identify policy, isolate alias, slot generation, preparation, recycle and recovery. Compare both slots' linear-memory observations with independent deployment isolate measurements from K18 08. |

Use the table as a checklist **twice**, once for A and once for B. Record the local case/variant result, matching hosted witness where applicable, and its arm-specific evidence reference. Controlled callbacks, policy replacements and the separate negation policy belong to local conformance. Keep the ordinary product path and enrolled policies in the scored windows.

| K07 fixture cases | Required arm evidence | K18 collectors |
| --- | --- | --- |
| [01 reset][f01], [02 direct/team scope][f02], [03 viewer/bypass][f03] | Matching seed and native outcomes across two isolated projects, correct per-action decisions and zero dispatch on the CSRF bypass. Check actual readers on the hosted product routes. | [01 manifest][c01], [02 arrivals][c02], [03 binding][c03], [09 Owner readback][c09] |
| [04 overlap][f04], [05 recycle][f05], [06 replacement][f06] | Local invocation isolation, old callback rejection, calls 255–258 on **each** policy, eviction and recovery after invalid preparation. During staging identify actual cold starts and all recycles that occur. | [04 admission][c04], [05 lifecycle][c05], [07 runtime CPU][c07], [08 memory][c08] |
| [07 row bound/churn][f07], [08 byte bound][f08], [09 identity][f09], [10 deadline][f10], [11 trap/read failure][f11], [12 negation][f12] | Check the local 100-row/query and 64 KiB split-projection boundaries, invalid proof and dependency failures. Verify zero protected effects, recovery and healthy neighbor through the approved hosted controls. Retain the engine-only negation result separately. | [03 binding][c03], [05 lifecycle][c05], [06 SQL/bytes][c06], [09 Owner readback][c09], [10 delivery/redaction][c10] |
| [13 keyed replay][f13], [14 lost reply/restart][f14], [15 identifier privacy][f15], [16 rollback][f16] | Compare native 201/body, both empty 202 branches, empty 204, changed-input 409 and known rollback 500. Verify exact authorized replay on retained-Owner restart. Reconcile receipts and audit deltas per key and actual effect. | [02 arrivals][c02], [03 binding][c03], [06 SQL][c06], [09 Owner readback][c09], [10 redaction][c10] |
| [17 first fresh denial][f17], [18 grant-and-revert][f18], [19 roster][f19], [20 cursor restart][f20] | Acknowledge revoke, issue the first fresh delegated read before retry or oracle work, and verify denial. Release the held write and verify zero effects. Check ordered, empty and concealed lists, plus typed 409 restart after change-and-revert. | [02 arrivals][c02], [04 ordering][c04], [06 SQL][c06], [09 Owner readback][c09] |

<a id="gate-k19-admit"></a>
## 3. Qualify each final assembly and obtain Sol's hold lift

For fresh arm A, attach the controlled-case results and the hosted list ledger to the admission record. The [#588 qualification plan](fresh-list-contention-qualification.md#gate-588-exit) defines the list verdict and its handoff to this gate.

1. **Rehearse the regression.** Verify the reviewed active-projection fix. On a dedicated hot fixture require revoke 99 and a later revoke to return empty 204, each with the matching grant/revoke audits and immediate fresh denial. Repeat both revokes during a separate **continuous ten-minute** four-project diagnostic with fresh history. Reconcile every authorized hot list to its expected 200 roster. Identify the expected concealed first-denial probe separately. A short diagnostic, failed mutation, repeated capture 503 or unexplained list result keeps the hold in place. [Hold-lift procedure][hold]
2. **Prove collection on the served versions.** Save Q01–Q10 evidence, using Q05b for CPU-stage attribution and Q06b for bytes. Reconcile exact arrival, binding and Owner counts. Demonstrate real CPU and SQL samples by operation/version for graph and Admin paths, memory statistic/limit in bytes, cold control, sample counts, redaction and readback. Collect CPU profiles and overhead comparisons in separate diagnostic windows. Identify unavailable or inferred queue/compute timings. Record the unresolved attribution for #291. Missing required collectors, an unknown memory denominator or unequal scoring configurations block launch. [K18 staging gate][collectors]
3. **Pass the integrated and bounded gates on this arm under lock.** Run the normal-client A3 grant/race, B3 receipt/restart/rollback and C3 roster/continuation matrix; link the results to the case rows in step 2. Separately run the fixed hosted **D2 indexed over-budget graph** on this assembly. Require empty 503 and zero protected effects, with the independent cold check succeeding before, during and after the fault. Record the indexed work limit and versions alongside the split Admin capture evidence. Clear/disarm faults and read back normal behavior. [Integrated procedure][integrated] · [D2 bounded procedure][bounded]
4. **Decide go/no-go per arm.** Immediately before qualifying load, compare every serving version, allocation, binding, digest and tail attachment with the passing manifest. Enter **arm, manifest, integrated report, bounded report, diagnostic/collector record, UTC and Sol's go/hold decision** in the run record. Both arms need a go before the matched comparison. An earlier diagnostic slot must restore and smoke on exit. Reusing a source SHA does not carry a hold lift across a recreated control. Repeat integrated and bounded checks on the changed assembly and repeat any diagnostics affected by version or collector drift. Keep the slot locked through load and restoration. [Same-candidate ADR][adr]

<a id="gate-k19-pairs"></a>
## 4. Run the three matched pairs

| Pair | First measured window | Second measured window | Expected offers in **each** measured window |
| --- | --- | --- | --- |
| 1 | P1-A fresh | P1-B prepared | 600 lists, 150 creates, 150 deletes, 300 neighboring checks |
| 2 | P2-B prepared | P2-A fresh | 600 lists, 150 creates, 150 deletes, 300 neighboring checks |
| 3 | P3-A fresh | P3-B prepared | 600 lists, 150 creates, 150 deletes, 300 neighboring checks |

Give each window its own run ID. Repeat the following steps even when consecutive windows use the same mode.

1. Drain outstanding work from the prior window. Reconcile every dispatched mutation. Reset the dedicated fixture to the same verified seed **and history**, start from a fresh evaluator instance within the admitted deployment or document its initial state, and record the arm's manifest. Keep the admin driving the workload independent of the alternating grant target. Verify the active arm via Q01/Q05 before sending load. If switching arms changes a qualifying service, binding or allocation from that arm's admitted manifest, return to step 3.
2. Warm up for **five minutes**, then offer **five measured minutes** at two authorized lists/s, one serialized mutation/s alternating successful create/delete, and one independent neighboring check/s. Cap total outstanding at 16. Keep issuer, target, action sequence, data sizes, region, deadline and connection limits matched. Capture the cold start and warmup separately; include recycles, traps, retries and timeouts in the window where they occur. [Workload and sequence][protocol]
3. Stop offers at the boundary, drain, and close the ledger. Keep one product outcome per arrival, separate attempts and binding invocations, and count timed-out requests at deadline. Assign drain completions to their original offer window. Use the following evidence map for **both arms in every pair and both D3 windows**. Mark local-only fixtures and separate diagnostic profiles explicitly.

| Evidence | Matched pairs | D3 |
| --- | --- | --- |
| 01 manifest, 02 arrivals, 03 binding | Q01 reset/mode proof, Q02 offered/started/achieved/skipped/failed/retried per class, Q03 sends/confirmed entries/bypasses. QP on scheduled-to-terminal client and confirmed split Admin binding milliseconds. | Same manifest and ledger per arm. Separate hot indexed checks, authorized lists, serialized writes and cold checks. Report achieved and offered rates over the full offer interval; include scheduled-to-terminal and dispatch-to-terminal distributions from the same monotonic client clock, with the successful acknowledgment population identified. |
| 04 admission, 05 engine, 06 SQL, 07 CPU | Save Q04 queue/handler observations, Q05 instantiations/preparations and per-slot recycle, Q06 statements/rows and Q06b bytes, Q07 sampled CPU/wall by actual version. Correlate with fixture 03/05/07/08 so a bypass or cheaper projection remains visible. | Save indexed hot/cold work and waits, separate split Admin costs and matched diagnostic profiles. Identify runner delay, observable Owner wait, Wasm init, OPL parse/prepare, traversal and SQLite read work for #291. Label inferred costs and clock limitations. |
| 08 memory, 09 outcomes, 10 coverage | Q08 isolate usage, statistic and limit plus B's both-slot linear memory. Q09 joins the scheduled mutation/list/control to native results and Owner deltas from cases 13–20. Q10 checks delivery, redaction and equivalent instrumentation. | Keep per-version/bucket headroom, freshness under contention, bounded/restart references, membership and cold-control proof. Save coverage, overhead, source/query, sample rate and count. |

4. **Validate before scoring.** Require the declared mix, reconciled counts, equivalent instrumentation and candidate attribution. A skipped required offer, unexpected runtime error, missing/zero baseline or unconfirmed binding population makes the affected pair unusable. Retain both attempts and the reason. For a recoverable measurement problem, restore equivalent state and repeat the **whole pair in its original order** with new run IDs. If a fix changes the binary, policy, route or instrumentation, begin a new comparison on the qualified release pair. A correctness or isolation failure takes the abort path. [Measurement rules][benefit]
5. **Score three valid pairs.** Evaluation computes nearest-rank p95 from each arm's fixed combined population of confirmed Admin list/create/delete binding calls. For each pair report `100 × (A_p95 − B_p95) / A_p95`. For each client class calculate `100 × (B_p95 − A_p95) / A_p95` using scheduled-to-terminal p95, then take that class's median across pairs. Benefit passes at **≥20% binding improvement in at least two of three pairs** and **≤10% median client regression in each of list, create, delete and neighboring control**. Insufficient measured benefit favors fresh. An unusable comparison yields no selection. Carry each arm's independent capacity eligibility forward. An insufficient benefit result still permits D3 on an independently admitted, correct arm.

<a id="gate-k19-d3"></a>
## 5. Run D3 independently on each eligible arm

1. Open a distinct D3 run ID and partial ledger for the arm. Restore the declared starting state, clear fault controls, verify normal product and cold checks, and repeat Q01 against that arm's admitted manifest. Seed **two tenants, two projects each, 25,000 active tuples per indexed graph**. Record hot and independent cold aliases. Keep the split Admin projection within its separate row/byte budgets. Sol records the launch decision on readback. Any change that invalidates the prior proofs returns to step 3. [D3 procedure][d3]
2. Offer one **continuous 30-minute, same-region** schedule with at most 16 outstanding requests. The expected full-window counts per arm are **27,000 hot point checks** (15/s), **3,600 authorized lists** (2/s), **1,800 serialized grant mutations** (1/s) and **1,800 neighboring cold checks** (1/s). Preserve actual achieved counts and all skips, failures and retries. Keep the post-revoke probe identifiable and exclude its verification time from the preceding write acknowledgment.
3. Project Authority verifies first fresh denial under contention and healthy independent controls. Use the case 17 ordering and case 19 roster oracle; reconcile mutations to receipts and source audits. Attach this arm's separate D2 bounded and retained-Owner restart witnesses. Run the D3 column of the evidence map and compare observed **point-check p95 ≤125 ms, acknowledged-write p95 ≤400 ms, isolate memory headroom ≥25%** against the declared budget. Record actuals, sample counts and populations. Headroom is `100 × (limit_bytes − used_bytes) / limit_bytes` for the declared isolate statistic on the serving deployment. Preserve the least observed headroom among qualifying buckets. [Capacity criteria][capacity-gate]
4. Sol records **D3 A** and **D3 B** separately. Each skipped or failed arrival is a throughput miss. Record a disposition for each throughput or budget miss. Missing required measurements or an incomplete continuous window leaves qualification open. Retain the partial attempt and use a new run ID and full 30 minutes on retry. Prepared can be recommended only for this tested scope after both correctness passes, a passing benefit comparison and a qualifying prepared D3.

<a id="gate-k19-abort"></a>
## 6. Abort, reconcile and restore the slot

| Trigger | Immediate action and disposition |
| --- | --- |
| Unexpected allow, stale write, disclosure, mutation, duplicate effect or failed cold control | Stop offers immediately. Mark the safety gate **failed**. Save the last arrival/attempt, revision, current manifest and partial counters. Hold the affected synthetic scope until the Owner verifies its state. |
| Failed churn mutation, repeated capture 503, unexplained authorized-list result, absent required samples, deployment drift or missing authorization | Stop the affected diagnostic/load and retain evidence. Mark an observed contract violation **failed**, an unmet prerequisite **blocked**, and an unscorable comparison **inconclusive**. Sol reviews the recovery and renewed hold lift before further qualifying load. |
| Driver interruption, measurement-only mismatch, skipped required load or missed budget | Record when offers ended and how much actually ran. Preserve the failed/invalid pair or incomplete D3. Apply the retry rule for that stage. A completed D3 budget miss goes to Sol for disposition. |

On **success, abort, deferral or slot change**, use the following closeout under the lock. Drain and reset between matched windows within a continuing slot; perform the full closeout whenever the occupied slot is relinquished.

1. Stop intake, bound the drain and verify the runner and child processes have stopped. Reconcile every in-flight/unknown mutation using its original scoped key, protected receipt, grant and audit readback. Inspect unkeyed unknowns through authorized state inspection. Preserve partial artifacts, outcome commitments and the unresolved-item owner before any destructive fixture retirement.
2. Clear the storage probe, disarm receipt rollback/restart controls, release or expire held decisions, restore the enrolled policy pin, and verify normal behavior. Stop fixture relays and tails. Restore captured ordinary versions and bindings; verify temporary evaluator/control services are unbound before withdrawing them. Confirm tail detachment and effective allocations.
3. Run the ordinary **two-phase, 40-assertion smoke** through a fresh relay across the native-to-split switch. Re-read the ordinary versions, bindings and allocations after smoke. Verify withdrawal of synthetic sessions/grants, temporary credentials and access. Record removal or approved retention for original and retry data, with custodian, reason and expiry/trigger. Preserve fixed smoke state through its redeploy proof and the four run-scoped soak objects through persistence checks, evidence review and any active hold. Independently verify cleanup leaves neighboring fixtures available. [Fixture retirement][retire]
4. The operator signs restoration; identity and data custodians record disposition and the independent verifier signs readback. Keep the slot locked if ordinary restoration, tail removal or smoke is incomplete. Keep ambiguous fixture resources held for reconciliation. Record unresolved items, next owner and retry point. Sol records the slot release time once the restoration checks pass. [Cleanup acceptance][cleanup]

<a id="gate-k19-closeout"></a>
## 7. Complete the two issue handoffs

Use the [run record][record] to write a redacted candidate-specific report under `docs/reports/keto/`. Include both manifests, hold lifts, fixture/collector references by arm and window, exact redacted reproduction commands, partial attempts, restoration verification and reviewers. Record correctness A/B, the three pair verdicts and benefit, D3 A/B, and the scoped mode decision. Link the report and separate verdicts from the [compatibility matrix][matrix], [MVP milestone][milestone] and applicable issue criteria.

| Issue | Evidence required for disposition |
| --- | --- |
| [#208 · Product capacity][issue208] | Per-arm integrated, bounded and restart witnesses, offered and achieved workload, per-operation p50/p95/p99, errors, skips and retries, contention and cold control. Give graph/Admin SQL and binding/connection use, versioned CPU, isolate headroom with denominator, bundle size, collector overhead/redaction, and Sol's disposition for each miss. Identify exactly which deployment qualifies. |
| [#291 · Indexed hot-project latency][issue291] | Same-candidate hot/cold and write rates, sampled CPU and headroom alongside the #208 budgets. Link Q02/Q04–Q08 queries and profiles for scheduling, Owner wait, Wasm initialization, OPL parsing and SQLite reads; give window, version, population, units and sample count. Attach Q09 first-fresh proof. Report confirmed split Admin binding improvement separately and identify any still-unmeasured indexed cost, its owner and next measurement. Sol records the latency disposition before product capacity sign-off. |

[record]: run-record.md
[protocol]: split-admin-benchmark.md
[benefit]: split-admin-benchmark.md#gate-admin-benefit
[capacity-gate]: split-admin-benchmark.md#gate-admin-capacity
[collectors]: k18-collector-spec.md#gate-k18-staging
[tasks]: ../../../../.agents/plans/keto/delivery/split-admin-evidence-plan.md#gate-k19-launch
[adr]: ../../../../.agents/plans/keto/adrs/0014-same-candidate-capacity-gate.md
[cleanup]: ../../../../.agents/plans/keto/delivery/implementation-roadmap.md#cleanup-staging-disposition
[retire]: ../../../../.agents/plans/keto/delivery/transitional-work.md#indexed-fixture-cleanup
[matrix]: ../../../../.agents/plans/keto/docs/source-spec.md#compatibility-and-acceptance-matrix
[milestone]: ../../../../.agents/plans/keto/milestone/02-mvp.md
[runner]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-d1-c73b75d.md
[integrated]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/keto-admin/README.md#integrated-admin-functional-gate
[hold]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/.agents/plans/keto/keto-d3-hold-lift.md
[bounded]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/.agents/plans/keto/stages/d2-verify-bounded-failure.md
[d3]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/.agents/plans/keto/stages/d3-run-qualifying-soak.md
[issue208]: https://github.com/aRustyDev/MaPi/issues/208
[issue291]: https://github.com/aRustyDev/MaPi/issues/291
[f01]: k07-fixture-spec.md#gate-k07-01
[f02]: k07-fixture-spec.md#gate-k07-02
[f03]: k07-fixture-spec.md#gate-k07-03
[f04]: k07-fixture-spec.md#gate-k07-04
[f05]: k07-fixture-spec.md#gate-k07-05
[f06]: k07-fixture-spec.md#gate-k07-06
[f07]: k07-fixture-spec.md#gate-k07-07
[f08]: k07-fixture-spec.md#gate-k07-08
[f09]: k07-fixture-spec.md#gate-k07-09
[f10]: k07-fixture-spec.md#gate-k07-10
[f11]: k07-fixture-spec.md#gate-k07-11
[f12]: k07-fixture-spec.md#gate-k07-12
[f13]: k07-fixture-spec.md#gate-k07-13
[f14]: k07-fixture-spec.md#gate-k07-14
[f15]: k07-fixture-spec.md#gate-k07-15
[f16]: k07-fixture-spec.md#gate-k07-16
[f17]: k07-fixture-spec.md#gate-k07-17
[f18]: k07-fixture-spec.md#gate-k07-18
[f19]: k07-fixture-spec.md#gate-k07-19
[f20]: k07-fixture-spec.md#gate-k07-20
[c01]: k18-collector-spec.md#sig-k18-01
[c02]: k18-collector-spec.md#sig-k18-02
[c03]: k18-collector-spec.md#sig-k18-03
[c04]: k18-collector-spec.md#sig-k18-04
[c05]: k18-collector-spec.md#sig-k18-05
[c06]: k18-collector-spec.md#sig-k18-06
[c07]: k18-collector-spec.md#sig-k18-07
[c08]: k18-collector-spec.md#sig-k18-08
[c09]: k18-collector-spec.md#sig-k18-09
[c10]: k18-collector-spec.md#sig-k18-10
