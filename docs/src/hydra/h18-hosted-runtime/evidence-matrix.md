# H18 hosted runtime evidence matrix

**Blank Stage score sheet.** Every H18 verdict starts **Planned**. Copy the sheet into the runtime report for the selected signed release. The compact PostgreSQL measurements appear only in the historical column. Keep each attempt, including failed attempts, linked to its actual window and deployment. [Runbook](index.md) · [Approved #135 workload and comparison run](https://github.com/aRustyDev/MaPi/issues/135)

For each row record the named operator and reviewer, UTC start/end, issuer alias, phase, collector/config revision, signed manifest, serving versions, expected and observed value with units, coverage/denominator, verdict, receipt reference/digest, and cleanup or follow-up owner. Use Passed, Failed, Blocked or Inconclusive for execution. For a permitted exception retain the underlying result, reason, risk, approving owner, date and recheck. Keep exact provider identities, issuer/client details and raw restricted evidence in protected custody.

## Entry and evidence coverage

| ID | Owner | Receipt needed to proceed | Verdict / reference |
| --- | --- | --- | --- |
| <a id="gate-h18-entry"></a>H18-ENTRY | Release reviewer | H14 Prototype disposition, H16 accepted signed manifest with 17 RC1 and 7 ENROLL results, deployment/migration and single-writer records for the selected Stage pair. | Planned / — |
| <a id="gate-h18-window"></a>H18-WINDOW | Stage and workload owners | Approved cohort, windows/cutoffs, allowed load and faults, generator and fixture pins, accountable operators, cleanup rights and independently read preflight identity. Candidate stable. Reserve the #135 window for H18 traffic and allocate separate windows for H17 and any I11 trials. | Planned / — |
| <a id="gate-h18-coverage"></a>H18-COVERAGE | Operations / evidence owner | Timestamped, version-filtered sources for both Workers, caller, DO and authority. Record sample rate, time resolution, query bounds, maximum rows, lag and how complete provider outcome counts will be verified. | Planned / — |

## I11 placement evidence

Complete this reference table when I11 informs placement. Use the separate I11 run and window IDs, native A and variant B manifests, and the protected ENROLL-04 ledger. Each arm has six results. For each result link its case reference, final B05 witness and policy-commit order to both the Issuer readback and the independent caller observation. Record T08’s decision and release count on code or refresh, or U05’s verdict and authorization-write count on GET. For the caller record actual status, headers and body verdict under its wire reference. [12-row I11 template](../wasm-experiments/issuer-evidence-template.md#i11-paired-enrollment-results) · [Expected outcomes by order](../wasm-experiments/i11-paired-placement.md#paired-enrollment-decision-orders)

| Operation | Policy order | Native A · final Issuer decision / owner ref | Native A · caller delivery / wire ref | Variant B · final Issuer decision / owner ref | Variant B · caller delivery / wire ref |
| --- | --- | --- | --- | --- | --- |
| Code exchange | Clear first | — | — | — | — |
| Code exchange | Decision first | — | — | — | — |
| Refresh | Clear first | — | — | — | — |
| Refresh | Decision first | — | — | — | — |
| Canonical GET UserInfo | Clear first | — | — | — | — |
| Canonical GET UserInfo | Decision first | — | — | — | — |

**Placement disposition** · Native A —/6, variant B —/6, reviewer and I11 verdict/reference —. For adoption, verify all 12 passes and the remaining I11 guardrails. Record missing cases or unproven order as inconclusive. A confirmed clear-first release or subject disclosure vetoes adoption. If the trial is deferred, identify the native pair selected for H18. Exclude these fault trials from I11 warm performance estimates and H18 release counts. [I11 and H18 scoring rules](index.md#i11-placement-and-h18-release-scoring)

## Scored workload

Attach the 97-row H18 observation ledger for the selected pair and #135 window. Its 12 sequential refresh IDs each represent one healthy rotation and its caller observation. Keep I11 fault traffic outside this ledger and its latency calculations. Expand each case prefix below into one-based IDs (for example, `mixed-4/20`). Record HTTP/protocol success, HTTP error, transport error, cancellation or missing result for every scheduled ID. Record provider-canceled invocations separately from the caller outcome. For each mixed phase retain batch spans, achieved overlap, elapsed time and successful requests/second. A clipped result set, a missing case or a duplicate ID cannot support a complete score. [Workload procedure and estimator](index.md#run-the-135-workload)

| H18 observation ID / attempt | Issuer / route / batch | Start / end / elapsed ms | Versioned owner ref · for refresh include original rotation, B05, final T08 verdict and release count | Actual caller delivery · HTTP or transport outcome, body and protocol verdict / wire ref |
| --- | --- | --- | --- | --- |
| _one scheduled call_ | _alias, route family, batch ordinal_ | _UTC for correlation, monotonic caller duration_ | _owner receipt for this version and case, with token settlement marked N/A for discovery and JWKS_ | _status or loss, assertion and versioned caller receipt_ |

| ID and schedule prefix | Signed SQLite pair, sample and acceptance | Historical compact pair | H18 observed / verdict / receipt |
| --- | --- | --- | --- |
| <a id="gate-h18-first"></a>H18-FIRST · `first-discovery` | 1 valid discovery, ≤5,000 ms. Record initial state and evidence for any cold-start claim. | 3.30 s | — / Planned / — |
| <a id="gate-h18-discovery"></a>H18-DISCOVERY · `sequential-discovery` | 12/12 valid discovery, p95 ≤2,000 ms. | 0.87 s p95 | — / Planned / — |
| <a id="gate-h18-jwks"></a>H18-JWKS · `sequential-jwks` | 12/12 valid JWKS. Record distribution and count. | 12 succeeded | — / Planned / — |
| <a id="gate-h18-refresh"></a>H18-REFRESH · `sequential-refresh` | 12/12 validated rotations on the current chain, p95 ≤3,000 ms. For each ID require an original rotation and released T08 decision plus a complete, independently validated caller response. Preserve a lost reply and its durable settlement as distinct outcomes. | 1.07 s p95 | — / Planned / — |
| <a id="gate-h18-mixed-1"></a>H18-MIXED-1 · `mixed-1` | 20/20, 10 discovery + 10 JWKS, 20 batches of width 1. | 20 succeeded | — / Planned / — |
| <a id="gate-h18-mixed-2"></a>H18-MIXED-2 · `mixed-2` | 20/20, 10 discovery + 10 JWKS, 10 batches of width 2. | 20 succeeded | — / Planned / — |
| <a id="gate-h18-mixed-4"></a>H18-MIXED-4 · `mixed-4` | 20/20, 10 discovery + 10 JWKS, 5 batches of width 4. | 20 succeeded | — / Planned / — |
| <a id="gate-h18-resets"></a>H18-RESETS | Zero confirmed memory resets throughout the scored window. Record per-role provider outcome counts and caller correlation. Missing reset coverage leaves this gate open. | 0 exceededMemory in version-filtered engine outcomes, 300 successful and 10 canceled invocations | — / Planned / — |
| <a id="gate-h18-upload-app"></a>H18-UPLOAD-APP | App ingress, complete uncompressed upload strictly <55 MiB. Record bytes, included module/asset treatment and release digest. | Prior compact release passed its budget | — / Planned / — |
| <a id="gate-h18-upload-issuer"></a>H18-UPLOAD-ISSUER | Private issuer, complete uncompressed upload strictly <55 MiB. Match selected modules, measured bytes and signed manifest. | Prior compact release passed its budget | — / Planned / — |

Workload owner signs the client samples and achieved overlap. Release owner signs each upload receipt. Operations signs reset coverage. Record nearest-rank p95 from a complete successful series. The twelfth value controls each 12-request p95. Preserve count, minimum, median and maximum alongside the scored value.

## Operating measurements

| ID | Owner | Measured evidence and acceptance | Verdict / receipt |
| --- | --- | --- | --- |
| <a id="gate-h18-runtime"></a>H18-RUNTIME | Runtime operator | Separate first observation, provider-confirmed cold startup/initialization and warm requests. Record wall and active CPU by role/version, client latency distributions, offered/completed throughput, errors, timeouts and denominators. Historical mixed invocation CPU p95 746 ms and wall p95 1,899 ms are comparators. | Planned / — |
| <a id="gate-h18-issuer-load"></a>H18-ISSUER-LOAD | Issuer and workload owners | Compare hot-issuer and multi-issuer traffic with matched total rate, mix, state, window and concurrency. Show per-issuer load, foreground p50/p95/p99 and success/error rates during and outside cleanup. Retain raw counts and schedule. | Planned / — |
| <a id="gate-h18-storage"></a>H18-STORAGE | Issuer/DO owner | Report logical bridge cycles, measured SQLite statements/transactions/rows and verified physical upstream DB trips independently. For unavailable wire tracing record unresolved attribution or establish SQLite-only N/A. Measure Nextgen binding latency separately. | Planned / — |
| <a id="gate-h18-alarms"></a>H18-ALARMS | Issuer cleanup owner | Record due versus actual start and completion, lag, oldest due age, retries, cleanup throughput and settled final state alongside foreground latency. Identify any unobserved alarm and its owner. | Planned / — |
| <a id="gate-h18-peak"></a>H18-PEAK | Memory and operations owners | Peak total isolate bytes with scope, source, timing and capture limits, or the explicitly permitted measurement-gap disposition. Record sampled Wasm bytes independently. Historical 50 MiB sampled Wasm peak leaves whole-isolate peak unknown. | Planned / — |

## Incidents and operator delivery

For H18-ALERT, use the [on-call handoff checklist](../alert-delivery-decision/on-call-handoff.md) and record the signed pair’s case timelines in the [redacted evidence template](../alert-delivery-decision/email-drill-evidence-template.md).

For each family record healthy control, last confirmed checkpoint, UTC, caller and provider versioned outcomes, owner readback, diagnosis or residual uncertainty, mitigation, recovery or retest, and cleanup. Check intervention scope before exercising faults. A missing span leaves the underlying state unknown. [Incident procedure](index.md#account-for-resources-and-incidents)

| ID | Owner and issue | Acceptance and safe evidence | Verdict / receipt |
| --- | --- | --- | --- |
| <a id="gate-h18-500"></a>H18-500 | Stage and DO owners · [#161](https://github.com/aRustyDev/MaPi/issues/161) | For preparation/provisioning 500s, record authorized request class, last confirmed checkpoint, Worker/DO outcome, before/after owner state and timing. Distinguish a confirmed memory reset from other causes. | Planned / — |
| <a id="gate-h18-404"></a>H18-404 | Ingress owner · #161 | For unmarked non-JSON 404s, compare route/admission, content type, serving allocation and expected handler markers with a healthy matched request. Record the last attributable boundary. | Planned / — |
| <a id="gate-h18-503"></a>H18-503 | Issuer and provisioning owners · #161 | For a valid replay-registration 503, record RPC arrival and inspect durable outcome under the original operation reference. Hold unknown writes until reconciled. For a fix retain targeted regression and repeated normal controls. | Planned / — |
| <a id="gate-h18-timeout"></a>H18-TIMEOUT | Runtime and evidence owners · #135 | Reconcile canceled provider invocations with caller success/error/cancel, durable settlement and time bounds. Investigate the historical timeout or record it as unresolved with an owner. Record trace completeness even when origin wire evidence is unavailable. | Planned / — |
| <a id="gate-h18-memory-incident"></a>H18-MEMORY-INCIDENT | Runtime owner · [#162](https://github.com/aRustyDev/MaPi/issues/162) | For a reproduced reset, verify provider memory-limit evidence and an overlapping redacted profile or controlled equivalent on the same instance/version. Compare with matched successful cold/warm preparations. Record sampled allocation sites, evidence of retention, mitigation verification or residual guardrail/owner. An empty profile cannot attribute the failure. | Planned / — |
| <a id="gate-h18-readiness"></a>H18-READINESS | Stage and Session owners · [#164](https://github.com/aRustyDev/MaPi/issues/164) | During approved authority loss, readiness withdraws and health remains observable. Required refresh returns token-free 503 temporarily_unavailable. Reconcile original settlement, restore authority and show recovery and neighbor availability. | Planned / — |
| <a id="gate-h18-archive"></a>H18-ARCHIVE | Operations and archive custodian · #164 | For ingress and issuer independently verify Logs, Traces, Metrics, Issues and versioned Logpush arrivals in private R2. Record every enabled sink, permitted/denied access, effective retention, sampling/query gaps, marker/redaction audit and delivery lag. Verify retention ownership and failure response for completion records and custody audits under their respective policies. | Planned / — |
| <a id="gate-h18-alert"></a>H18-ALERT | Hydra operations and application on-call · [#236](https://github.com/aRustyDev/MaPi/issues/236) | Use one incident reference and UTC timestamps for the caller signal, monitor evaluation, Cloudflare email dispatch, routing, duty mailbox receipt, escalation and authenticated human acknowledgment. Score primary acknowledgment within 5 minutes of first mailbox receipt. Withhold it in a separate case and verify secondary email at 5 and secondary acknowledgment by 10 minutes total. On a double miss, email and call the duty lead and hold MVP acceptance. If email fails, record the last evidenced hop and the Cloudflare support or mailbox owner follow-up. Hold the delivery check until receipt and acknowledgment are observed. | Planned / — |
| <a id="gate-h18-security"></a>H18-SECURITY | Operations and security reviewer · #164 | Join #133/#134 exact-candidate evidence for credential boundaries, live Session authority, fencing and privacy. Record compact-build diagnostic limitations, maintenance/security-upgrade owner, operational risk decisions and #236 receipt. | Planned / — |
| <a id="gate-h18-transition"></a>H18-TRANSITION | Stage release and recovery owners · #135 | Record approved rehearsal scope, compatible predecessor, stable issuer URLs, single-writer cutoff, interruption recovery, existing access/refresh, revocations and operator-verified reversal. Attach separate-window evidence or name the outstanding rehearsal and its release impact for review. | Planned / — |

## Same-pair join and MVP decision

Fill the comparison from original receipts. Keep each window's bounds and per-window run references distinct. Compare the release-defining values for equality and verify serving coverage over both intervals. A drift control that changes one serving version while retaining the same source commit must reject the join. [H17 packet](../h17-hosted-qualification/index.md#h18-handoff) · [H17 evidence rows](../h17-hosted-qualification/evidence-matrix.md#closeout-and-handoff)

| Field to compare | H17 pre / post | H18 pre / post | Match or discrepancy / evidence |
| --- | --- | --- | --- |
| Signed pair manifest, complete uploads and module graph digests | — / — | — / — | Pending |
| App and private issuer script/version, deployment and active traffic allocation for each | — / — | — / — | Pending |
| Effective config, bindings, app/issuer/registry namespaces and writer/admission identity | — / — | — / — | Pending |
| SDK/asset digest, canonical routes, both mounted issuer identities and RC1 profile | — / — | — / — | Pending |

| ID | Accountable role | Required disposition | Verdict / receipt |
| --- | --- | --- | --- |
| <a id="gate-h18-close"></a>H18-CLOSE | Stage, Issuer and operations custodians | Grants and sessions accounted for, close/readback and neighbor checks recorded, held scopes quarantined, alarms reconciled, faults removed, final archive delivery seen, temporary settings/access retired, permanent routes verified, postflight captured. Record owners and expiry for retained material. [Closeout procedure](index.md#close-the-window) | Planned / — |
| <a id="gate-h18-join"></a>H18-JOIN | H17 conformance and H18 release reviewers | Sign the four-column comparison. Trace H17's four independent JS/Go × issuer journeys, six PKCE denial cells, two full Config OP results, public/isolation cases, W-002 drift checks and closeout back to this pair. Identify H16-only deterministic evidence including both refresh race orderings. Attach the H18 workload, incident and archive receipts. Record any I11 placement disposition under its own run reference. | Planned / — |
| <a id="gate-h18-decision"></a>H18-DECISION | Runtime, operations and release reviewers | Record dated scoped outcome, exact candidate, hard-gate results, #161/#162 mitigations or permitted dispositions, #164/#236 delivery/ack status, rollback scope, open risks and owners. MVP acceptance requires a complete matched packet including verified duty mailbox receipt and timely authenticated human acknowledgment in H18-ALERT. Otherwise record the failed or missing requirement, owner, next evidence and scope of rerun. [MVP decision procedure](index.md#join-h17-and-decide-mvp) | Planned / — |
