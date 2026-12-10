# Issuer experiment evidence sheet

**New run.** See the [historical evidence and open probes](issuer-evidence.md) before choosing the candidate. Copy for each baseline, diagnostic variant or matched trial. All results start **Planned**. Enter a value with units and a receipt reference, or a reason for **Unavailable** or **Not applicable**. Use zero only for a measured zero. Publish aggregate, redacted results and keep restricted readbacks in protected evidence. [Runbook](issuer-runbook.md) · [Issuer task sequence](index.md#task-proto-attribution)

## Run identity

| Field | Baseline | Variant, when compared |
| --- | --- | --- |
| Run ID, stage, UTC interval, operator, reviewer, environment, source and manifest, serving versions before/after, traffic allocation | — | — |
| Issuer/client aliases, effective bindings/namespace references, schema/compatibility date, toolchain, host plan, fixture/driver/collector pins | — | — |
| Change under test, primary operation/metric, expected improvement, predeclared controls, case oracle and incident/stop contact | — | — |
| Clock and CPU source, symbols, sampling interval, outcome coverage, total-memory instrument, known instrumentation overhead | — | — |
| Window pair and order, hot/distributed, cleanup on/off, cold evidence, route, fixed mix, concurrency, offered rate, warm-up scope | — | — |

## Observation ledger

Record one row per scheduled attempt. Expand separately for each operation, arm, window and fault case. Reference successful protocol validation and sanitized readback after the timed request. Keep unexpected failures and missing observations in the denominator.

| Case / attempt / arm / window | Operation and cohort | Start UTC / elapsed client ms | Caller status and protocol verdict | Issuer/authority version and protected receipt ref | Owner outcome / release / follow-up |
| --- | --- | --- | --- | --- | --- |
| — | Fresh code, ordinary | — | — | — | — |
| — | Current refresh, ordinary | — | — | — | — |
| — | Canonical GET UserInfo, signed case | — | — | — | — |
| — | Denial, reuse race, interrupted authority or lost reply, label grant type and ordering | — | — | — | — |

<a id="i02-byte-ledger"></a>
### I02 bytes, copies and peak buffering

Use the I01 case, parent, arm, serving manifest and protected owner reference on every row. Expand the event ledger per reached boundary, direction and child call. Pair sender and receiver by crossing ID. Keep fixture-envelope bytes in their own rows. [Boundary map](i02-bytes-copies-buffering.md#boundary-map-on-the-retained-pair) · [Accounting rules](i02-bytes-copies-buffering.md#sig-i02-accounting)

| I01 case / receipt / join quality | Role, phase, child call and crossing | Representation, direction, producer / consumer bytes | Copy, clone, encode, decode, clear or view · count and observed bytes | Buffer reference, capacity, acquire / last use / release sequence | Coverage, opaque work or skip witness |
| --- | --- | --- | --- | --- | --- |
| — | — | — | — | — | — |

Fill both operations for each ordinary and larger allowed fixture. Add separate rows for early rejection, withholding and lost delivery. Report the confirmed copy total as a lower bound when internals are opaque. A missing caller body observation needs an explicit delivery status.

| Case / fixture size / I01 outcome | Ingress body and header bytes / admitted bytes | Wasm in/out, SQL/control in/out bytes | Generated / released / received body bytes | Confirmed copy events / bytes and unknowns | Peak tracked capacity and used bytes by role / phase / coverage |
| --- | --- | --- | --- | --- | --- |
| C1 · code | — | — | — | — | — |
| R1 · first refresh of C1 | — | — | — | — | — |

Attach the observer-off/on comparison, Edge admission CPU source and binding/DO wall intervals. Record missing observations, reviewer, closeout receipt and expiry. [I02 exit criteria](i02-bytes-copies-buffering.md#gate-i02-coverage)

<a id="i03-setup-ledger"></a>
### I03 preflight and mint setup

Record observed counts for each I01 case, manifest and invocation. Attach the private event sequence with entries, completions and failures. For healthy rows the prediction per phase is one constructed and initialized instance, one returned registry, and one completed derivation per purpose. Add separate rows for early exits, reuse and incomplete delivery. Cite the branch for each skipped step. [I03 count checks](i03-reactor-setup-cpu.md#sig-i03-counts)

| I01 case / phase | Invocation and receipt refs / owner verdict | Reactor constructed / initialized | Registry returned | System / cookie derivations | Count verdict / gap |
| --- | --- | --- | --- | --- | --- |
| C1 code · T02 | — | — | — | — | — |
| C1 code · T05 | — | — | — | — | — |
| R1 first refresh · T02 | — | — | — | — | — |
| R1 first refresh · T05 | — | — | — | — | — |

Expand the CPU ledger by phase and cost bucket for each operation and cohort. Attach collector mode, calibration, symbol/digest match, sample weights, coverage of native crypto and independent total or its gap. Include unknown CPU in the reconciliation. [CPU attribution and denominators](i03-reactor-setup-cpu.md#attribute-cpu-to-preflight-and-mint)

| Operation / phase / bucket / cohort | Scheduled / reached / completed | Exclusive CPU ms or sample share / source | Samples, mapped fraction and residual | Wall ms / overlap | Normalized cost, denominator and limits |
| --- | --- | --- | --- | --- | --- |
| — | — | — | — | — | — |

<a id="i04-sqlite-ledger"></a>
### I04 SQLite statements, occupancy and settlement

Expand one row per physical execution under its logical SQL/control call or direct owner site. Keep request/result bytes on the parent once. Mark skipped, partially consumed and failed executions explicitly. Use protected references and bounded statement families. [I04 call and row accounting](i04-sqlite-transactions.md#sig-i04-statements)

| I01 case / phase / invocation | Call ID, kind and request/result bytes | Transaction / statement ordinal, family and table | Rows drained / returned to Go | Cursor rows read / written and logical affected | Statement outcome, coverage and eventual transaction verdict |
| --- | --- | --- | --- | --- | --- |
| — | — | — | — | — | — |

Record each outer transaction’s callback wall ms and API wall ms, its return/throw and any nested calls. Summarize direct and bridged executions, commits, rollbacks and occupied ms by phase and operation. Attach independent before/after owner readbacks taken outside the measured intervals. [I04 occupancy](i04-sqlite-transactions.md#sig-i04-occupancy) · [I01 commit and rollback checks](i04-sqlite-transactions.md#gate-i04-settlement)

| Case / phase / transaction ref | Owner site, parent and nested callbacks | Direct / bridged executions | Callback / API wall ms and resolution | Return or throw / durable effect / readback ref |
| --- | --- | --- | --- | --- |
| — | — | — | — | — |

| I01 case / protected dispatch | T05 transaction / effect and T08 decision | Code/PKCE or predecessor/successor readbacks | Exact link and attempt or proven absence / join quality | Caller verdict, neighbor and open evidence |
| --- | --- | --- | --- | --- |
| C1 · code commit | — | — | — | — |
| R1 · first refresh commit | — | — | — | — |
| Code · forced link-insert rollback | — | — | — | — |
| Refresh · forced link-insert rollback | — | — | — | — |

<a id="i05-phase-ledger"></a>
### I05 Session check coverage

Use a request reference and an owner-local sequence for each scheduled B05 phase. Attach both ends of each reached hop or the dispatching owner’s skip reason. Record the observation and flush cutoffs. Keep the healthy C1/R1 denominator at four phase traces and two exact release receipts. A signed GET has one U04 phase under its own request reference. [I05 coverage rules](i05-session-checks.md#gate-i05-coverage)

| Request / phase | Issuer-observed B05 status, winner and wait ms | Verifier decision and winner | Registry / Nextgen / Wasm outcome or skip | Late settlement, cutoff or gap | Protected phase and I01 receipt refs / join quality and trace verdict |
| --- | --- | --- | --- | --- | --- |
| C1 code / T04 initial | — | — | — | — | — |
| C1 code / T07 final | — | — | — | — | — |
| R1 refresh / T04 initial | — | — | — | — | — |
| R1 refresh / T07 final | — | — | — | — | — |
| Canonical GET UserInfo / U04 | — | — | — | — | — |

Link each final B05 witness to the separate T08 or U05 decision in the signed enrollment ledger. If a required Issuer read fails after an active B05, retain both the active Session result and the unavailable Issuer verdict. [Signed enrollment ledger](#signed-enrollment-ledger) · [I05 operation mapping](i05-session-checks.md#signed-h16-handoff-from-session-to-issuer)

<a id="i06-settlement-ledger"></a>
### I06 mint settlement and delivery

Use the same run, arm, case ID and candidate as I01 and I05. Expand each fault into separate rows for the applicable grant kinds and orderings. For signed tokens, link the preflight comparison and the original committed attempt to T08. Record the grant-bound versus current enrollment verdict inside the same final decision as admission, receipt, active row and fences. Record the owner’s decision sequence and the caller’s full-body or loss witness independently. An incomplete body leaves credential presence unknown. For a signed GET use the read-only U05 row below. [I06 settlement rules](i06-mint-delivery.md#signed-enrollment-decisions) · [Signed enrollment ledger](#signed-enrollment-ledger)

| Case / operation | I01 caller, dispatch and owner refs / I05 initial and final refs | Mint transaction / kind / link and digest verdict | Final T08 decision, sequence/ref, enrollment and fences, release count and terminal state | Handoff and caller delivery sequence/ref, HTTP, headers, complete body or loss, protocol verdict | Commit-to-decision ms / digest CPU coverage / pending work and neighbor |
| --- | --- | --- | --- | --- | --- |
| C1 · code | — | — | — | — | — |
| R1 · first refresh | — | — | — | — | — |
| Denial · record phase and reason | — | — | — | — | — |
| Mint result lost before release | — | — | — | — | — |
| Reply lost after release · record loss point | — | — | — | — | — |

<a id="i07-cleanup-ledger"></a>
### I07 quarantine, alarm and foreground impact

Use the I06 run, arm and case IDs. Fill one cause-to-episode row per edge, including cases with no job or no new attempt. Use protected references for owner records. Declare clock source, observation and flush cutoffs, cutoff/barrier evidence, pinned fixture and trace coverage in the run identity. [I07 implementation spec and exit criteria](i07-quarantine-cleanup.md#gate-i07-coverage)

| I01 dispatch / I05 phases / I06 attempt and kind | Scoped job / episode ref | Cause and role (creator, coalesced, reopen, historical, external or none) | Intent commit time or bounds / job before and after | Terminal attempt, release, delivery and neighbor / join quality |
| --- | --- | --- | --- | --- |
| — | — | — | — | — |

Record each schedule request and each observed invocation, including constructor recovery and empty wakes. Reference the same invocation from all its grant transactions. Use a separate row for an unobserved or ambiguous wake.

| Boot / invocation / prior wake | Schedule source, result and effective due | Start / end / return or throw / retry flag and count | Recovery processed / selected / blocked / committed / remaining | Oldest eligible and pending age / CPU and wall / next wake |
| --- | --- | --- | --- | --- |
| — | — | — | — | — |

| Episode / boot / invocation / selection order | Grant transaction verdict / five table counts before → after / attempted and committed writes | Marker transition / retry or duplicate / readback ref | First intent → final done ms or bounds / verification time | Cohort outstanding, oldest age and cutoff / neighbor verdict |
| --- | --- | --- | --- | --- |
| — | — | — | — | — |

For a restart attach the before/after job sets, slot and cutoff/barrier snapshots, stop and activation times, first resumed progress and terminal verification. Summarize cohort drain ms, completed jobs/s, retry counts with denominators, blocked/reopened jobs, and CPU through the last wake once per arm.

| Paired window / arm / hot or distributed / target count / actual overlap | Healthy operation | Offered / dispatched / validated / failures by class / missing | p50 / p95 / p99 ms and counts / completions per second | Foreground CPU per success / shared background CPU ref / paired difference and 95% interval |
| --- | --- | --- | --- | --- |
| — | Fresh code | — | — | — |
| — | Ordinary first refresh | — | — | — |

<a id="i08-hosted-ledger"></a>
### I08 hosted H13 control

Fill one sheet for the control-only window. Reuse the I01 dispatch, both I05 phase rows and I06 settlement row for **one** ordinary refresh. Record the setup code exchange separately. Enter a redacted verdict and authenticated evidence fingerprint for each row. Use “unsubmitted,” “unobserved by cutoff” or “unresolved” where applicable. [I08 entry, join and closeout](i08-hosted-refresh.md)

| Record | Required observation | Verdict / evidence ref / gap owner |
| --- | --- | --- |
| Window and go | Approval, operator/reviewer, UTC bounds and dispatch cutoff, allowed setup/refresh counts, control packet and preflight fingerprints, existing client/callback and eligible grant baseline | — |
| Capture readiness | Per-owner authenticated source and version filters, sampling, retention, lag/flush cutoff, join capability, armed-capture fingerprint and independent go | — |
| R1 caller and ingress | Dispatch marker and ordinal, submitted count, app → private Issuer → DO request mapping, complete HTTPS response, status and opaque-profile verdict | — |
| Initial / final Session phases | Two distinct I05 phase refs on that request, owner/generation match, authoritative and Issuer-observed answer for each, order relative to commit/release | — |
| Issuer receipt | I06 original refresh attempt, delta from setup baseline, predecessor/successor verdict, returned-access match and exact durable decision before teardown | — |
| Closeout on either outcome | Issuer fence/cleanup/zero live rows and pending attempts, separate Nextgen inactive/absent receipt, neighbor, retained client and registration delta | — |
| Disposition | Postflight identity, audit interval, capture and access closeout, evidence custodian/expiry, independent I08 pass/hold and remaining H13 gaps | — |

<a id="i09-signed-ledger"></a>
### I09 native signed issuance on RC1

Use one manifest, run, RP cell, case and key-state cohort per cost sheet. Attach the I01 request/attempt, I05 phase pair and I06 settlement refs. Record whether the observer used exact or diagnostic bytes. For each bucket give the sample count, unit and CPU source; mark a fused or unsymbolized boundary explicitly. [I09 cost contract](i09-signed-issuance.md#sig-i09-signing-cost)

| Operation / purpose | Key lookup and load (calls, reads, CPU ms) | Claim preparation / ID at_hash (CPU ms) | JWS input/output lengths and encoding CPU ms | RS256 entries / completions / failures and exclusive CPU ms | Coverage, cache state and evidence ref |
| --- | --- | --- | --- | --- | --- |
| C1 / access | — | — | — | — | — |
| C1 / ID | — | — | — | — | — |
| R1 / access | — | — | — | — | — |
| R1 / ID | — | — | — | — | — |

For C1 and R1 separately, record attempted, signed, committed, released, delivered and RP-accepted counts. Reconcile both purpose rows with shared and unattributed CPU, I02–I04 setup/SQL/bridge measurements and total Issuer CPU. Report B05 wait and RP verification separately. Give per-call and per-accepted-exchange costs with denominators.

| Issuer / RP | Discovery, callback, S256 and trust refs | C1 wire / access / ID / released receipt | R1 wire / access / ID / released receipt | UserInfo twice / revoke / subsequent denial | Verdict, gap owner and cleanup ref |
| --- | --- | --- | --- | --- | --- |
| I / JS | — | — | — | — | — |
| I / Go | — | — | — | — | — |
| J / JS | — | — | — | — | — |
| J / Go | — | — | — | — | — |

<a id="signed-enrollment-ledger"></a>
#### Signed enrollment decision and delivery

Copy one row per operation and ENROLL-01–07 variant. Use the same opaque case reference across the driver, I05 phase trace and Issuer readback. For a policy change, enter the clear and same-URI re-enrollment commit references in the order witnessed against the final decision. Use acknowledged barriers and owner-local sequences. Record only bounded comparison outcomes. Raw generations, credentials, subjects and grant-linked digests stay out of the sheet. [Runbook schedules](issuer-runbook.md#signed-enrollment-checks) · [I06 wire outcomes](i06-mint-delivery.md#signed-enrollment-decisions)

| Case / operation | Token preflight, mutation count and original receipt, or GET’s existing released receipt | I05 B05 phase refs and results | Policy commit order / barrier refs | Final Issuer enrollment comparison, decision and witness | Release or GET write count / owner ref | Delivered status, headers, body or loss / caller ref | Follow-up and case verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Code exchange | — | — | — | — | — | — | — |
| Refresh | — | — | — | — | — | — | — |
| Canonical GET UserInfo | — | — | — | — | — | — | — |

For code and refresh, identify T04 and T07 separately. Record the elapsed final B05 wait separately from the subsequent T08 transaction or U05 read. At T08 enter the original token attempt’s settlement and release count. For U05 enter the read-only verdict after U04, including enrollment, admission, audience, key, expiry, released receipt, active row and fences before the `openid` check. Verify the GET’s authorization-write count and absence of a new mint or rotation by readback. Record the delivered body shape without copying the subject. Preserve a branch witness for a skipped check.

Attach the [17 RC1 and seven enrollment case dispositions](../h16-local-qualification/evidence-matrix.md), per-variant wire/owner receipts, immutable pair and package measurements, regressions, reviewer and trust retirement. Record the H16 conformance verdict separately from the I09 signing-cost verdict. [I09 exit criteria](i09-signed-issuance.md#gate-i09-h16)

<a id="i10-resource-ledger"></a>
### I10 serving-pair resource coverage

Fill one sheet per scored or diagnostic window. Attach the manifest, app/Issuer preflight and postflight identities, intervening traffic history, effective graph, upload bytes and collector fingerprint. Use the H18 case IDs for the scored series. Record source, eligible/observed count, unit, resolution, sampling, truncation and flush cutoff for each measurement. [I10 signal contract](i10-serving-pair-resources.md#sig-i10-measures)

| Script/version and actual role or entrypoint | Invocation count / CPU ms and distribution | Provider wall ms / caller case and elapsed ms | Reactor/module / linear bytes / sample points | Isolate-scoped total bytes / high-water or sampled maximum / capture limits | Outcome source / counts by status / completeness |
| --- | --- | --- | --- | --- | --- |
| App · expand ingress, verifier, Registry and Nextgen DO rows as observed | — | — | — | — | — |
| Issuer · expand private entrypoint, Issuer DO and alarm rows as observed | — | — | — | — | — |

| Case or incident ref / role / version / invocation | Caller result / provider result / owner settlement | Isolate cold, warm or unknown / DO activation / reactor init | Confirmed memory reset, other known cause or unresolved / witness | Affected H18 row / verdict, reviewer and follow-up |
| --- | --- | --- | --- | --- |
| First discovery | — | — | — | — |
| Refresh · repeat per ordinal and affected invocation | — | — | — | — |
| Cancellation, restart or reset · repeat per incident | — | — | — | — |

Attach the [97-row H18 ledger](../h18-hosted-runtime/evidence-matrix.md#scored-workload) and the independent per-version outcome totals. Record a missing whole-isolate peak with its risk, guardrail, reviewer disposition and recheck. Give reset coverage its own verdict. [I10 scoring rules](i10-serving-pair-resources.md#gate-i10-scoring)

## Cost attribution

Fill **each column independently** for one arm and cohort. In each cell record value, unit, sample count/coverage and receipt reference. Repeat for warm, confirmed cold and fault series as applicable. Use exclusive CPU or mark inclusive timing. Store stage-specific counters separately when two steps use the same function.

| Flow step | What to capture, unit and source | Code exchange | Refresh |
| --- | --- | --- | --- |
| T01 · Admission and forward | Caller and ingress wall ms, binding wall ms, JS CPU ms, validated body/header bytes and copies. Driver, invocation, boundary counters. | — | — |
| T02 · Preflight | Reactor init, registry construction, purpose derivation counts and CPU ms, input/output copied bytes, client-auth/credential-lookup CPU and SQL counts. Host counters, symbolized profile and SQL observer. | — | — |
| T03 · Match grant | Owner lookup statements/rows, scope/epoch comparison CPU and match verdict. On signed code and refresh record the preflight enrollment comparison. Owner trace and safe readback. | — | — |
| T04 · Initial Session check | Call count, B05 round-trip wall ms, Registry and Nextgen owner CPU/wall ms and bounded authority status. Correlated caller/owner observations. | — | — |
| T05 · Reserve and mutate | Second setup and registry counts, crypto CPU by purpose, SQL/control crossing counts and bytes each direction, actual SQL statements/rows, transaction count and occupancy ms. Owner counters, profiles and receipt. | — | — |
| T06 · Receipt and response digest | Receipt read, buffered bytes, copy count, parse/digest CPU ms and match verdict. Owner trace. | — | — |
| T07 · Final Session check | Second B05 count, status, round-trip wall ms and owner CPU/wall ms. Record separately from T04. | — | — |
| T08 · Local release decision | Record the signed enrollment and fence/receipt checks, conditional write count, transaction ms, commit-to-decision ms and owner decision. Attribute final B05 wait to T07. | — | — |
| T09 · Return | Response copy bytes, elapsed client ms, HTTP/protocol outcome and completed count. Caller and ingress. | — | — |
| T10 · Quarantine | Original mutation/receipt disposition, extra invocation and write counts, alarm lag ms and CPU through drain. Owner readback and alarm trace. | — | — |
| T11 · Deny or withhold | Denial class, dependency failures, cancellations, timeouts and unexpected releases. Join caller outcome to the owner's eventual settlement. | — | — |
| Unattributed or sampled only | CPU/wall ms, missing collector, unknown symbol share, sampling limitations and blocked claim. | — | — |

Source-level prediction for each healthy Prototype request is 2 reactor initializations, 2 registry constructions, 4 scoped secret derivations and 2 B05-equivalent calls. Enter measurements only in the table. Record actual values or coverage gaps for every candidate. [Step references and source functions](../../../reports/hydra/wasm-candidate-matrix.md#issuer-token-exchange-cost-map)

## Comparison and correctness

<a id="i11-placement-ledger"></a>
### I11 paired placement trial

Record native A and variant B manifests, the one changed function/boundary, primary operation/metric, target workloads, guardrail cohorts, fixed schedule, inclusion rules, scorer revision and bootstrap seed before dispatch. Keep one paired window record per operation and workload. Include a reference to each arm’s I01/I05/I06/I09 receipts and I07/I10 resource and drain evidence. [I11 measurement and decision spec](i11-paired-placement.md)

| Pair / cohort / order / operation | A and B serving identity / fixture and schedule match | Scheduled / attempted / validated / unexpected failures / resets, by arm | A and B CPU through drain / caller times / elapsed s / isolate peaks | Metric and units / A / B / signed pair effect | Match, missing data or exclusion reason / receipt |
| --- | --- | --- | --- | --- | --- |
| — / — / — / code | — | — | — | — | — |
| — / — / — / refresh | — | — | — | — | — |

Expand each pair into one row per applicable metric, preserving its A and B values, units, denominator and signed pair effect. Summarize each cohort below. Include the p99 attempt minimum and underlying valid sample counts, order sensitivity, paired 95% interval, primary or guardrail limit, and evidence reference. Keep cold and fault series identifiable. [Estimator](i11-paired-placement.md#sig-i11-estimator) · [Decision rules](i11-paired-placement.md#gate-i11-decision)

| Operation / cohort / metric / units | Paired windows / attempts / successes in each arm | Baseline | Variant | Change / paired 95% interval | Threshold / verdict / receipt |
| --- | --- | --- | --- | --- | --- |
| — | — | — | — | — | — |

Score total CPU ms/success, warm client p50/p95/p99 ms, confirmed cold p95 ms, completions/s, unexpected errors and confirmed resets. Include total peak bytes per affected isolate, Wasm linear bytes and sampled allocation bytes as distinct quantities. Include branch, issuer distribution, achieved overlap and backlog drain time. For a memory-driven split, account for the added isolate's full footprint. With baseline only, fill the baseline column and report attribution coverage. [Thresholds and guardrails](../../../reports/hydra/wasm-candidate-matrix.md#placement-decision)

#### I11 paired enrollment results

Schedule ENROLL-04 on matched, independent fixtures with intact transport. Allocate a distinct case reference before dispatch for each row. Keep this fault cohort separate from the warm placement estimates. Each result links its own signed enrollment ledger row, I05 witness and I06 owner and wire evidence. [I11 paired decision orders](i11-paired-placement.md#paired-enrollment-decision-orders) · [Signed enrollment ledger](#signed-enrollment-ledger)

| Arm | Operation | Scheduled order | Case ref / B05 and policy-order witnesses | Actual final Issuer decision / release or write count / owner ref | Actual caller delivery / wire ref | Follow-up / verdict or gap |
| --- | --- | --- | --- | --- | --- | --- |
| A · Native | Code exchange | Clear first | — | — | — | — |
| A · Native | Code exchange | Decision first | — | — | — | — |
| A · Native | Refresh | Clear first | — | — | — | — |
| A · Native | Refresh | Decision first | — | — | — | — |
| A · Native | Canonical GET UserInfo | Clear first | — | — | — | — |
| A · Native | Canonical GET UserInfo | Decision first | — | — | — | — |
| B · Variant | Code exchange | Clear first | — | — | — | — |
| B · Variant | Code exchange | Decision first | — | — | — | — |
| B · Variant | Refresh | Clear first | — | — | — | — |
| B · Variant | Refresh | Decision first | — | — | — | — |
| B · Variant | Canonical GET UserInfo | Clear first | — | — | — | — |
| B · Variant | Canonical GET UserInfo | Decision first | — | — | — | — |

**Clear first.** Pause after the final active B05, commit clear and same-URI re-enrollment, then resume the Issuer decision. For code and refresh expect one committed consumption or rotation, zero releases and HTTP 400 with only `{"error":"invalid_grant"}`. For GET expect U05 denial, zero authorization writes and empty 401 with `WWW-Authenticate: Bearer error="invalid_token"`.

**Decision first.** Witness T08 release or U05 allow, hold delivery, commit clear and re-enrollment, then deliver the authorized 200. Code and refresh each have one original mutation and release. GET returns only `sub` and has zero authorization writes. Use independent, otherwise eligible old-generation credentials to verify subsequent denials. Check `Cache-Control: no-store` for all three routes and `Pragma: no-cache` for token responses.

Record the protected references for fresh consent in the same session, the eligible client and issuer neighbors, and the independently revoked grant. Record final-read outage (ENROLL-07) and reply loss as separate controls. All 12 rows need independently witnessed order, decision and delivery for parity to pass. A missing row or unproven order leaves parity inconclusive. A confirmed clear-first credential release or subject disclosure vetoes adoption. [I11 decision rules](i11-paired-placement.md#gate-i11-decision)

### Contract and settlement controls

| Case | Expected caller and owner result on signed RC1 | Actual caller / readback / neighbor / verdict / receipt |
| --- | --- | --- |
| Healthy code and ordinary refresh | Fresh code consumed once. Verified rotation produces one successor. Only released credentials reach the caller. | — |
| Invalid client, proof or consumed credential | Failed Basic authentication returns 401 invalid_client before credential lookup. Bad verifier and replay return 400 invalid_grant. Verify the required headers, absence of credentials and only the permitted scoped effects. | — |
| Raced refresh, close first / release first | Record each schedule. One settled mutation, zero / one authorized releases respectively. Neighbor remains usable. | — |
| Authority lost before mutation / after commit | 503 temporarily_unavailable with no credentials. Confirm no new mint before initial admission, or original post-commit denial/quarantine and eventual settlement. | — |
| Required final Issuer read unavailable after active B05 | Token routes return 503 with only `{"error":"temporarily_unavailable"}`. GET UserInfo returns empty 503. Verify no challenge or credentials, reconcile the original token attempt and confirm definitive old-generation denials after recovery. | — |
| Close at final check / reply loss after release | Confirm ordering. A close before release blocks it. Reply loss after release leaves the original durable release. Reconcile without repeating a mint. | — |
| Restart / drain | Same target disposition and eligible neighbor after restart. Original job/cursor settles once. | — |

<a id="i12-change-ledger"></a>
### I12 change and retirement ledger

Reference the accepted H17 and H18 decisions, serving-pair join and I11 arm/disposition. Enter the candidate manifest, pre/post serving readbacks, UTC window and authority for each leg. Copy one row per case and operation. Record actual receipt references or the missing evidence and next check. [I12 implementation spec](i12-requalification-retirement.md)

| Gate / case / operation | Changed dependencies, original receipt and relevant input comparison | Candidate receipt, measured result and target/sibling/neighbor readback | Reuse, rerun or hold · reviewer, scope and I11 impact |
| --- | --- | --- | --- |
| H19 signer / trust | — | — | — |
| H20 independent recovery | — | — | — |
| H21 forward | — | — | — |
| H21 reverse after candidate write | — | — | — |

Record the Stage receipt in the Stage packet. If an intermediate production cohort is proposed, join its three production records on the exact gate and cohort. Keep separate rows for each action, including later reopening. [Qualification and approval evidence](i12-requalification-retirement.md#edge-rehearsal-and-cohort-qualification)

| Record | Cohort, environment and gate or rehearsal reference | Required receipt | Signer or decision and protected reference |
| --- | --- | --- | --- |
| Stage only · EG01–EG03 | — | Both binding sets, SDK digests, Session/Issuer writers and namespaces before/after, switch and reversal controls | Edge, Session and Issuer attestations · — |
| Production gate · EG04–EG05 | — | Exact approved scope, operators, bounds, stops, fallback and rollback | Joint Hydra release reviewer and application-owner approval before qualification · — |
| Production review · EG06–EG09 | — | Exact pair, H19/H20, writer continuity or held H21 proof, deferred work, per-Worker operations and on-call receipt | Hydra release reviewer pass or hold · — |
| Movement · EG10–EG12 | — | Passing review, action and serving readback | Application-owner authorization · — |
| Later reopening · EG10–EG12 | — | Applicable gate and review, reopening action and serving readback | New application-owner authorization · — |

Repeat per temporary resource at every closeout. Record who verified the result and when. For retained dependencies, enter the last required read/retry or retention horizon, removal owner and next readback date.

| Resource / scope / owner | Prior setting or privilege and cutoff | Drain, removal or revocation readback · denied use / surviving control | Retired, retained or open · receipt, verifier, UTC and expiry |
| --- | --- | --- | --- |
| Synthetic operations and async work | — | — | — |
| Hooks, profilers, fault controls and sampling | — | — | — |
| Diagnostic access, drill trust and disposable data | — | — | — |
| Departing-version R2 delivery and final-version telemetry | — | — | — |
| Readers, keys, checkpoints and retained evidence | — | — | — |

## Review and retirement

| Required conclusion | Verdict and evidence reference |
| --- | --- |
| What dominates code and refresh, attributable share, unmeasured share, and whether a single candidate could reach the primary target | — |
| Baseline only · record next diagnostic or retain placement. Paired trial · record **adopt**, **retain baseline** or **inconclusive**, reviewer, guardrail failures and follow-up owner | — |
| ENROLL-04 parity · witnessed results A —/6 and B —/6, missing cases or order witnesses, unauthorized releases or disclosures, reviewer and disposition | — |
| Pre/post version match, redaction, grant/session reconciliation, outstanding alarm/Queue or unknown owner state, removed diagnostic access/hooks and retained evidence expiry | — |
| Release impact · record H16 parity status, same-pair H17/H18 receipts when applicable and open release gates | — |
