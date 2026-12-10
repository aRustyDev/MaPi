# K19 staging readiness audit

**December 9, 2026 · Fresh held, prepared held, D3 held.** The fresh Admin path runs and has a prior hosted functional pass. Its latest documented four-project diagnostic still failed the authorized-list contract. The prepared exports exist in the same reactor family, but the split Admin adapter calls the fresh entry point. No eligible same-candidate pair or completed qualifying D3 window was identified. The existing harness can support diagnostic work now. [K19 runbook][runbook] · [Ordered closure tasks][tasks]

## Scope and method

The planning checkout was at `d30e245df8808ab5fa4b42cc21c4bd267ed46fab`. Its local experiment recipe exposes the original oracle, reactor and SQLite comparison. GitHub's default branch and the local `origin/main` both resolved to **`f382595459cedc4b289d1512dd964b4c812aaeb4`**. We traced that immutable tree's recipes to the scheduler, actual Admin and indexed readers, Worker bindings, local fixtures and hosted reports. We also checked the two issue records and the heads, merge status and available checks of the follow-up PRs. The matrices below distinguish source coverage, recorded local execution, recorded hosted execution and gaps. This audit inspected artifacts and reports. It did not exercise a Worker or inspect live staging. [Current experiment recipes][recipes] · [#208][i208] · [#291][i291]

On the audited main tree, `verify-mixed-product-local` drives local workerd, `verify-bounded-read-local` checks the indexed limit, and `scripts/admin-c3-hosted.mjs` drives the integrated functional gate. The historical hosted D3 report identifies an operator-only `.mapi/d3-preflight/run-window.py` controller. Its report establishes a hosted execution. Its private orchestration and current bindings were outside this inspection. The checked-in mixed scheduler returns per-lane summaries, and the split evaluator calls `evaluateSnapshot` without a lifetime selector. These source observations are why the audit assigns separate work for reproducible hosted windows, a per-arrival ledger and the B adapter. Both issue records were open at review. [Harness recipes][recipes] · [Scheduler][sched] · [Private handler][handler] · [Recorded controller][partial]

### What the staging record establishes

| Revision and evidence scope | Result and implication |
| --- | --- |
| `ae4ac16` · merged integrated report | The private fresh assembly passed 46 functional checkpoints, including exact Owner outcomes and retained-Owner restart. The later, open #580 report describes a hosted indexed bounded 503 and healthy cold checks, with direct durable row invariance unverified. Its D3 attempt stopped after **8 min 27.141 s** when revoke 99 returned 503. A partial run and its later restoration cannot qualify 30 minutes. [Integrated matrix][admin] · [Partial D3 report][partial] |
| `451799f` → `ceb5241` · merged fix, hosted follow-up recorded in open #587 | The retained marker located the failed revoke at Owner snapshot capture before evaluator dispatch. The active-only projection fix passed the local 100/101-row regression. In the later ten-minute hosted diagnostic, revokes 99 and 100 both returned 204 with exact grant/revoke audits. Of **618** attempted authorized hot lists, **412** passed and **206** returned unexpected 404. The delegate's one expected fresh 404 was recorded separately. Hot check p95 was **2,337.80 ms** and acknowledged-write p95 **541.62 ms**. Physical runner region was unverified. Treat these as diagnostic observations. [Capture finding][capture] · [Local projection fix][fix] · [Hosted results][diag] |
| `fd3cae3` · open #588 | Local workerd recovered a first page after a concurrent grant, preserved the typed 409 continuation restart and denied a revoked viewer. Current PR checks include a passing Keto Admin job. The explicit retry-exhaustion case remains unverified, no submitted independent review was recorded, and no hosted exact-head pass was found. The retry hypothesis does not establish the origin of every hosted 404. The #586 diagnostic-only review exception also left independent review for D3 outstanding. [Candidate report][retry] · [#588 status][pr588] · [#586 review record][pr586] |

<a id="finding-k19-arms"></a>
## Readiness by decision

The [#588 qualification plan](../../../src/keto/wasm-assessment/fresh-list-contention-qualification.md) maps the 206 unexpected authorized responses to regression cases and defines which hosted result clears the fresh arm's list blocker.

| Decision | Reusable now | First unmet prerequisite and later gates |
| --- | --- | --- |
| **A · Fresh** | The private handler binds a bounded Owner snapshot to a decision. The adapter instantiates Wasm and calls `keto_check`. Product receipts, paging and failure fixtures exist. [Handler][handler] · [Fresh adapter][adapter] | Resolve and review the list-under-write failure. Pin an A assembly, close its missing local variants and collect a counting ledger on the actual reader. Repeat targeted churn and four-project diagnostics, integrated functional and separate hosted bounded proof under its lock. Obtain Sol's hold lift on that manifest. |
| **B · Prepared** | The Go reactor exports prepare/check-prepared. The machine path and reactor tests exercise those exports on one policy. The warm-machine report identifies the same candidate Wasm digest as the historical Admin manifest. [Machine evidence][warm] · [Reactor tests][reactor] | Implement or identify a selectable **two-policy split Admin host**. Admit only after request-local reader, replacement, failed-prepare, two-slot recycle and memory evidence on B. Then satisfy the same product, collector and staging gates as A. |
| **Matched pairs** | The checked-in scheduler handles open-loop arrivals, serialization, skips and draining. A hosted mixed product run has been performed using operator-only orchestration. [Scheduler][sched] · [Operator handoff][partial] | No reproducible six-window A/B, B/A, A/B run with matched seed **and history**, per-arm proof, scheduled-to-terminal observations and confirmed Admin binding p95 was located. Profiling an indexed or machine point check cannot fill the binding population. |
| **D3 per eligible arm** | Four loaded graphs and a cold control were exercised, version-filtered CPU/memory samples collected and the ordinary 40-check smoke restored in the diagnostic. [Diagnostic closeout][diag] | Product lists, per-operation SQL and same-region attribution remain open. Repeat integrated and indexed D2 on the **same** serving versions and verify zero durable effects, fresh denial and the cold control. Sol must authorize each eligible arm and disposition its own full D3. An unresolved B arm need not prevent work on A's independent readiness. [Hold procedure][hold] |

<a id="finding-k19-fixtures"></a>
## K07 fixture evidence

Every row refers to the [K07 case SPEC][k07]. Historical fresh observations and prepared-machine observations carry only the scope shown. B still needs an Admin invocation witness for **every** case. Task numbers link to the closure plan.

| Case | Closest existing evidence | Gap before case credit on the selected release |
| --- | --- | --- |
| [01 · Reset][f01] | Local D1 starts disposable projects. The hosted integrated manifest pins artifacts, schema and fixture identities. [D1][d1] · [Admin matrix][admin] | Record repeatable seed/history commitments and identical oracle results across independent A/B resets. [2][t2] · [3][t3] |
| [02 · Direct/team scope][f02] | Split SQLite tests exercise direct grant, same-project team and removal. Alpha/Beta hosted lists use overlapping user IDs. [Snapshot test][snapshot] · [Admin matrix][admin] | Interleave opposite facts through both action policies on one isolate, with Owner readback and reader attribution. [2][t2] |
| [03 · Viewer/bypass][f03] | Hosted CSRF probes returned 403 with unchanged Owner counts. A viewer-only empty list returned 200. [Admin matrix][admin] | Show a completed evaluator deny for the captured mutation and zero binding/engine calls for the early CSRF refusal on each arm. [2][t2] · [4][t4] |
| [04 · Overlap/late callback][f04] | The prepared-machine fixture rejected an old invocation ID before consulting the active reader. [Warm fixture][warm] | Prove both Admin policies clean up after success/error and preserve the next overlapping invocation's reader. [2][t2] |
| [05 · Recycle][f05] | Single-policy local workerd measured ordinals 255–258 and 260 allowed checks. [Warm fixture][warm] | Exercise both slots at 255–258 with changed facts and an always-allow control. Record A's per-call instantiation and B's generations/memory. [2][t2] · [5][t5] |
| [06 · Eviction/replacement][f06] | Reactor tests clear invalid prepared state and recover from a failed read. Machine restarts are recorded. [Reactor tests][reactor] · [Warm fixture][warm] | Establish independent list/mutation eviction, verified version change and recovery with no old-slot answer on the failing invocation. [2][t2] |
| [07 · Row bound/churn][f07] | Local split accepts 100 live rows, rejects 101 and active expiry, and survives 100 churn cycles. Hosted revokes 99/100 passed on #586. [Local fix][fix] · [Diagnostic][diag] | Complete the 99/100/101 vectors, history-only and live-expiry controls on both arms. Reconcile the scored authorized lists on the fixed release. [1][t1] · [2][t2] · [6][t6] |
| [08 · Byte bound][f08] | Owner code checks canonical projection UTF-8 length at 64 KiB. The private HTTP handler bounds its larger envelope. [Projection][projection] · [Handler][handler] | No measured 65,535/65,536/65,537-byte two-arm corpus located. Establish rejection stage, envelope size, zero dispatch and protected readback. [2][t2] · [4][t4] |
| [09 · Bound identity][f09] | The handler validates scope/pinned list policy. The Owner constructs a nonce and verifies the returned digest. Local tests exercise result classification. [Handler][handler] · [Owner binding][binding] · [Snapshot test][snapshot] | Supply per-field request and reply mismatch vectors, admission-stage counts and an authorized deny control for each mode. [2][t2] · [4][t4] |
| [10 · Deadline][f10] | D1 records client deadlines. The examined split fetch/replay path supplies no evidence of the specified Owner deadline before dispatch and before release. [D1][d1] · [Owner binding][binding] | Establish the deadline contract, independently verify both expiry points, distinguish post-commit client timeout, and observe zero protected effects. [2][t2] · [4][t4] |
| [11 · Trap/failed read][f11] | Reactor failed-read/recovery tests and hosted **scoped outage/storage fault** with zero effects and a healthy neighbor exist. [Reactor tests][reactor] · [Admin matrix][admin] | Exercise an actual trap and failed reader separately on list and create, then recover each arm. The outage wrapper proves a different failure boundary. [2][t2] · [7][t7] |
| [12 · Failure inside negation][f12] | Generic reader/mapper failures have reactor coverage. The enrolled split policies select viewer/admin relations. [Reactor tests][reactor] · [Admin adapter][adapter] | No paired branch-specific absent/present/failed-read/recovery transcript located. Use the local conformance policy and exclude its calls from the Admin denominator. [2][t2] |
| [13 · ID create/delete/retry][f13] | Hosted fresh matrix witnessed 201 with exact replay, empty 204 replay, changed-body 409, independent receipt scopes and exact audits. [Admin matrix][admin] | Preserve per-attempt and per-effect counts and repeat on the selected A and B releases. [3][t3] · [7][t7] |
| [14 · Lost reply/restart][f14] | Retained-Owner restart/replay and first denial by a revoked delegate were witnessed on the earlier assembly. [Admin matrix][admin] | Join the unknown client outcome to one original commit and authorized replay. Record the unauthorized receipt probe separately on each arm. [3][t3] · [4][t4] |
| [15 · Identifier privacy][f15] | Resolved, duplicate and unresolved identifiers replayed empty 202 with one receipt per key. No-op grant/audit counts stayed unchanged. [Admin matrix][admin] | Repeat both modes and compare public bytes and private per-variant deltas without publishing the resolution. [3][t3] · [7][t7] |
| [16 · Rollback][f16] | Scoped receipt-write failures for create/delete returned 500, kept counts stable, then succeeded after disarm. [Admin matrix][admin] | Confirm revision as well as grant/audit/receipt invariance on A and B, and distinguish rollback from 503 and indeterminate dispatch in the ledger. [3][t3] · [4][t4] |
| [17 · First fresh denial][f17] | Hosted held stale create was refused. The next delegated list returned 404. #587 records one hosted fresh probe, while its local churn loop checked after every revoke. [Admin matrix][admin] · [Diagnostic][diag] | Preserve ordered acknowledgment, first check, held-write readback and fresh regrant on each arm. Demonstrate the under-load sentinel. [3][t3] · [6][t6] |
| [18 · Grant-and-revert][f18] | Local held create returned 404 with zero target grants, success audits or receipts. A fresh key then succeeded once. [Reverted-grant fixture][fix] | Bind both observations to the covered revision and an exact hosted Owner/arm. [3][t3] · [7][t7] |
| [19 · Roster/empty/concealed][f19] | Earlier hosted membership, empty page, concealed viewer and foreign cursor passed. #587 observed 206 unexpected authorized 404s, excluding one expected delegate denial. [Admin matrix][admin] · [Diagnostic][diag] | Resolve authorized-list contention, include malformed-token outcome, prove correct membership and disclose all retries per product arrival. [1][t1] · [4][t4] · [6][t6] |
| [20 · Cursor restart][f20] | Earlier hosted grant-and-revert yielded typed 409 and successful traversal. #588 has local retry, revoked-viewer and stale-continuation evidence. [Admin matrix][admin] · [Retry candidate][retry] | Verify exhausted retry disposition and the 200/409/404 distinctions under concurrency. Repeat with normal client on the candidate for each arm. [1][t1] · [7][t7] |

<a id="finding-k19-collectors"></a>
## K18 collector evidence

The [K18 queries][k18] specify the extract that an operator needs. An executable SQL example or dashboard metric alone does not establish that an arm produced its required records.

| Collector | What the harness or recorded run supplies | Missing evidence for K19 |
| --- | --- | --- |
| [01 · Candidate manifest][c01] | Hosted manifests have role versions, allocations, policy/Wasm hashes, effective bindings and restoration. #587 could show configured migrations. Its product observer could not verify every applied SQLite revision. [Admin matrix][admin] · [Diagnostic][diag] | Reconcile expected/observed settings, applied schema and seed/history, A/B mode and actual same-region runner placement before each qualifying window. [3][t3] · [7][t7] |
| [02 · Arrivals/attempts][c02] | Scheduler counts offers, attempts, skips by reason, retries and drain. It computes scheduled time internally but exports aggregate dispatch-to-terminal distributions. D1 verified interruption. #587 used four real lanes. [Scheduler][sched] · [D1][d1] · [Diagnostic][diag] | Export one record per offered arrival and per attempt including scheduled-to-terminal and create/delete/control class. Distinguish client retries from any internal Owner retry. Prove both short-window and D3 profiles. [3][t3] · [4][t4] |
| [03 · Actual readers/binding][c03] | Actual Owner send/classification and evaluator entry can be located in source. The retained marker identifies selected error phases. [Owner binding][binding] · [Handler][handler] · [Retained marker][capture] | No complete bidirectional ordinal join or Owner-clock binding p95 found. Count bypass, unmatched, retry and confirmed Admin populations independently from indexed hot/cold. This blocks even scoring a fresh-only baseline. [4][t4] |
| [04 · Queue/admission][c04] | Local sequential/concurrent workerd runs suggest contention. Hosted timing includes relays. #587 measured peak outstanding 16. [Indexed profile][profile] · [Diagnostic][diag] | Distinguish driver lag, caller round trip, handler and measurable admission wait by lane/clock. Mark platform wait unresolved if no valid observation exists. [4][t4] · [5][t5] |
| [05 · Reactor/OPL/callback][c05] | Local Node indexed profile separates initialization and parse, counts callbacks. The single-policy machine harness records prepared/recycle effects. [Indexed profile][profile] · [Warm fixture][warm] | Per-invocation Admin instantiate/prepare, slot generation and callbacks on the actual deployment, plus separate indexed stage profiles. [2][t2] · [5][t5] |
| [06 · SQL/projection/bytes][c06] | Local active-index/query-plan evidence exists. #587 measured namespace-periodic SQL totals for both DOs. [Local fix][fix] · [Hosted telemetry][diag] | Missing graph and Admin **statement and final cursor row counts by product operation**. Projection/envelope/copy bytes, elapsed read and actual binding use still need attribution. This is an explicit D3 launch blocker. [5][t5] · [6][t6] |
| [07 · Runtime CPU][c07] | #587 retained versioned owner/graph ingress CPU and wall samples plus version-filtered Worker aggregates. The graph route mixes hot and cold checks. [Hosted telemetry][diag] | Link operation/reader/sample coverage to each new version and collect indexed phase profiles in separate diagnostic windows. Whole-invocation wall p95 cannot apportion queueing or parsing. [5][t5] |
| [08 · Memory][c08] | #587 measured evaluator p99.9 isolate memory of 60,365,320 bytes (55.0% headroom against 134,217,728). DO periodic readings were scoped to namespace/window. Single-machine-slot tests measured Wasm linear memory. [Hosted telemetry][diag] · [Warm fixture][warm] | Repeat for each exact allocation and statistic, demonstrate B with both slots populated across recycle, and report worst applicable bucket. Do not promote the prior 55% reading to B or a new A version. [5][t5] · [7][t7] |
| [09 · Protected outcomes][c09] | 46 hosted integrated checks and churn audit/denial observations exist. Local D2 verified durable invariance. The #580 hosted indexed D2 had HTTP/cold evidence without direct durable rows. [Admin matrix][admin] · [Local D2][d2] · [Hosted bounded attempt][partial] | Add independent, authorized readback for exact hosted D2. Join expected list/receipt/revision assertions and first post-revoke probe to the actual arrival, including any unknowns. [3][t3] · [6][t6] · [7][t7] |
| [10 · Delivery/redaction/overhead][c10] | A narrow retained canary produced one allowlisted marker on the candidate and zero on the ordinary Owner, with tail detachment and ordinary smoke checked. [Capture finding][capture] · [Diagnostic closeout][diag] | Demonstrate coverage/redaction on all enrolled sources/destinations and both arms, compare matched collector-overhead windows, and retain independent credential/data disposition for original and retry scopes. [5][t5] · [7][t7] |

## Decision and next evidence

Start the [ordered #208/#291 tasks][tasks] with the reviewed contention candidate and the two-mode Admin harness. The runner and measurement work can proceed while the list fix is evaluated. The critical staging boundary is a correct authorized roster under churn **and** attributable collector samples, followed by the exact-assembly integrated and bounded gates. The historical issue comments on `497b933` predate the later hosted diagnostics. Keep the fresh/prepared benefit, indexed latency disposition, and D3 A/B verdicts separate in the [run record][record]. No runtime, deployment, issue or PR was changed by this audit.

[runbook]: ../../../src/keto/wasm-assessment/k19-staging-runbook.md
[record]: ../../../src/keto/wasm-assessment/run-record.md
[k07]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md
[k18]: ../../../src/keto/wasm-assessment/k18-collector-spec.md
[i208]: https://github.com/aRustyDev/MaPi/issues/208
[i291]: https://github.com/aRustyDev/MaPi/issues/291
[pr586]: https://github.com/aRustyDev/MaPi/pull/586
[pr588]: https://github.com/aRustyDev/MaPi/pull/588
[recipes]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/experiments/keto-sqlite-do/.justfile
[sched]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/experiments/keto-sqlite-do/mixed-scheduler.mjs
[adapter]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/experiments/keto-sqlite-do/owner-snapshot/keto-profile.mjs
[binding]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/scripts/build-management-test.mjs#L283-L323
[handler]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/experiments/keto-sqlite-do/owner-snapshot/evaluator-worker.mjs
[snapshot]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/experiments/keto-sqlite-do/owner-snapshot/test.mjs
[projection]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/experiments/keto-sqlite-do/owner-snapshot/projection.mjs
[reactor]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/experiments/keto-sqlite-do/test-reactor.mjs
[warm]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-machine-warm-local.md
[admin]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-integrated-admin-ae4ac16.md
[capture]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-revoke-diagnostic-451799f.md
[fix]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-snapshot-projection-f5e788c.md
[profile]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-indexed-local-profile.md
[d1]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-d1-c73b75d.md
[d2]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-d2-ca2b4b1.md
[hold]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/.agents/plans/keto/keto-d3-hold-lift.md
[partial]: https://github.com/aRustyDev/MaPi/blob/f1b920a90438b42210b68c938fb6472bfc8fff4c/docs/src/reports/keto-d3-ae4ac16.md
[diag]: https://github.com/aRustyDev/MaPi/blob/3c6bfe3c4e5b1dcc2b1163fffcae57f38f4aece9/docs/src/reports/keto-revoke-diagnostic-ceb5241.md
[retry]: https://github.com/aRustyDev/MaPi/blob/fd3cae3cc5bebac68d5253654d9d98ccc090a4df/docs/src/reports/keto-c3-contention-ceb5241.md
[tasks]: ../../../../.agents/plans/keto/delivery/split-admin-evidence-plan.md#gate-k19-readiness-work
[t1]: ../../../../.agents/plans/keto/delivery/split-admin-evidence-plan.md#task-k19-readiness-1
[t2]: ../../../../.agents/plans/keto/delivery/split-admin-evidence-plan.md#task-k19-readiness-2
[t3]: ../../../../.agents/plans/keto/delivery/split-admin-evidence-plan.md#task-k19-readiness-3
[t4]: ../../../../.agents/plans/keto/delivery/split-admin-evidence-plan.md#task-k19-readiness-4
[t5]: ../../../../.agents/plans/keto/delivery/split-admin-evidence-plan.md#task-k19-readiness-5
[t6]: ../../../../.agents/plans/keto/delivery/split-admin-evidence-plan.md#task-k19-readiness-6
[t7]: ../../../../.agents/plans/keto/delivery/split-admin-evidence-plan.md#task-k19-readiness-7
[t8]: ../../../../.agents/plans/keto/delivery/split-admin-evidence-plan.md#task-k19-readiness-8
[t9]: ../../../../.agents/plans/keto/delivery/split-admin-evidence-plan.md#task-k19-readiness-9
[f01]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-01
[f02]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-02
[f03]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-03
[f04]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-04
[f05]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-05
[f06]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-06
[f07]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-07
[f08]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-08
[f09]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-09
[f10]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-10
[f11]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-11
[f12]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-12
[f13]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-13
[f14]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-14
[f15]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-15
[f16]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-16
[f17]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-17
[f18]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-18
[f19]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-19
[f20]: ../../../src/keto/wasm-assessment/k07-fixture-spec.md#gate-k07-20
[c01]: ../../../src/keto/wasm-assessment/k18-collector-spec.md#sig-k18-01
[c02]: ../../../src/keto/wasm-assessment/k18-collector-spec.md#sig-k18-02
[c03]: ../../../src/keto/wasm-assessment/k18-collector-spec.md#sig-k18-03
[c04]: ../../../src/keto/wasm-assessment/k18-collector-spec.md#sig-k18-04
[c05]: ../../../src/keto/wasm-assessment/k18-collector-spec.md#sig-k18-05
[c06]: ../../../src/keto/wasm-assessment/k18-collector-spec.md#sig-k18-06
[c07]: ../../../src/keto/wasm-assessment/k18-collector-spec.md#sig-k18-07
[c08]: ../../../src/keto/wasm-assessment/k18-collector-spec.md#sig-k18-08
[c09]: ../../../src/keto/wasm-assessment/k18-collector-spec.md#sig-k18-09
[c10]: ../../../src/keto/wasm-assessment/k18-collector-spec.md#sig-k18-10
