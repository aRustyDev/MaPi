# Issuer code exchange and refresh evidence

**December 9, 2026 · Placement verdict: inconclusive for both operations.** Local SQLite runs demonstrate issuance, rotation and durable release under specific orderings. The hosted PostgreSQL reports measured storage activity for both operations and client latency for refresh. The reviewed receipts supply no matched cost comparison for the SQLite pair. The first missing measurement is a healthy code and an ordinary refresh on pinned local bytes, each joined from the caller through both live Session checks to its original release receipt. [Measurement runbook](issuer-runbook.md) · [Open instrumentation tasks](instrumentation-tasks.md) · [Blank sheet for a new run](issuer-evidence-template.md)

## Run identity

Each label identifies a separate evidence scope. Follow its source for full pins, runtime and receipt fingerprints. The rows below summarize published aggregates and readbacks. Attempt timestamps, sample clocks and variant identities for a new placement trial still need [I01] and [I11].

| Label | Build, environment and evidence scope |
| --- | --- |
| PG | Nov 25 hosted Phase 0, Hydra v26.2.0, Hyperdrive → Neon PostgreSQL, instrumented calls and isolated DB counts. The report identifies the handler and caller versions. [PG] |
| Compact | Older hosted compact PostgreSQL candidate `6cf559fb…`, version-filtered engine telemetry and a tagged refresh series. [Compact] |
| PoC | Dec 2 local workerd + DO SQLite, reactor `289a9e68…`, Node 24.22.3, Go 1.26.9, base `d30e245` plus local changes. Synthetic Admin fixture. [PoC] |
| Receipt | Local SQLite receipt fixture, injected authority, opaque and experimental JWT Wasm digests in the report. The report distinguishes test builds from the packaging manifest. [Receipt] |
| Prebuilt / Fix | Two local opaque workerd manifests, `45e8ff97…` then `345ddf0a…`. Real Nextgen, with a separate authority proxy in controlled schedules. Different Issuer bytes changed a public error. [Prebuilt] · [Fix] |
| H08 / H13 | Retained opaque pair `cd1aa189…` with eight matched H08 receipts. H13 has separate hosted observations and exact-module local controls. One local reproduction used forced authority replies. [H08] · [H13 local] · [H13 hosted] |
| Signed | Pre-RC1 signed local workerd manifest `fa563298…`. The Dec 5 native runs and Dec 8 independent JS/Go diagnostics used this manifest under different harnesses. Dec 8 also tested simulated RC1 issuers. [Signed native] · [RP] |
| RC1 target | Revised native signed candidate and same-pair H17/H18 Stage score are outstanding in the reviewed records. The two RP fixture issuers are a separate adapter control. [RC1 entry] · [H18] |

## Observation ledger

| Cohort | Authorization code | Refresh | What still needs measurement |
| --- | --- | --- | --- |
| PoC, healthy and denial | S256 exchange returned access, refresh and verified ID tokens. Incorrect verifier and consumed-code replay returned token-free `invalid_grant`. Code and PKCE state inspected. [PoC] | Ordinary rotation succeeded. One eight-way reuse gave one replacement and seven token-free denials. Reuse invalidated the winner, and a sibling grant remained usable. [PoC] | Per-attempt elapsed time, client-auth rejection before credential lookup, and owner join on the selected baseline. [I01] · [I02] · [I04] |
| Local opaque, linked release | Real-Hydra fixture matched the returned access credential to the active row and exact released attempt. Missing/substituted linkage withheld credentials. [Receipt] | Same link verified for rotation. On prebuilt modules, 1/8 concurrent refreshes released, one mutation settled, and its receipt matched. [Receipt] · [Race] | Commit-to-release interval, receipt/digest CPU, and separate caller delivery. [I06] |
| Local opaque, controlled failure | After commit, unavailable, thrown and timed-out final replies each produced a token-free 503, denied the attempt, cleaned the grant and preserved its neighbor. [Prebuilt] | All three schedules had the same scoped outcome. Removing the binding before mint preserved the inspected rows and returned token-free 503. Restoring it allowed rotation. [Prebuilt] · [Race] | Stage-specific lookup, authority and settlement costs. Caller cancellation and dependency timeout need distinct counts. [I04] · [I05] · [I06] |
| Local opaque, logout ordering | For form and SDK logout held before release, the earlier bytes gave 503 twice, the fixed bytes gave 400 `invalid_grant` twice. [Prebuilt] · [Fix] | Both logout surfaces made the same transition on refresh. A separate held refresh after scoped revoke gave token-free 400 on fixed bytes. [Fix] | New-arm parity and causal timestamps relative to release. [I05] · [I06] |
| Hosted opaque H13 | H12 read back one closed grant/fence, completed cleanup, zero remaining code/access/refresh rows or pending attempts, and separate Session expiry. No timed, joined code observation appears in those closeout receipts. [Stage disposition] | Eight concurrent requests returned seven token-free 503s and one 400. One committed mutation settled denied, zero releases and zero pending. Three grants cleaned. Local controlled reproduction matched the counts. The historical hosted queries returned zero matching records, leaving each hosted response branch unknown. [H13 hosted] · [H13 local] | H13 remains held. A fresh scoped window must first join one healthy hosted 200 to both authority checks and its own rotation/release. Local controls already exist. [I08] |
| Signed predecessor, healthy | All four exchanges returned HTTP 200 across two real local origins × JS/Go. Both RPs rejected the artifacts on both origins. [RP] | Four diagnostic rotations by the test custodian returned HTTP 200. Both RPs rejected the results on both origins. No authenticated RP session resulted. An earlier exact-module native control observed one 200, one mutation, one release and zero pending. [RP] · [Signed native] | Per-operation signed CPU/latency and native RC1 successes. The 41 passing RC1 fixture tests measure adapter behavior. [I09] |
| Signed predecessor, ordered refresh | The native browser verified S256 and RS256 issuance on the historical profile. Its post-commit relay also covered code/logout. [Signed native] | Uncontrolled race: one 200, seven token-free 400, one release, zero pending. Close first: two token-free 400, one mutation, zero releases and zero pending. Release first: sole 200 and one release. Deliberate reply discard recovered the original receipt, and replay returned 400 without another mutation. [Signed native] | Repeat the ordered and discarded-reply controls on the revised bytes. Capture owner decision, caller delivery and any later drain as separate events. [I06] · [I07] · [I09] |

## Cost attribution

Each row distinguishes observed work from the missing quantity. Whole-request PostgreSQL storage counts are listed once below. The reports do not apportion those counts across preflight, mutation and release. The source predicts **two reactor initializations, two Go registry constructions, four scoped secret derivations and two B05 authority calls** on a healthy predecessor request. Those are hypotheses for each operation. [Function-level cost map](../../../reports/hydra/wasm-candidate-matrix.md#issuer-token-exchange-cost-map)

| Step | Code exchange evidence | Refresh evidence | Missing probe and task |
| --- | --- | --- | --- |
| T01 · Admit and forward | Four native signed exchanges reached the endpoint. [RP] | Four native signed diagnostic rotations reached the endpoint. [RP] | Monotonic caller span, ingress/private-binding wall, Edge CPU, validated bytes and actual copies. [I01] · [I02] |
| T02 · Preflight | Bad S256 and consumed code observed. [PoC] | Reuse distinguished from an ordinary eligible credential. [PoC] | Per-invocation reactor/registry/HMAC counts, purpose CPU, parse and credential lookup costs, including early exits. [I03] · [I04] |
| T03 · Match grant | SQLite code/PKCE state observed around exchange. [PoC] | Exact-grant closure preserved a neighboring chain. [Race] | Lookup statements, rows and scope/epoch comparison CPU by match verdict. For signed code and refresh, collect the private grant-to-current-enrollment comparison at preflight. [I03] · [I04] |
| T04 · Initial live Session check | Post-commit cases reached mutation before the injected final fault. [Prebuilt] | In the controlled H13 local reproduction, the first check was active. Removing authority in another fixture withheld mint. [H13 local] · [Race] | A separate slow-Registry fixture returned unavailable at 2,010 ms. Healthy per-operation initial-call count, answer, round trip and Registry/Nextgen CPU versus wait remain open. [Registry fixture] [I05] |
| T05 · Reserve and mutate | One committed attempt and matching active row seen before each final fault. [Prebuilt] | Same observation for three fault cases. One durable mutation in the eight-request hosted H13 race. [Prebuilt] · [H13 hosted] | Second setup, credential crypto, SQL/control crossings and bytes, actual statements/rows, transaction occupancy, signed access versus ID work. [I02] · [I03] · [I04] · [I09] |
| T06 · Link and digest buffered response | Link and active-row match independently checked. Missing or substituted linkage withheld credentials. [Receipt] | Independent signature-link check also passed for refresh. [Receipt] | Receipt reads, response bytes/copies, parse/digest exclusive CPU and match verdict per attempt. [I02] · [I06] |
| T07 · Final live Session check | Proxy observed a real active reply before each injected failure. [Prebuilt] | Same observation. One proxy hold ended within 2.4 s against a 3 s configured timeout. The interval starts inside the proxy. [Prebuilt] | Healthy second round trip and owner CPU/wait, distinct from T04 and deliberate holds. [I05] |
| T08 · Fence and release | Receipt fixture verified exact released attempt. Fixed logout schedules denied committed code. [Receipt] · [Fix] | Signed predecessor has an ordinary 1:1 mutation/release readback and a discarded-reply readback. [Signed native] | On signed code and refresh, time the final Issuer-local enrollment comparison with the admission, attempt/receipt, active row and grant fences after active B05. Record the policy-commit order, final enrollment verdict, release count and protected owner reference. Join the independent T09 caller observation by case. [I04] · [I06] |
| T09 · Return | Native pre-RC1 4/4 HTTP 200, 0/4 accepted by the RPs. [RP] | Native pre-RC1 4/4 HTTP 200 on diagnostic rotation, 0/4 accepted. Compact PostgreSQL had 1.07 s client p95 for 12 sequential rotations. [RP] · [Compact] | Record actual caller status, headers, full-body or loss verdict and wire reference. SQLite code/refresh p50/p95/p99, CPU per success, response copy bytes, true completions and throughput remain open. [I01] · [I02] · [I11] |
| T10 · Quarantine and cleanup | Exact target cleaned after post-commit denial. [Prebuilt] | Same scoped result. Separately, a 128-grant fixture with one unused code and 127 access/refresh pairs drained four batches across two restarts in a 204.6 s **whole-suite** run with injected authority. [Receipt] | Per-originating-operation deferred CPU, writes/retries, due-to-start lag, time to drain and impact on concurrent foreground grants. [I07] · [I11] |
| T11 · Deny or withhold | Token-free proof/replay denials and final-fault 503 verified on local bytes. [PoC] · [Prebuilt] | Caller and durable counts known for hosted H13. Local forced replies account for a possible status mix. [H13 hosted] · [H13 local] | Count pre-/post-commit denials, cancellations, lost responses and unexpected releases. Join branch and owner outcome or flag unresolved. [I01] · [I05] · [I06] · [I08] |
| Unattributed | No matched profile for a successful SQLite code exchange. | No matched profile for an ordinary SQLite refresh. | Per-role total and exclusive CPU, unknown symbols, critical-path wall residual, confirmed cold/reset coverage, isolate peak, observer overhead and paired comparison. [I01] · [I03] · [I10] · [I11] |

## Outstanding qualification evidence

These rows describe receipts still needed for the candidate matrix. Historical measurements above retain their original scope. Use a new sheet for the exact signed build or proposed cohort. [Per-run sheet](issuer-evidence-template.md) · [Candidate matrix](../../../reports/hydra/wasm-candidate-matrix.md#edge-release-evidence)

| Scope and status | Evidence required to close the row | Review or decision |
| --- | --- | --- |
| Local H16 enrollment · open | On the same signed bytes as the 17 RC1 cases, collect seven individual ENROLL-01–07 verdicts. Join grant-bound versus current enrollment at token preflight and the post-B05 release transaction. For canonical GET UserInfo show the final post-B05 read before subject release, zero writes and the wire outcome. Retain both race orders and mutation counts. File the T08 or U05 decision and owner reference separately from the caller’s delivery and wire reference. [Signed enrollment ledger](issuer-evidence-template.md#signed-enrollment-ledger) | Product/Identity and Issuer own qualification, Session witnesses B05 and Edge supplies redacted wire results. Release and conformance reviewers score both sheets. [Cases, denials and outage controls](issuer-runbook.md#signed-enrollment-checks) |
| Stage-only rehearsal · receipt outstanding (EG01–EG03) | Pin the isolated cohort, baseline and standalone Edge, bindings and SDK digests. Record original Session/Issuer writers and namespaces before and after reversal, SDK-1/RC1 on both paths, the surviving scoped write, closed-grant denial, healthy neighbor, and Flagship fallback or hold. | Edge, Session and Issuer owners attest the Stage receipt. It closes the Stage routing rehearsal. [R1](index.md#task-prod-edge) |
| Intermediate production gate · conditional (EG04–EG05) | Protected approval for the exact cohort, routes/features, candidate/fallback bindings, writers, deferred-role operators, bounds, stops, fallback and rollback. | Hydra release reviewer and application owner jointly approve the gate before qualification. [Gate scope](../stateful-release.md#intermediate-production-cohort) |
| Production qualification · conditional (EG06–EG09) | Join the actual pair’s H19 signer and H20 independent recovery receipts, writer continuity after a write and reversal, deferred-work recovery, and per-Worker operations and on-call receipts. A changed writer or namespace requires held H21 drain, transfer and reversal. | Hydra release reviewer records pass or hold against the approved gate. [Qualification procedure](i12-requalification-retirement.md#edge-rehearsal-and-cohort-qualification) |
| Live movement or later reopening · conditional (EG10–EG12) | For each action record the cohort, gate, passing review, owner decision and serving-binding readback. Retain each action reference in the protected production packet. | Application owner separately authorizes live movement and issues a fresh authorization for any later reopening. Missing approval or evidence keeps the cohort held. [Release records](../../../reports/hydra/data-flow-map.md#edge-release-records) |

### I11 paired enrollment status

The reviewed records contain **0/6 witnessed results for native A and 0/6 for variant B**. Each open row below corresponds to one ENROLL-04 result in the per-run sheet. When evidence arrives, enter the bounded observations and protected references from the exact arm, then record pass, failure or the remaining gap. A dash means evidence is outstanding. [Per-run results](issuer-evidence-template.md#i11-paired-enrollment-results) · [Instrumentation task](instrumentation-tasks.md#i11-enrollment-parity)

| Arm | Operation | Scheduled order | Case, B05 phase witnesses and policy-order refs | Actual final Issuer decision, release or write count / owner ref | Actual independent caller delivery / wire ref | Follow-up / verdict or gap |
| --- | --- | --- | --- | --- | --- | --- |
| A · Native | Code exchange | Clear first | — | — | — | Open |
| A · Native | Code exchange | Decision first | — | — | — | Open |
| A · Native | Refresh | Clear first | — | — | — | Open |
| A · Native | Refresh | Decision first | — | — | — | Open |
| A · Native | Canonical GET UserInfo | Clear first | — | — | — | Open |
| A · Native | Canonical GET UserInfo | Decision first | — | — | — | Open |
| B · Variant | Code exchange | Clear first | — | — | — | Open |
| B · Variant | Code exchange | Decision first | — | — | — | Open |
| B · Variant | Refresh | Clear first | — | — | — | Open |
| B · Variant | Refresh | Decision first | — | — | — | Open |
| B · Variant | Canonical GET UserInfo | Clear first | — | — | — | Open |
| B · Variant | Canonical GET UserInfo | Decision first | — | — | — | Open |

For code and refresh, join preflight, T04, the original consumption or rotation and its receipt, then active T07 to the T08 decision. Record the comparison of grant-bound and current enrollment with admission, exact receipt, active row and fences. For canonical GET UserInfo, join the existing released receipt and single active U04 to U05. Record its enrollment and eligibility checks before `openid` or subject release and verify zero authorization writes. If B05 was active and the final Issuer read failed, retain the active witness and unavailable owner decision in the separate ENROLL-07 control. [I05 phase ledger](issuer-evidence-template.md#i05-phase-ledger) · [I06 settlement rules](i06-mint-delivery.md#signed-enrollment-decisions)

Update the coverage totals from independently witnessed clear-first and decision-first rows. HTTP arrival time alone cannot establish either order. Missing evidence leaves parity inconclusive, and a confirmed clear-first credential release or subject disclosure vetoes adoption. The signed H16 case sheets and warm performance windows retain their own verdicts. [I11 acceptance](i11-paired-placement.md#gate-i11-decision)

### H18 release status

The reviewed records contain no scored H18 ledger for the selected signed SQLite pair. The **97 scheduled observations** below are requirements for its approved #135 window. The 12 I11 placement results belong to the separate fault-window ledger above. Keep both run IDs and exact serving manifests with their respective verdicts. [Candidate matrix](../../../reports/hydra/wasm-candidate-matrix.md#h18-release-qualification) · [H18 run procedure](issuer-runbook.md#h18-release-observations)

| Scheduled phase | IDs | B05 Session evidence | Final Issuer decision evidence | Independent caller evidence required | Status |
| --- | ---: | --- | --- | --- | --- |
| First discovery | 1 | Inapplicable | Token settlement inapplicable | Discovery verdict and elapsed time | Open |
| Sequential discovery | 12 | Inapplicable | Token settlement inapplicable | Discovery verdict and elapsed time per ID | Open |
| Sequential JWKS | 12 | Inapplicable | Token settlement inapplicable | Public key set verdict and elapsed time per ID | Open |
| Healthy sequential refresh | 12 | T04 and T07 status and wait | Original rotation and receipt, final T08 enrollment and fence verdict, release count | Actual HTTP or transport outcome, elapsed time, header and full-body RC1 verdicts for a received response | Open |
| Mixed discovery/JWKS, concurrency 1 | 20 | Inapplicable | Token settlement inapplicable | Ten discovery and ten JWKS verdicts, elapsed time per ID and batch spans | Open |
| Mixed discovery/JWKS, concurrency 2 | 20 | Inapplicable | Token settlement inapplicable | Ten discovery and ten JWKS verdicts, elapsed time per ID and batch spans | Open |
| Mixed discovery/JWKS, concurrency 4 | 20 | Inapplicable | Token settlement inapplicable | Ten discovery and ten JWKS verdicts, elapsed time per ID and batch spans | Open |

Each refresh ID counts once. If T08 released and the reply was lost, retain the confirmed release and the caller’s failed delivery under the same ID. Stop the chain and reconcile the original attempt. Only scheduled H18 IDs enter release totals and latency. The historical compact-pair timings below are comparators. [H18 release score sheet](../h18-hosted-runtime/evidence-matrix.md#scored-workload)

## Comparison and correctness

| Historical measurement | Code exchange | Refresh | Applicable boundary |
| --- | --- | --- | --- |
| Phase 0 Worker-to-Hyperdrive synchronization cycles | 31 per successful exchange, n=11 | 27 per successful rotation, n=4 | Complete instrumented request. Physical upstream round trips unknown. [PG] |
| Phase 0 isolated Neon statement executions | 18 per exchange, n=3 | 14 per rotation, n=3 | Separate DB observations. SQLite bridge calls, SQL statements and rows need independent counters. [PG] · [I04] |
| Hosted compact sequential caller latency | No code series in this workload | p95 1.07 s, n=12 rotations. All five expected trace stages matched each of the 12 tagged requests after a stage-specific query. | PostgreSQL comparator. The released-pair score requires a SQLite ledger and independent owner joins. [Compact] · [I08] · [I11] |
| Hosted compact resource telemetry, shared across routes | No code-only distribution | No refresh-only distribution | Mixed invocation CPU p95 746 ms, wall p95 1,899 ms. Peak sampled Wasm linear memory 50 MiB. Engine outcomes: 300 successful, 10 canceled, zero exceededMemory. No total-isolate peak or one-to-one mapping of provider cancellation to caller failure. [Compact] · [I10] |
| Matched SQLite placement trial | No measured baseline/variant difference or interval | No measured baseline/variant difference or interval | Warm/cold, hot/distributed and cleanup on/off cohorts, per-role memory and reset coverage remain open for both. Track ENROLL-04 against the separate [12-result enrollment table](#i11-paired-enrollment-status). [I10] · [I11] |

**Correctness gate.** The predecessor evidence covers target and neighbor behavior under release, denial and restart. It also records failures against RC1, including token type spelling, access scope and ID-token claims. Carry those cases into the signed run with the required client-auth headers, exact status/body, token purpose and current grant/Session state. Keep the failure rows when calculating availability. [RP] · [RC1 entry] · [I06] · [I09]

## Review and retirement

No reviewed result identifies a dominant SQLite function or supports a placement change. Start locally with the caller/owner join and the two B05 observations. Use the separate H13 control to resolve the opaque Stage hold, and the revised signed candidate for RC1 and H17/H18. The task register also assigns cleanup, removal of test access and requalification when bytes or owners change. [I01] · [I05] · [I08] · [I09] · [I11] · [I12]

[PG]: https://github.com/aRustyDev/MaPi/blob/2e7798bfb46d3b267e3928e20b31803f54ef375d/docs/hydra-phase-0-evidence.md#runtime-and-unresolved-observations
[Compact]: https://github.com/aRustyDev/MaPi/issues/135
[PoC]: ../../../reports/hydra/sqlite-do-poc.md#results
[Receipt]: ../../../reports/hydra/access-receipt-local.md
[Race]: ../../../reports/hydra/prebuilt-races-local.md
[Prebuilt]: ../../../reports/hydra/prebuilt-postcommit-local.md
[Fix]: ../../../reports/hydra/fence-fix-local.md#package-and-local-checks
[Registry fixture]: ../../../reports/hydra/mvp-nextgen.md
[H08]: ../../../reports/hydra/h16-entry.md#h08-receipt-crosswalk
[H13 local]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/hydra-h13-local-reproduction-20261207.md
[H13 hosted]: https://github.com/aRustyDev/MaPi/issues/164#issuecomment-7500767060
[Stage disposition]: ../../../../.agents/plans/hydra/delivery-roadmap/index.md#staging-decisions-for-the-retained-opaque-pair
[Signed native]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/hydra-h16-signed-bearer-local.md
[RP]: ../../../reports/hydra/purpose-rp-local.md#executed-checks
[RC1 entry]: ../../../reports/hydra/h16-entry.md
[H18]: ../h18-hosted-runtime/evidence-matrix.md#scored-workload
[I01]: instrumentation-tasks.md#i01
[I02]: i02-bytes-copies-buffering.md
[I03]: i03-reactor-setup-cpu.md
[I04]: i04-sqlite-transactions.md
[I05]: instrumentation-tasks.md#i05
[I06]: instrumentation-tasks.md#i06
[I07]: i07-quarantine-cleanup.md
[I08]: i08-hosted-refresh.md
[I09]: i09-signed-issuance.md
[I10]: i10-serving-pair-resources.md
[I11]: i11-paired-placement.md
[I12]: i12-requalification-retirement.md
